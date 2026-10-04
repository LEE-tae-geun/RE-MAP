package com.remap.restaurant.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.restaurant.entity.Restaurant;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 맛집 응답 DTO. 목록과 상세보기 모두 이 형식을 사용한다.
 *
 * <p>Entity 를 그대로 노출하지 않는다. 등록자(created_by)는 개인정보라 응답에 포함하지 않는다.
 */
@Schema(description = "맛집 응답")
public record RestaurantResponse(
        @Schema(description = "맛집 고유번호", example = "1") Long id,
        @Schema(description = "상호명", example = "한옥집 삼계탕") String name,
        @Schema(description = "카테고리", example = "한식") String category,
        @Schema(description = "식당 주소", example = "서울 종로구 삼계탕길 12") String address,
        @Schema(description = "위도", example = "37.5730000") BigDecimal latitude,
        @Schema(description = "경도", example = "126.9850000") BigDecimal longitude,
        @Schema(description = "가게 소개") String description,
        @Schema(description = "전화번호", example = "02-733-1240") String phone,
        @Schema(description = "영업시간", example = "매일 11:00 - 21:30")
                @JsonProperty("open_hours")
                String openHours,
        @Schema(description = "가격대", example = "2만원대") @JsonProperty("price_range")
                String priceRange,
        @Schema(description = "대표 이미지 경로/URL") @JsonProperty("image_url") String imageUrl,
        @Schema(description = "평점 평균", example = "4.6") @JsonProperty("avg_rating")
                BigDecimal avgRating,
        @Schema(description = "리뷰 개수", example = "218") @JsonProperty("review_count")
                Integer reviewCount,
        @Schema(description = "카카오맵 장소 링크. 샘플 데이터는 null") @JsonProperty("kakao_place_url")
                String kakaoPlaceUrl,
        @Schema(description = "등록 시간") @JsonProperty("created_at") LocalDateTime createdAt) {

    public static RestaurantResponse from(Restaurant restaurant) {
        return new RestaurantResponse(
                restaurant.getId(),
                restaurant.getName(),
                restaurant.getCategory(),
                restaurant.getAddress(),
                restaurant.getLatitude(),
                restaurant.getLongitude(),
                restaurant.getDescription(),
                restaurant.getPhone(),
                restaurant.getOpenHours(),
                restaurant.getPriceRange(),
                restaurant.getImageUrl(),
                restaurant.getAvgRating(),
                restaurant.getReviewCount(),
                restaurant.getKakaoPlaceUrl(),
                restaurant.getCreatedAt());
    }
}
