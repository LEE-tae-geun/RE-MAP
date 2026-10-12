package com.remap.recommendation.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.remap.recommendation.ai.RecommendationAiClient.AiPick;
import com.remap.recommendation.ai.RecommendationAiClient.CandidateView;
import com.remap.recommendation.dto.SearchCriteria;
import java.util.ArrayList;
import java.util.List;

/**
 * AI 구현체(Gemini, Claude)가 함께 쓰는 프롬프트와 응답 해석.
 *
 * <p>어떤 AI 를 쓰든 같은 지시문을 보내고 같은 방식으로 JSON 을 꺼내야 추천 결과가 일관된다. 그래서 API 호출 방식만 구현체마다
 * 다르고, 나머지는 여기 한 곳에 둔다.
 */
final class AiPromptSupport {

    static final String CRITERIA_SYSTEM =
            """
            너는 맛집 검색 조건 추출기다. 사용자 문장을 읽고 아래 JSON 하나만 출력한다. 설명이나 코드블록 없이 JSON 만 쓴다.
            {"category": 문자열 또는 null, "location": 문자열 또는 null, "keywords": [문자열], "mood": 문자열 또는 null,
             "companion": 문자열 또는 null, "price_level": "저렴" | "보통" | "고급" | null, "extras": [문자열]}
            규칙:
            - category 는 한식, 일식, 양식, 카페, 아시안, 디저트 중 하나이거나 null.
              확실하지 않거나 이 중에 맞는 것이 없으면 null 로 둔다. (술집, 바, 포차 등은 null)
            - location 은 전국 어디든 주소에 쓰이는 시/군/구 이름으로 쓴다. (예: 마포구, 강남구, 천안시, 해운대구, 제주시)
              동네나 역 이름이면 그 시/군/구로 바꾼다. (홍대 -> 마포구, 신부동 -> 천안시)
              시/도만 말했으면 시/도 이름을 쓴다. (예: 부산, 제주) 지역을 말하지 않았으면 null.
            - keywords 는 가게 이름이나 소개 글에서 찾을 짧은 기본 단어. 가게 종류를 뜻하는 꼬리말은 뺀다.
              (와인바 -> 와인, 라멘집 -> 라멘, 브런치 카페 -> 브런치) 최대 5개.
            - 문장에 없는 정보는 지어내지 않는다.
            """;

    static final String PICK_SYSTEM =
            """
            너는 맛집 추천 도우미다. 반드시 주어진 후보 목록 안에서만 고른다. 후보에 없는 가게를 만들거나 이름을 바꾸지 않는다.
            아래 JSON 하나만 출력한다. 설명이나 코드블록 없이 JSON 만 쓴다.
            {"picks": [{"id": 후보의 id 숫자, "reason": "한국어 한두 문장 추천 이유"}]}
            추천 이유에는 후보 정보(카테고리, 소개, 가격대, 위치)에 있는 내용만 근거로 쓴다.
            맞는 후보가 없으면 {"picks": []} 를 출력한다.
            """;

    private AiPromptSupport() {}

    /** 후보 선정 요청에 보낼 사용자 메시지. */
    static String pickMessage(
            ObjectMapper objectMapper, String prompt, List<CandidateView> candidates, int maxPicks)
            throws Exception {
        return "사용자 요청: "
                + prompt
                + "\n최대 "
                + maxPicks
                + "곳까지 고른다.\n후보 목록(JSON):\n"
                + objectMapper.writeValueAsString(candidates);
    }

    static SearchCriteria toCriteria(JsonNode json) {
        return new SearchCriteria(
                text(json, "category"),
                text(json, "location"),
                textList(json, "keywords"),
                text(json, "mood"),
                text(json, "companion"),
                text(json, "price_level"),
                textList(json, "extras"));
    }

    static List<AiPick> toPicks(JsonNode json) {
        List<AiPick> picks = new ArrayList<>();
        for (JsonNode node : json.path("picks")) {
            if (node.path("id").canConvertToLong()) {
                picks.add(new AiPick(node.path("id").asLong(), node.path("reason").asText("")));
            }
        }
        return picks;
    }

    /** 응답에 설명이 섞여 와도 첫 '{' 부터 마지막 '}' 까지만 JSON 으로 본다. */
    static String extractJsonObject(String text) {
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
