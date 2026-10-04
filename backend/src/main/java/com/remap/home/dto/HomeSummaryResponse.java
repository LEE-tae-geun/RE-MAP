package com.remap.home.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.Map;

/** 메인 화면 숫자 모음. 히어로 영역 통계와 카테고리별 맛집 수에 쓴다. */
@Schema(description = "메인 화면 요약")
public record HomeSummaryResponse(
        @Schema(description = "등록된 맛집 수", example = "19") @JsonProperty("restaurant_count")
                long restaurantCount,
        @Schema(description = "가입한 회원 수", example = "12") @JsonProperty("user_count") long userCount,
        @Schema(description = "작성된 리뷰 수", example = "4") @JsonProperty("review_count") long reviewCount,
        @Schema(description = "카테고리별 맛집 수", example = "{\"한식\": 6, \"일식\": 4}")
                @JsonProperty("category_counts")
                Map<String, Long> categoryCounts) {}
