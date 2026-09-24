package com.remap.map.entity;

import java.io.Serializable;
import java.util.Objects;

/**
 * map_restaurant 의 복합 기본키 (restaurant_id, map_id, user_id).
 *
 * <p>세 컬럼 모두 자동 생성이 아닌 일반 FK 라서 @IdClass 로 그대로 표현할 수 있다.
 */
public class MapRestaurantId implements Serializable {

    private Long restaurantId;
    private Long mapId;
    private Long userId;

    public MapRestaurantId() {}

    public MapRestaurantId(Long restaurantId, Long mapId, Long userId) {
        this.restaurantId = restaurantId;
        this.mapId = mapId;
        this.userId = userId;
    }

    public Long getRestaurantId() {
        return restaurantId;
    }

    public Long getMapId() {
        return mapId;
    }

    public Long getUserId() {
        return userId;
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        if (!(other instanceof MapRestaurantId that)) {
            return false;
        }
        return Objects.equals(restaurantId, that.restaurantId)
                && Objects.equals(mapId, that.mapId)
                && Objects.equals(userId, that.userId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(restaurantId, mapId, userId);
    }
}
