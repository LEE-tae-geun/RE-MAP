package com.remap.recommendation.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.remap.recommendation.dto.SearchCriteria;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Anthropic Claude API 로 추천을 처리하는 구현체.
 *
 * <p>API 키는 환경변수 ANTHROPIC_API_KEY 로만 받는다. 키가 없으면 isAvailable() 이 false 가 되어 서비스가 규칙 기반으로
 * 처리한다. 호출 중 오류(네트워크, 시간 초과, 응답 형식 오류)가 나도 예외를 던지지 않고 Optional.empty() 를 돌려준다.
 *
 * <p>AI 응답은 검색 조건과 "후보 고유번호 + 이유" 로만 받는다. 맛집 이름이나 주소를 AI 가 만들어 낼 여지를 주지 않는다.
 */
@Component
public class AnthropicRecommendationAiClient implements RecommendationAiClient {

    private static final Logger log = LoggerFactory.getLogger(AnthropicRecommendationAiClient.class);

    private static final String API_VERSION = "2023-06-01";

    private static final String CRITERIA_SYSTEM =
            """
            너는 맛집 검색 조건 추출기다. 사용자 문장을 읽고 아래 JSON 하나만 출력한다. 설명이나 코드블록 없이 JSON 만 쓴다.
            {"category": 문자열 또는 null, "location": 문자열 또는 null, "keywords": [문자열], "mood": 문자열 또는 null,
             "companion": 문자열 또는 null, "price_level": "저렴" | "보통" | "고급" | null, "extras": [문자열]}
            규칙:
            - category 는 한식, 일식, 양식, 카페, 아시안, 디저트, 기타 중 하나이거나 null. 확실하지 않으면 null.
            - location 은 서울의 구 이름(예: 종로구, 마포구, 강남구)으로 바꿔 쓴다. 동네 이름이면 해당 구로 바꾼다. 없으면 null.
            - keywords 는 가게 이름이나 소개에서 찾을 짧은 단어 (예: 와인, 라멘, 브런치). 최대 5개.
            - 문장에 없는 정보는 지어내지 않는다.
            """;

    private static final String PICK_SYSTEM =
            """
            너는 맛집 추천 도우미다. 반드시 주어진 후보 목록 안에서만 고른다. 후보에 없는 가게를 만들거나 이름을 바꾸지 않는다.
            아래 JSON 하나만 출력한다. 설명이나 코드블록 없이 JSON 만 쓴다.
            {"picks": [{"id": 후보의 id 숫자, "reason": "한국어 한두 문장 추천 이유"}]}
            추천 이유에는 후보 정보(카테고리, 소개, 가격대, 위치)에 있는 내용만 근거로 쓴다.
            맞는 후보가 없으면 {"picks": []} 를 출력한다.
            """;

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

        return callForJson(CRITERIA_SYSTEM, prompt)
                .map(
                        json ->
                                new SearchCriteria(
                                        text(json, "category"),
                                        text(json, "location"),
                                        textList(json, "keywords"),
                                        text(json, "mood"),
                                        text(json, "companion"),
                                        text(json, "price_level"),
                                        textList(json, "extras")));
    }

    @Override
    public Optional<List<AiPick>> pickRestaurants(
            String prompt, List<CandidateView> candidates, int maxPicks) {

        if (!isAvailable() || candidates.isEmpty()) {
            return Optional.empty();
        }

        String userMessage;
        try {
            userMessage =
                    "사용자 요청: "
                            + prompt
                            + "\n최대 "
                            + maxPicks
                            + "곳까지 고른다.\n후보 목록(JSON):\n"
                            + objectMapper.writeValueAsString(candidates);
        } catch (Exception e) {
            return Optional.empty();
        }

        return callForJson(PICK_SYSTEM, userMessage)
                .map(
                        json -> {
                            List<AiPick> picks = new ArrayList<>();
                            for (JsonNode node : json.path("picks")) {
                                if (node.path("id").canConvertToLong()) {
                                    picks.add(
                                            new AiPick(
                                                    node.path("id").asLong(),
                                                    node.path("reason").asText("")));
                                }
                            }
                            return picks;
                        });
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

            return Optional.of(objectMapper.readTree(extractJsonObject(text.toString())));

        } catch (Exception e) {
            // 요청 헤더(키)는 예외 메시지에 들어가지 않는다. 원인 파악을 위해 종류와 메시지를 남긴다.
            log.warn(
                    "AI 호출 실패, 규칙 기반으로 대신 처리합니다: {} - {}",
                    e.getClass().getSimpleName(),
                    e.getMessage());
            return Optional.empty();
        }
    }

    /** 응답에 설명이 섞여 와도 첫 '{' 부터 마지막 '}' 까지만 JSON 으로 본다. */
    private static String extractJsonObject(String text) {
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start < 0 || end <= start) {
            throw new IllegalArgumentException("JSON 이 없는 응답");
        }
        return text.substring(start, end + 1);
    }

    private static String text(JsonNode json, String field) {
        JsonNode node = json.path(field);
        if (node.isMissingNode() || node.isNull()) {
            return null;
        }
        String value = node.asText("").trim();
        return value.isEmpty() ? null : value;
    }

    private static List<String> textList(JsonNode json, String field) {
        List<String> values = new ArrayList<>();
        for (JsonNode node : json.path(field)) {
            String value = node.asText("").trim();
            if (!value.isEmpty()) {
                values.add(value);
            }
        }
        return values;
    }
}
