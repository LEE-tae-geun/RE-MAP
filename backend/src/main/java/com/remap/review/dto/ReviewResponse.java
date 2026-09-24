package com.remap.review.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.review.entity.Review;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;

/**
 * 리뷰 응답 DTO.
 *
 * <p>Entity 를 그대로 노출하지 않는다. 작성자는 고유번호와 이름만 내보낸다.
 *
 * <p>맛집 정보(restaurant_id, restaurant_name)는 "내가 쓴 리뷰" 목록에서 어느 가게의 리뷰인지 보여주기 위한 것이다.
 */
@Schema(description = "리뷰 응답")
public record ReviewResponse(
        @Schema(description = "리뷰 고유번호", example = "1") Long id,
        @Schema(description = "작성자 고유번호", example = "6") @JsonProperty("user_id") Long userId,
        @Schema(description = "작성자 이름", example = "홍길동") @JsonProperty("user_name")
                String userName,
        @Schema(description = "맛집 고유번호", example = "1") @JsonProperty("restaurant_id")
                Long restaurantId,
        @Schema(description = "맛집 이름", example = "한옥집 삼계탕") @JsonProperty("restaurant_name")
                String restaurantName,
        @Schema(description = "별점", example = "5") Integer rating,
        @Schema(description = "리뷰 내용") String content,
        @Schema(description = "작성 시간") @JsonProperty("created_at") LocalDateTime createdAt) {

    public static ReviewResponse from(Review review) {
        return new ReviewResponse(
                review.getId(),
                review.getUser().getId(),
                review.getUser().getUserName(),
                review.getRestaurant().getId(),
                review.getRestaurant().getName(),
                review.getRating(),
                review.getContent(),
                review.getCreatedAt());
    }
}
