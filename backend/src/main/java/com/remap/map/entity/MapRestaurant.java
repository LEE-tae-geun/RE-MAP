package com.remap.map.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;

/**
 * 지도에 담긴 맛집. Map 과 Restaurant 의 N:M 을 잇는 중간 테이블이다.
 *
 * <p>순수한 연결 테이블이라 관계 매핑 없이 세 개의 FK 값만 들고 있다. 복합 기본키 자체가 "같은 지도에 같은 맛집을 두 번 담을 수 없다"는
 * 규칙을 DB 차원에서 보장한다.
 */
@Entity
@Table(name = "map_restaurant")
@IdClass(MapRestaurantId.class)
public class MapRestaurant {

    @Id
    @Column(name = "restaurant_id")
    private Long restaurantId;

    @Id
    @Column(name = "map_id")
    private Long mapId;

    /** 지도 소유자. map 을 통해서도 알 수 있지만 ERD 상 기본키에 포함되어 있다. */
    @Id
    @Column(name = "user_id")
    private Long userId;

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected MapRestaurant() {}

    private MapRestaurant(Long restaurantId, Long mapId, Long userId) {
        this.restaurantId = restaurantId;
        this.mapId = mapId;
        this.userId = userId;
    }

    public static MapRestaurant create(Long restaurantId, Long mapId, Long userId) {
        return new MapRestaurant(restaurantId, mapId, userId);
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
}
