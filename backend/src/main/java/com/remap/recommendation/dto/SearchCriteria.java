package com.remap.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/**
 * 사용자 문장에서 뽑아낸 검색 조건.
 *
 * <p>AI 든 규칙 기반이든 결과는 이 모양으로 맞춘다. 모든 값은 비어 있을 수 있다. 이 조건은 DB 조회와 점수 계산에만 쓰이고,
 * 맛집 정보 자체를 만들지는 않는다.
 */
@Schema(description = "추출된 검색 조건")
public record SearchCriteria(
        @Schema(description = "카테고리 (한식, 일식, 양식, 카페, 아시안, 디저트, 기타 중 하나)", example = "양식")
                String category,
        @Schema(description = "지역. 주소 검색에 쓰는 구 이름", example = "용산구") String location,
        @Schema(description = "가게 이름/소개에서 찾을 단어", example = "[\"와인\"]") List<String> keywords,
        @Schema(description = "분위기", example = "로맨틱") String mood,
        @Schema(description = "동행 대상", example = "연인") String companion,
        @Schema(description = "가격대 (저렴 / 보통 / 고급)", example = "고급") @JsonProperty("price_level")
                String priceLevel,
        @Schema(description = "기타 조건", example = "[\"비 오는 날\"]") List<String> extras) {

    public static SearchCriteria empty() {
        return new SearchCriteria(null, null, List.of(), null, null, null, List.of());
    }

    public List<String> keywordsOrEmpty() {
        return keywords == null ? List.of() : keywords;
    }

    public List<String> extrasOrEmpty() {
        return extras == null ? List.of() : extras;
    }
}
