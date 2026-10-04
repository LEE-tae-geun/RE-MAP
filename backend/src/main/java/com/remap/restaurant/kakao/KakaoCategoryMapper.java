package com.remap.restaurant.kakao;

import java.util.Map;

/**
 * 카카오 분류를 RE:MAP 의 7개 카테고리(한식, 일식, 양식, 카페, 아시안, 디저트, 기타)로 바꾼다.
 *
 * <p>카카오 분류는 "음식점 > 한식 > 삼계탕" 처럼 오며, 두 번째 단계로 판단한다. 우리 분류에 중식이 없어 중식은 아시안으로 넣는다.
 * 원본 문자열은 restaurant.kakao_category 에 따로 남기므로 나중에 규칙을 바꿔 다시 계산할 수 있다.
 */
public final class KakaoCategoryMapper {

    private static final Map<String, String> SECOND_LEVEL =
            Map.ofEntries(
                    Map.entry("한식", "한식"),
                    Map.entry("분식", "한식"),
                    Map.entry("일식", "일식"),
                    Map.entry("양식", "양식"),
                    Map.entry("패스트푸드", "양식"),
                    Map.entry("패밀리레스토랑", "양식"),
                    Map.entry("중식", "아시안"),
                    Map.entry("아시아음식", "아시안"),
                    Map.entry("카페", "카페"),
                    Map.entry("간식", "디저트"),
                    Map.entry("제과,베이커리", "디저트"));

    private KakaoCategoryMapper() {}

    public static String toRemapCategory(String categoryGroupCode, String kakaoCategoryName) {

        if ("CE7".equals(categoryGroupCode)) {
            return "카페";
        }

        if (kakaoCategoryName == null) {
            return "기타";
        }

        String[] levels = kakaoCategoryName.split(">");
        if (levels.length < 2) {
            return "기타";
        }

        String second = levels[1].trim();

        // 디저트 카페, 베이커리처럼 세 번째 단계에서 갈리는 경우
        if (levels.length >= 3) {
            String third = levels[2].trim();
            if (third.contains("디저트") || third.contains("베이커리") || third.contains("제과")) {
                return "디저트";
            }
        }

        return SECOND_LEVEL.getOrDefault(second, "기타");
    }
}
