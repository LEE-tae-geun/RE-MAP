package com.remap.recommendation.dto;

import com.remap.restaurant.dto.RestaurantResponse;
import io.swagger.v3.oas.annotations.media.Schema;

/**
 * 추천된 맛집 한 곳.
 *
 * <p>restaurant 는 항상 DB 에서 조회한 실제 맛집이다. AI 가 돌려준 것은 고유번호와 추천 이유뿐이고, 고유번호도 DB 후보 목록에 있는
 * 것만 받아들인다.
 */
@Schema(description = "추천 맛집")
public record RecommendedRestaurant(
        @Schema(description = "맛집 정보 (DB 조회 결과)") RestaurantResponse restaurant,
        @Schema(description = "추천 이유", example = "와인 리스트가 넓고 분위기 있는 스테이크하우스입니다.") String reason) {}
