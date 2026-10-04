package com.remap.restaurant.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;

/** 주변 맛집 한 곳. 맛집 정보와 기준 위치로부터의 거리를 함께 내려준다. */
@Schema(description = "주변 맛집")
public record NearbyRestaurantResponse(
        @Schema(description = "맛집 정보") RestaurantResponse restaurant,
        @Schema(description = "기준 위치에서의 직선거리(km), 소수 둘째 자리", example = "0.42")
                @JsonProperty("distance_km")
                double distanceKm) {}
