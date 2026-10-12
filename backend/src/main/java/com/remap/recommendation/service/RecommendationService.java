package com.remap.recommendation.service;

import com.remap.recommendation.ai.RecommendationAiClient;
import com.remap.recommendation.ai.RecommendationAiClient.AiPick;
import com.remap.recommendation.ai.RecommendationAiClient.CandidateView;
import com.remap.recommendation.dto.RecommendationResponse;
import com.remap.recommendation.dto.RecommendedRestaurant;
import com.remap.recommendation.dto.SearchCriteria;
import com.remap.restaurant.dto.RestaurantResponse;
import com.remap.restaurant.dto.RestaurantSearchCondition;
import com.remap.restaurant.entity.Restaurant;
import com.remap.restaurant.repository.RestaurantRepository;
import com.remap.restaurant.repository.RestaurantSpecifications;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * AI 맞춤 맛집 추천.
 *
 * <p>처리 순서
 *
 * <ol>
 *   <li>사용자 문장 -> 검색 조건 추출 (AI, 실패하면 규칙 기반)
 *   <li>조건으로 Restaurant DB 조회 -> 후보 (결과가 적으면 조건을 하나씩 풀어 보충)
 *   <li>후보마다 조건 일치 점수 계산
 *   <li>상위 후보를 AI 에게 보여주고 고르게 함 (AI 가 없으면 점수순)
 *   <li>DB 에서 가져온 맛집으로 응답 구성
 * </ol>
 *
 * <p>AI 가 존재하지 않는 맛집을 만들 수 없도록, AI 에게서 받는 것은 조건과 "후보 고유번호 + 이유" 뿐이다. 고유번호가 후보에 없으면
 * 버리고, 응답의 맛집 정보는 항상 DB 엔티티에서 만든다.
 */
@Service
@Transactional(readOnly = true)
public class RecommendationService {

    private static final int MAX_RESULTS = 5;
    private static final int MAX_CANDIDATES = 100;
    /** AI 에게 보여줄 후보 수. 너무 많으면 응답이 느려지고 비용이 늘어난다. */
    private static final int AI_CANDIDATES = 20;
    /** 이 수보다 후보가 적으면 조건을 풀어 보충한다. */
    private static final int MIN_CANDIDATES = 10;

    private static final Set<String> CATEGORIES = Set.of("한식", "일식", "양식", "카페", "아시안", "디저트", "기타");

    private final RecommendationAiClient aiClient;
    private final RuleBasedCriteriaExtractor ruleExtractor;
    private final RestaurantRepository restaurantRepository;

    public RecommendationService(
            RecommendationAiClient aiClient,
            RuleBasedCriteriaExtractor ruleExtractor,
            RestaurantRepository restaurantRepository) {
        this.aiClient = aiClient;
        this.ruleExtractor = ruleExtractor;
        this.restaurantRepository = restaurantRepository;
    }

    public RecommendationResponse recommend(String prompt) {

        // 1. 검색 조건 추출
        Optional<SearchCriteria> aiCriteria = aiClient.extractCriteria(prompt);
        SearchCriteria criteria = normalize(aiCriteria.orElseGet(() -> ruleExtractor.extract(prompt)));

        // 2. DB 조회
        List<Restaurant> candidates = loadCandidates(criteria);

        // 3. 점수 계산
        Set<String> words = RuleBasedCriteriaExtractor.relatedWords(criteria);
        List<Scored> ranked =
                candidates.stream()
                        .map(r -> score(r, criteria, words))
                        .sorted(Comparator.comparingDouble(Scored::total).reversed())
                        .toList();

        // 지역을 말했고 그 지역에 맛집이 있으면 그 지역 안에서만 고른다.
        // ("천안에서 점심" 에 서울 맛집이 섞여 나오지 않게) 그 지역에 한 곳도 없으면 전체에서 고르고 안내한다.
        boolean regionMissing = false;
        if (criteria.location() != null) {
            List<Scored> local =
                    ranked.stream()
                            .filter(s -> s.restaurant().getAddress().contains(criteria.location()))
                            .toList();
            if (local.isEmpty()) {
                regionMissing = true;
            } else {
                ranked = local;
            }
        }

        boolean anyMatch = ranked.stream().anyMatch(s -> s.matchScore() > 0);

        // 4. AI 선정 (후보 안에서만)
        List<Scored> top = ranked.stream().limit(AI_CANDIDATES).toList();
        List<RecommendedRestaurant> aiResults = pickWithAi(prompt, top);

        boolean usedAi = aiCriteria.isPresent() || !aiResults.isEmpty();

        List<RecommendedRestaurant> results =
                !aiResults.isEmpty()
                        ? aiResults
                        : ranked.stream()
                                // 조건에 맞는 곳이 있으면 맞는 곳만 보여준다. 5개를 채우려고 상관없는 맛집을 섞지 않는다.
                                .filter(s -> !anyMatch || s.matchScore() > 0)
                                .limit(MAX_RESULTS)
                                .map(s -> new RecommendedRestaurant(
                                        RestaurantResponse.from(s.restaurant()), s.reason()))
                                .toList();

        String message;
        if (results.isEmpty()) {
            message = "등록된 맛집이 없어 추천할 수 없습니다.";
        } else if (regionMissing) {
            message = "'" + criteria.location() + "' 에 등록된 맛집이 아직 없어 다른 지역에서 골랐습니다.";
        } else if (!anyMatch && aiResults.isEmpty()) {
            message = "조건에 딱 맞는 곳을 찾지 못해 평점이 높은 맛집을 대신 추천합니다.";
        } else {
            message = "RE:MAP 에 등록된 맛집 중에서 골랐습니다.";
        }

        return new RecommendationResponse(criteria, results, usedAi ? "AI" : "RULE", message);
    }

    /* ============================ 후보 조회 ============================ */

    /**
     * 조건에 맞는 맛집을 DB 에서 가져온다. 결과가 적으면 지역 -> 카테고리 순으로 조건을 풀어 보충한다.
     *
     * <p>모든 조회가 최대 100건 단위라 데이터가 늘어도 메모리에 올리는 양이 제한된다.
     */
    private List<Restaurant> loadCandidates(SearchCriteria criteria) {

        Map<Long, Restaurant> found = new LinkedHashMap<>();

        addAll(found, criteria.category(), criteria.location());
        if (found.size() < MIN_CANDIDATES && criteria.location() != null) {
            addAll(found, criteria.category(), null);
        }
        if (found.size() < MIN_CANDIDATES && criteria.category() != null) {
            addAll(found, null, criteria.location());
        }
        if (found.size() < MIN_CANDIDATES) {
            addAll(found, null, null);
        }

        return new ArrayList<>(found.values());
    }

    private void addAll(Map<Long, Restaurant> found, String category, String region) {
        RestaurantSearchCondition condition =
                new RestaurantSearchCondition(null, region, category, null, null, null);

        restaurantRepository
                .findAll(
                        RestaurantSpecifications.search(condition),
                        PageRequest.of(0, MAX_CANDIDATES, Sort.by(Sort.Direction.DESC, "avgRating")))
                .forEach(r -> found.putIfAbsent(r.getId(), r));
    }

    /* ============================ 점수 계산 ============================ */

    private record Scored(Restaurant restaurant, double matchScore, double total, String reason) {}

    private Scored score(Restaurant r, SearchCriteria criteria, Set<String> words) {

        double match = 0;
        List<String> reasons = new ArrayList<>();

        if (criteria.category() != null && criteria.category().equals(r.getCategory())) {
            match += 3;
            reasons.add(r.getCategory());
        }

        if (criteria.location() != null && r.getAddress().contains(criteria.location())) {
            match += 2;
            reasons.add(criteria.location());
        }

        // 사용자가 직접 말한 단어(keywords)는 분위기/동행/상황에서 미루어 짐작한 단어보다 훨씬 무겁게 친다.
        // 그래야 "비 오는 날 ... 와인바" 에서 국물 요리가 와인 가게를 밀어내지 않는다.
        Set<String> explicit = Set.copyOf(criteria.keywordsOrEmpty());
        String name = r.getName();
        String description = r.getDescription() == null ? "" : r.getDescription();
        List<String> hits = new ArrayList<>();
        for (String word : words) {
            boolean said = explicit.contains(word);
            // "와인바" 는 소개 글의 "와인" 으로도 찾는다.
            String stem = stemOf(word);
            if (name.contains(word) || name.contains(stem)) {
                match += said ? 6 : 1.5;
                hits.add(word);
            } else if (description.contains(word) || description.contains(stem)) {
                match += said ? 5 : 1;
                hits.add(word);
            }
        }
        if (!hits.isEmpty()) {
            reasons.add("'" + String.join("', '", hits.subList(0, Math.min(3, hits.size()))) + "' 관련");
        }

        if (matchesPrice(criteria.priceLevel(), r.getPriceRange())) {
            match += 2;
            reasons.add(r.getPriceRange());
        }

        double rating = r.getAvgRating() == null ? 0 : r.getAvgRating().doubleValue();
        if (rating > 0) {
            reasons.add("평점 " + rating);
        }

        // 평점은 조건이 비슷할 때 순서를 가르는 정도로만 반영한다.
        return new Scored(r, match, match + rating * 0.5, String.join(" · ", reasons));
    }

    /** 가게 종류를 뜻하는 꼬리말. 앞에 남는 말이 두 글자 이상일 때만 뗀다. ("와인바" -> "와인", "바" 는 그대로) */
    private static final List<String> SHOP_SUFFIXES = List.of("전문점", "맛집", "가게", "바", "집");

    static String stemOf(String word) {
        for (String suffix : SHOP_SUFFIXES) {
            if (word.endsWith(suffix) && word.length() - suffix.length() >= 2) {
                return word.substring(0, word.length() - suffix.length());
            }
        }
        return word;
    }

    private static boolean matchesPrice(String level, String priceRange) {
        if (level == null || priceRange == null) {
            return false;
        }
        return switch (level) {
            case "저렴" -> priceRange.equals("1만원 미만") || priceRange.equals("1만원대");
            case "고급" -> priceRange.equals("5만원 이상") || priceRange.equals("2만원대");
            case "보통" -> priceRange.equals("1만원대") || priceRange.equals("2만원대");
            default -> false;
        };
    }

    /* ============================= AI 선정 ============================= */

    /**
     * 상위 후보 중에서 AI 가 고르게 한다.
     *
     * <p>AI 가 돌려준 고유번호는 후보 목록과 대조해 없는 것은 버린다. 같은 곳이 두 번 오면 한 번만 쓴다.
     */
    private List<RecommendedRestaurant> pickWithAi(String prompt, List<Scored> top) {

        if (!aiClient.isAvailable() || top.isEmpty()) {
            return List.of();
        }

        Map<Long, Scored> byId = new LinkedHashMap<>();
        top.forEach(s -> byId.put(s.restaurant().getId(), s));

        List<CandidateView> views =
                top.stream()
                        .map(
                                s -> {
                                    Restaurant r = s.restaurant();
                                    return new CandidateView(
                                            r.getId(),
                                            r.getName(),
                                            r.getCategory(),
                                            r.getAddress(),
                                            r.getDescription(),
                                            r.getPriceRange(),
                                            r.getAvgRating() == null ? null : r.getAvgRating().toPlainString());
                                })
                        .toList();

        List<AiPick> picks = aiClient.pickRestaurants(prompt, views, MAX_RESULTS).orElse(List.of());

        List<RecommendedRestaurant> results = new ArrayList<>();
        for (AiPick pick : picks) {
            Scored scored = byId.remove(pick.id());
            if (scored == null) {
                // 후보에 없는 번호(지어낸 가게이거나 이미 쓴 번호)는 버린다.
                continue;
            }
            String reason = pick.reason() == null || pick.reason().isBlank() ? scored.reason() : pick.reason();
            results.add(new RecommendedRestaurant(RestaurantResponse.from(scored.restaurant()), reason));
            if (results.size() == MAX_RESULTS) {
                break;
            }
        }
        return results;
    }

    /** AI 가 정해진 값 밖의 카테고리를 주면 무시한다. 빈 목록은 null 대신 빈 리스트로 맞춘다. */
    private static SearchCriteria normalize(SearchCriteria c) {
        String category = c.category() != null && CATEGORIES.contains(c.category()) ? c.category() : null;
        return new SearchCriteria(
                category,
                c.location(),
                c.keywordsOrEmpty(),
                c.mood(),
                c.companion(),
                c.priceLevel(),
                c.extrasOrEmpty());
    }
}
