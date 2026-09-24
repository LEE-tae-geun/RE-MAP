package com.remap.map.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.map.entity.RestaurantMap;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;

/** 지도 요약 응답. 목록에서 사용한다. */
@Schema(description = "지도 응답")
public record MapResponse(
        @Schema(description = "지도 고유번호", example = "1") Long id,
        @Schema(description = "지도 이름", example = "주말에 가볼 곳") String title,
        @Schema(description = "공개 여부") @JsonProperty("is_public") boolean isPublic,
        @Schema(description = "소유자 고유번호", example = "6") @JsonProperty("owner_id") Long ownerId,
        @Schema(description = "소유자 이름", example = "홍길동") @JsonProperty("owner_name")
                String ownerName,
        @Schema(description = "담긴 맛집 수", example = "8") @JsonProperty("restaurant_count")
                long restaurantCount,
        @Schema(description = "만든 시간") @JsonProperty("created_at") LocalDateTime createdAt) {

    public static MapResponse of(RestaurantMap map, long restaurantCount) {
        return new MapResponse(
                map.getId(),
                map.getTitle(),
                map.isPublic(),
                map.getOwner().getId(),
                map.getOwner().getUserName(),
                restaurantCount,
                map.getCreatedAt());
    }
}
