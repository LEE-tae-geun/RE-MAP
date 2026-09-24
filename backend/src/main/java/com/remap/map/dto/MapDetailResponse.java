package com.remap.map.dto;

import com.remap.restaurant.dto.RestaurantResponse;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/** 지도 상세 응답. 지도 정보와 담긴 맛집 목록을 함께 내려준다. */
@Schema(description = "지도 상세 응답")
public record MapDetailResponse(
        @Schema(description = "지도 정보") MapResponse map,
        @Schema(description = "지도에 담긴 맛집 목록") List<RestaurantResponse> restaurants) {

    public static MapDetailResponse of(MapResponse map, List<RestaurantResponse> restaurants) {
        return new MapDetailResponse(map, restaurants);
    }
}
