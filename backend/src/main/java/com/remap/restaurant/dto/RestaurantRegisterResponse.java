package com.remap.restaurant.dto;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * 맛집 등록 결과.
 *
 * <p>같은 카카오 장소가 이미 등록되어 있으면 에러 대신 기존 맛집을 돌려준다(created = false). 그래야 화면에서 "등록 -> 내 맛집에
 * 저장" 흐름이 끊기지 않는다.
 */
@Schema(description = "맛집 등록 결과")
public record RestaurantRegisterResponse(
        @Schema(description = "맛집 정보") RestaurantResponse restaurant,
        @Schema(description = "새로 등록했으면 true, 이미 있던 맛집이면 false") boolean created) {}
