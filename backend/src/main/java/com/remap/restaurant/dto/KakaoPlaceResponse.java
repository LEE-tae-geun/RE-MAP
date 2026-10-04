package com.remap.restaurant.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;

/** 카카오 장소 검색 결과 한 곳. 등록 화면에서 고를 후보로 쓴다. */
@Schema(description = "카카오 장소 검색 결과")
public record KakaoPlaceResponse(
        @Schema(description = "카카오 장소 id", example = "8165530") @JsonProperty("kakao_place_id")
                String kakaoPlaceId,
        @Schema(description = "상호명", example = "토속촌삼계탕") String name,
        @Schema(description = "RE:MAP 카테고리로 바꾼 값", example = "한식") String category,
        @Schema(description = "카카오 원본 분류", example = "음식점 > 한식 > 삼계탕") @JsonProperty("kakao_category")
                String kakaoCategory,
        @Schema(description = "주소 (도로명 우선)", example = "서울 종로구 자하문로5길 5") String address,
        @Schema(description = "위도") BigDecimal latitude,
        @Schema(description = "경도") BigDecimal longitude,
        @Schema(description = "전화번호") String phone,
        @Schema(description = "카카오맵 장소 링크") @JsonProperty("place_url") String placeUrl,
        @Schema(description = "이미 RE:MAP 에 등록되어 있으면 그 맛집 고유번호, 아니면 null")
                @JsonProperty("registered_restaurant_id")
                Long registeredRestaurantId) {}
