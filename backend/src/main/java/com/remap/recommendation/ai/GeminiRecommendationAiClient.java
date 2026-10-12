package com.remap.recommendation.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.remap.recommendation.dto.SearchCriteria;
import java.time.Duration;
import java.util.LinkedHashMap;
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
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClient;

/**
 * Google Gemini API 로 추천을 처리하는 구현체. (기본값)
 *
 * <p>Gemini 의 OpenAI 호환 엔드포인트(POST {base-url}/chat/completions)를 쓴다. 같은 형식이라 base-url, model, 키만
 * 바꾸면 Groq 같은 다른 OpenAI 호환 서비스로도 옮길 수 있다.
 *
 * <p>API 키는 환경변수 GEMINI_API_KEY 로만 받는다. 키가 없으면 isAvailable() 이 false 가 되어 서비스가 규칙 기반으로
 * 처리한다. 호출 중 오류(무료 한도 초과 429, 네트워크, 시간 초과, 응답 형식 오류)가 나도 예외를 던지지 않고 Optional.empty() 를
 * 돌려준다.
 *
 * <p>프롬프트와 응답 해석은 Claude 구현체와 같은 AiPromptSupport 를 쓴다. AI 에게는 검색 조건과 "후보 고유번호 + 이유" 만
 * 받는다.
 */
@Component
@ConditionalOnProperty(prefix = "ai", name = "provider", havingValue = "gemini", matchIfMissing = true)
public class GeminiRecommendationAiClient implements RecommendationAiClient {

    private static final Logger log = LoggerFactory.getLogger(GeminiRecommendationAiClient.class);

    /** 503 일 때 최대 시도 횟수 (처음 1번 + 다시 1번) */
    private static final int MAX_ATTEMPTS = 2;
    private static final long RETRY_DELAY_MS = 1000;

    private final ObjectMapper objectMapper;
    private final RestClient restClient;
    private final String apiKey;
    private final String model;
    private final String reasoningEffort;

    public GeminiRecommendationAiClient(
            ObjectMapper objectMapper,
            @Value("${ai.gemini.api-key:}") String apiKey,
            @Value("${ai.gemini.model:gemini-flash-lite-latest}") String model,
            @Value("${ai.gemini.base-url:https://generativelanguage.googleapis.com/v1beta/openai}")
                    String baseUrl,
            @Value("${ai.gemini.reasoning-effort:low}") String reasoningEffort,
            @Value("${ai.gemini.timeout-seconds:20}") int timeoutSeconds) {

        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;
        this.reasoningEffort = reasoningEffort == null ? "" : reasoningEffort.trim();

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

    /** chat/completions 를 호출하고 응답 텍스트 안의 JSON 을 꺼낸다. 실패하면 비어 있는 값을 돌려준다. */
    private Optional<JsonNode> callForJson(String system, String userMessage) {
        try {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("model", model);
            body.put(
                    "messages",
                    List.of(
                            Map.of("role", "system", "content", system),
                            Map.of("role", "user", "content", userMessage)));
            // JSON 으로만 답하게 한다. (설명이 섞여 와도 아래 extractJsonObject 로 한 번 더 거른다)
            body.put("response_format", Map.of("type", "json_object"));
            // 최근 Gemini 는 답하기 전에 생각(thinking)을 하는데, 이 토큰도 max_tokens 에 포함된다.
            // 조건 추출/후보 고르기는 깊은 생각이 필요 없어 낮게 두고, 답이 잘리지 않게 max_tokens 를 넉넉히 준다.
            if (!reasoningEffort.isEmpty()) {
                body.put("reasoning_effort", reasoningEffort);
            }
            body.put("max_tokens", 4096);

            String raw = postWithRetry(body);

            if (raw == null || raw.isBlank()) {
                return Optional.empty();
            }

            JsonNode response = objectMapper.readTree(raw);
            String text = response.path("choices").path(0).path("message").path("content").asText("");

            return Optional.of(objectMapper.readTree(AiPromptSupport.extractJsonObject(text)));

        } catch (HttpClientErrorException.TooManyRequests e) {
            // 무료 등급은 분당/하루 요청 수 제한이 있다. 넘으면 그 시간 동안은 규칙 기반으로 처리된다.
            log.warn("Gemini 요청 한도를 넘었습니다(429). 규칙 기반으로 대신 처리합니다.");
            return Optional.empty();
        } catch (Exception e) {
            // 요청 헤더(키)는 예외 메시지에 들어가지 않는다. 원인 파악을 위해 종류와 메시지를 남긴다.
            log.warn(
                    "AI 호출 실패, 규칙 기반으로 대신 처리합니다: {} - {}",
                    e.getClass().getSimpleName(),
                    e.getMessage());
            return Optional.empty();
        }
    }

    /**
     * 요청을 보낸다. Gemini 가 503(일시적 과부하, "high demand")을 주면 잠깐 기다렸다가 한 번 더 보낸다.
     *
     * <p>무료 모델은 사용자가 몰리는 시간에 503 이 자주 나서, 한 번만 실패해도 바로 규칙 기반으로 넘어가면 AI 추천이 거의 안 되는 것처럼
     * 보인다. 429(한도 초과)는 기다려도 풀리지 않으므로 다시 보내지 않는다.
     */
    private String postWithRetry(Map<String, Object> body) throws InterruptedException {
        for (int attempt = 1; ; attempt++) {
            try {
                // 응답의 Content-Type 에 기대지 않도록 문자열로 받아 직접 파싱한다.
                return restClient
                        .post()
                        .uri("/chat/completions")
                        .header("Authorization", "Bearer " + apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(String.class);
            } catch (HttpServerErrorException.ServiceUnavailable e) {
                if (attempt >= MAX_ATTEMPTS) {
                    throw e;
                }
                log.info("Gemini 가 일시적으로 바빠(503) {}ms 뒤 다시 요청합니다.", RETRY_DELAY_MS);
                Thread.sleep(RETRY_DELAY_MS);
            }
        }
    }
}
