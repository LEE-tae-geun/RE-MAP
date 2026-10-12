package com.remap.recommendation.service;

import com.remap.recommendation.dto.SearchCriteria;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * AI 없이 단어 사전으로 검색 조건을 뽑는다.
 *
 * <p>AI API 키가 없거나 AI 호출이 실패했을 때 쓰는 대체 방식이다. 정확도는 AI 보다 낮지만 추천 기능 자체는 멈추지 않는다.
 *
 * <p>분위기, 동행, 가격대처럼 DB 에 직접 대응하는 컬럼이 없는 조건은 {@link #relatedWords} 로 가게 소개에서 찾을 단어로 바꿔
 * 점수 계산에 쓴다.
 */
@Component
public class RuleBasedCriteriaExtractor {

    /** 음식 단어 -> 카테고리 */
    private static final Map<String, String> CATEGORY_WORDS = new LinkedHashMap<>();

    /** 동네/구 이름 -> 주소 검색에 쓸 구 이름 */
    private static final Map<String, String> AREA_WORDS = new LinkedHashMap<>();

    /** 분위기 단어 -> 분위기 */
    private static final Map<String, String> MOOD_WORDS = new LinkedHashMap<>();

    /** 동행 단어 -> 동행 대상 */
    private static final Map<String, String> COMPANION_WORDS = new LinkedHashMap<>();

    /** 기타 상황 단어 */
    private static final List<String> EXTRA_WORDS = List.of("비 오는 날", "비오는 날", "추운 날", "더운 날", "점심", "저녁", "야식", "주말", "혼밥");

    /** 가게 이름/소개에서 그대로 찾아볼 음식·장소 단어 */
    private static final List<String> FOOD_WORDS =
            List.of(
                    "와인", "삼계탕", "라멘", "오마카세", "초밥", "스시", "부대찌개", "타코", "빈대떡", "칼국수", "만두", "곱창",
                    "우동", "파스타", "스테이크", "브런치", "쌀국수", "마라탕", "찻집", "케이크", "스콘", "노가리", "맥주", "커피",
                    "한옥", "카페", "디저트", "국물");

    static {
        for (String w : List.of("한식", "삼계탕", "찌개", "국밥", "빈대떡", "칼국수", "곱창", "한정식", "백반")) {
            CATEGORY_WORDS.put(w, "한식");
        }
        for (String w : List.of("일식", "초밥", "스시", "오마카세", "라멘", "우동", "돈카츠")) {
            CATEGORY_WORDS.put(w, "일식");
        }
        for (String w : List.of("양식", "파스타", "스테이크", "피자", "타코", "버거", "이탈리안")) {
            CATEGORY_WORDS.put(w, "양식");
        }
        for (String w : List.of("카페", "커피", "브런치")) {
            CATEGORY_WORDS.put(w, "카페");
        }
        for (String w : List.of("아시안", "쌀국수", "마라탕", "베트남", "태국", "중식")) {
            CATEGORY_WORDS.put(w, "아시안");
        }
        for (String w : List.of("디저트", "케이크", "빵", "찻집", "전통차")) {
            CATEGORY_WORDS.put(w, "디저트");
        }
        for (String w : List.of("호프", "술집", "노가리", "포차")) {
            CATEGORY_WORDS.put(w, "기타");
        }

        AREA_WORDS.put("종로", "종로구");
        AREA_WORDS.put("북촌", "종로구");
        AREA_WORDS.put("광장시장", "종로구");
        AREA_WORDS.put("명동", "중구");
        AREA_WORDS.put("을지로", "중구");
        AREA_WORDS.put("중구", "중구");
        AREA_WORDS.put("홍대", "마포구");
        AREA_WORDS.put("연남", "마포구");
        AREA_WORDS.put("마포", "마포구");
        AREA_WORDS.put("합정", "마포구");
        AREA_WORDS.put("강남", "강남구");
        AREA_WORDS.put("청담", "강남구");
        AREA_WORDS.put("압구정", "강남구");
        AREA_WORDS.put("신사", "강남구");
        AREA_WORDS.put("이태원", "용산구");
        AREA_WORDS.put("용산", "용산구");
        AREA_WORDS.put("여의도", "영등포구");
        AREA_WORDS.put("영등포", "영등포구");
        AREA_WORDS.put("성수", "성동구");
        AREA_WORDS.put("성동", "성동구");
        AREA_WORDS.put("건대", "광진구");
        AREA_WORDS.put("광진", "광진구");
        AREA_WORDS.put("잠실", "송파구");
        AREA_WORDS.put("송파", "송파구");

        MOOD_WORDS.put("분위기", "분위기 있는");
        MOOD_WORDS.put("로맨틱", "분위기 있는");
        MOOD_WORDS.put("조용", "조용한");
        MOOD_WORDS.put("감성", "분위기 있는");
        MOOD_WORDS.put("넓", "넓은");
        MOOD_WORDS.put("시끌", "활기찬");
        MOOD_WORDS.put("노포", "전통 있는");
        MOOD_WORDS.put("전통", "전통 있는");

        COMPANION_WORDS.put("연인", "연인");
        COMPANION_WORDS.put("데이트", "연인");
        COMPANION_WORDS.put("여자친구", "연인");
        COMPANION_WORDS.put("남자친구", "연인");
        COMPANION_WORDS.put("부모님", "가족");
        COMPANION_WORDS.put("가족", "가족");
        COMPANION_WORDS.put("아이", "가족");
        COMPANION_WORDS.put("친구", "친구");
        COMPANION_WORDS.put("동료", "동료");
        COMPANION_WORDS.put("회식", "동료");
        COMPANION_WORDS.put("혼자", "혼자");
        COMPANION_WORDS.put("혼밥", "혼자");
    }

    public SearchCriteria extract(String prompt) {

        String text = prompt == null ? "" : prompt;

        String category = firstMatch(text, CATEGORY_WORDS);
        String location = firstMatch(text, AREA_WORDS);
        if (location == null) {
            location = placeByShape(text);
        }
        String mood = firstMatch(text, MOOD_WORDS);
        String companion = firstMatch(text, COMPANION_WORDS);
        String priceLevel = priceLevelOf(text);

        Set<String> keywords = new LinkedHashSet<>();
        for (String word : FOOD_WORDS) {
            if (text.contains(word)) {
                keywords.add(word);
            }
        }

        List<String> extras = new ArrayList<>();
        for (String word : EXTRA_WORDS) {
            if (text.contains(word)) {
                extras.add(word);
            }
        }

        return new SearchCriteria(
                category,
                location,
                List.copyOf(keywords),
                mood,
                companion,
                priceLevel,
                extras);
    }

    /**
     * DB 컬럼으로 바로 찾을 수 없는 조건(분위기, 동행, 상황)을 가게 소개에서 찾을 단어로 바꾼다.
     *
     * <p>AI 가 뽑은 조건에도 똑같이 적용해 점수 계산 기준을 하나로 맞춘다.
     */
    public static Set<String> relatedWords(SearchCriteria criteria) {
        Set<String> words = new LinkedHashSet<>(criteria.keywordsOrEmpty());

        String mood = criteria.mood() == null ? "" : criteria.mood();
        String companion = criteria.companion() == null ? "" : criteria.companion();
        String extras = String.join(" ", criteria.extrasOrEmpty());

        if (mood.contains("분위기") || mood.contains("로맨") || companion.contains("연인")) {
            words.addAll(List.of("와인", "코스", "한옥", "오마카세", "레스토랑", "시그니처"));
        }
        if (mood.contains("조용") || mood.contains("넓")) {
            words.addAll(List.of("넓어", "오래 앉아", "한옥", "찻집"));
        }
        if (mood.contains("전통")) {
            words.addAll(List.of("전통", "노포", "오래된", "년"));
        }
        if (companion.contains("가족")) {
            words.addAll(List.of("전통", "삼계탕", "넓어", "칼국수"));
        }
        if (companion.contains("친구") || companion.contains("동료")) {
            words.addAll(List.of("곱창", "생맥주", "부대찌개", "사리", "마라탕"));
        }
        if (companion.contains("혼자") || extras.contains("혼밥")) {
            words.addAll(List.of("라멘", "우동", "쌀국수", "칼국수", "런치"));
        }
        if (extras.contains("비") || extras.contains("추운")) {
            words.addAll(List.of("국물", "육수", "찌개", "칼국수", "빈대떡", "우동", "라멘", "쌀국수"));
        }
        if (extras.contains("점심")) {
            words.add("런치");
        }
        return words;
    }

    /** "천안시", "해운대구", "양평군" 처럼 시/군/구로 끝나는 지역 이름 */
    private static final Pattern PLACE_WITH_SUFFIX =
            Pattern.compile("([가-힣]{1,4}(?:시|군|구))(?=\\s|에|의|쪽|근처|맛집|$)");

    /** "천안에서", "신부동 근처" 처럼 장소 뒤에 오는 말 */
    private static final Pattern PLACE_BEFORE_PARTICLE = Pattern.compile("([가-힣]{2,5})\\s?(?:에서|근처|쪽)");

    /** 시/군/구 꼴이지만 지역이 아닌 말 */
    private static final Set<String> NOT_PLACES = Set.of("친구", "가구", "도구", "요구", "연구", "입구", "출구");

    /**
     * 동네 사전(서울 위주)에 없는 지역을 문장 모양으로 찾는다.
     *
     * <p>맛집이 전국에서 등록되므로 "천안에서 점심" 같은 문장도 지역을 잡아야 한다. 잘못 잡아도 주소에 그 글자가 있는 맛집이 없으면
     * 지역 조건이 자연스럽게 무시되므로(서비스 참고) 넓게 잡는다.
     */
    private static String placeByShape(String text) {
        Matcher suffix = PLACE_WITH_SUFFIX.matcher(text);
        while (suffix.find()) {
            if (!NOT_PLACES.contains(suffix.group(1))) {
                return suffix.group(1);
            }
        }
        Matcher particle = PLACE_BEFORE_PARTICLE.matcher(text);
        if (particle.find()) {
            return particle.group(1);
        }
        return null;
    }

    private static String firstMatch(String text, Map<String, String> dictionary) {
        for (Map.Entry<String, String> entry : dictionary.entrySet()) {
            if (text.contains(entry.getKey())) {
                return entry.getValue();
            }
        }
        return null;
    }

    private static String priceLevelOf(String text) {
        if (containsAny(text, "저렴", "싼", "가성비", "부담 없", "학생")) {
            return "저렴";
        }
        if (containsAny(text, "고급", "비싼", "특별한 날", "기념일", "프리미엄", "코스")) {
            return "고급";
        }
        return null;
    }

    private static boolean containsAny(String text, String... words) {
        for (String word : words) {
            if (text.contains(word)) {
                return true;
            }
        }
        return false;
    }
}
