package com.remap.recommendation.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.remap.recommendation.dto.SearchCriteria;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Anthropic Claude API 로 추천을 처리하는 구현체.
 *
 * <p>ai.provider 가 anthropic 일 때만 쓴다. (기본값은 gemini -> GeminiRecommendationAiClient)
 *
 * <p>API 키는 환경변수 ANTHROPIC_API_KEY 로만 받는다. 키가 없으면 isAvailable() 이 false 가 되어 서비스가 규칙 기반으로
 * 처리한다. 호출 중 오류(네트워크, 시간 초과, 응답 형식 오류)가 나도 예외를 던지지 않고 Optional.empty() 를 돌려준다.
 *
 * <p>AI 응답은 검색 조건과 "후보 고유번호 + 이유" 로만 받는다. 맛집 이름이나 주소를 AI 가 만들어 낼 여지를 주지 않는다.
 * 프롬프트와 응답 해석은 AiPromptSupport 에 있다.
 */
@Component
@ConditionalOnProperty(prefix = "ai", name = "provider", havingValue = "anthropic")
public class AnthropicRecommendationAiClient implements RecommendationAiClient {

    private static final Logger log = LoggerFactory.getLogger(AnthropicRecommendationAiClient.class);

    private static final String API_VERSION = "2023-06-01";

    // 프롬프트는 Gemini 와 같이 쓰도록 AiPromptSupport 로 옮겼다.
    // private static final String CRITERIA_SYSTEM = """ ... """;
    // private static final String PICK_SYSTEM = """ ... """;

    private final ObjectMapper objectMapper;
    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    public AnthropicRecommendationAiClient(
            ObjectMapper objectMapper,
            @Value("${ai.anthropic.api-key:}") String apiKey,
            @Value("${ai.anthropic.model:claude-sonnet-5}") String model,
            @Value("${ai.anthropic.base-url:https://api.anthropic.com}") String baseUrl,
            @Value("${ai.anthropic.timeout-seconds:20}") int timeoutSeconds) {

        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(timeoutSeconds));

        this.restClient = RestClient.builder().baseUrl(baseUrl).requestFactory(factory).build();
    }

    @Override
    public boolean isAvailable() {
        return !apiKey.isEmpty();
    }

    @Override
    public Optional<SearchCriteria> extractCriteria(String prompt) {
        if (!isAvailable()) {
            return Optional.empty();
        }

        return callForJson(AiPromptSupport.CRITERIA_SYSTEM, prompt).map(AiPromptSupport::toCriteria);
    }

    @Override
    public Optional<List<AiPick>> pickRestaurants(
            String prompt, List<CandidateView> candidates, int maxPicks) {

        if (!isAvailable() || candidates.isEmpty()) {
            return Optional.empty();
        }

        String userMessage;
        try {
            userMessage = AiPromptSupport.pickMessage(objectMapper, prompt, candidates, maxPicks);
        } catch (Exception e) {
            return Optional.empty();
        }

        return callForJson(AiPromptSupport.PICK_SYSTEM, userMessage).map(AiPromptSupport::toPicks);
    }

    /** Messages API 를 호출하고 응답 텍스트 안의 JSON 을 꺼낸다. 실패하면 비어 있는 값을 돌려준다. */
    private Optional<JsonNode> callForJson(String system, String userMessage) {
        try {
            Map<String, Object> body =
                    Map.of(
                            "model", model,
                            "max_tokens", 1024,
                            "system", system,
                            "messages", List.of(Map.of("role", "user", "content", userMessage)));

            // 응답의 Content-Type 에 기대지 않도록 문자열로 받아 직접 파싱한다.
            String raw =
                    restClient
                            .post()
                            .uri("/v1/messages")
                            .header("x-api-key", apiKey)
                            .header("anthropic-version", API_VERSION)
                            .contentType(MediaType.APPLICATION_JSON)
                            .body(body)
                            .retrieve()
                            .body(String.class);

            if (raw == null || raw.isBlank()) {
                return Optional.empty();
            }

            JsonNode response = objectMapper.readTree(raw);

            StringBuilder text = new StringBuilder();
            for (JsonNode block : response.path("content")) {
                if ("text".equals(block.path("type").asText())) {
                    text.append(block.path("text").asText());
                }
            }

            return Optional.of(objectMapper.readTree(AiPromptSupport.extractJsonObject(text.toString())));

        } catch (Exception e) {
            // 요청 헤더(키)는 예외 메시지에 들어가지 않는다. 원인 파악을 위해 종류와 메시지를 남긴다.
            log.warn(
                    "AI 호출 실패, 규칙 기반으로 대신 처리합니다: {} - {}",
                    e.getClass().getSimpleName(),
                    e.getMessage());
            return Optional.empty();
        }
    }
}
