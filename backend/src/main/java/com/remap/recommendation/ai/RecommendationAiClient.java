package com.remap.recommendation.ai;

import com.remap.recommendation.dto.SearchCriteria;
import java.util.List;
import java.util.Optional;

/**
 * 추천에 쓰는 AI 와의 연결 지점.
 *
 * <p>서비스는 이 인터페이스만 알고, 실제 어떤 AI API 를 부르는지는 구현체가 정한다. 다른 AI 로 바꾸려면 구현체만 새로 만들면 된다.
 *
 * <p>두 메서드 모두 실패하거나 AI 를 쓸 수 없으면 Optional.empty() 를 돌려준다. 그러면 서비스가 규칙 기반 방식으로 대신 처리하므로
 * AI 가 없어도 추천 기능은 동작한다.
 */
public interface RecommendationAiClient {

    /** AI 를 쓸 수 있는 상태인지 (API 키 설정 여부 등). */
    boolean isAvailable();

    /** 사용자 문장에서 검색 조건을 뽑는다. */
    Optional<SearchCriteria> extractCriteria(String prompt);

    /**
     * DB 에서 가져온 후보 중에서 사용자 요청에 맞는 곳을 고른다.
     *
     * <p>AI 는 후보의 고유번호와 추천 이유만 돌려준다. 돌려준 고유번호가 후보에 없으면 서비스가 버린다.
     */
    Optional<List<AiPick>> pickRestaurants(String prompt, List<CandidateView> candidates, int maxPicks);

    /** AI 에게 보여줄 후보 정보. DB 에 있는 값만 담는다. */
    record CandidateView(
            Long id,
            String name,
            String category,
            String address,
            String description,
            String priceRange,
            String rating) {}

    /** AI 가 고른 결과. 고유번호와 이유뿐이다. */
    record AiPick(Long id, String reason) {}
}
