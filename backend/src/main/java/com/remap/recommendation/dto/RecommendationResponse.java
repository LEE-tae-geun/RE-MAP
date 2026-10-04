package com.remap.recommendation.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/** AI 맛집 추천 응답. */
@Schema(description = "AI 맛집 추천 응답")
public record RecommendationResponse(
        @Schema(description = "사용자 문장에서 뽑아낸 조건") SearchCriteria criteria,
        @Schema(description = "추천 맛집 (최대 5곳, 추천 순)") List<RecommendedRestaurant> recommendations,
        @Schema(description = "조건 분석과 선정을 누가 했는지. AI 또는 RULE (AI 미설정/실패 시 규칙 기반)", example = "AI")
                @JsonProperty("analyzed_by")
                String analyzedBy,
        @Schema(description = "화면에 보여줄 한 줄 안내") String message) {}
