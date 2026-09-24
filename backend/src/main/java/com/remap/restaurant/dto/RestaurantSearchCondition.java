package com.remap.restaurant.dto;

import java.math.BigDecimal;

/**
 * 맛집 검색 조건.
 *
 * <p>모든 조건은 선택이며, 값이 들어온 것만 AND 로 묶여 적용된다(복합 검색).
 *
 * <p>위치 기반 검색은 latitude 와 longitude 가 함께 있어야 하며, radiusKm 를 생략하면 기본 반경이 쓰인다.
 */
public record RestaurantSearchCondition(
        /** 상호명 부분 일치 */
        String name,
        /** 지역. 주소에 대한 부분 일치로 처리한다. */
        String region,
        /** 카테고리 완전 일치 */
        String category,
        BigDecimal latitude,
        BigDecimal longitude,
        Double radiusKm) {

    /** 위치 기반 검색 기본 반경(km) */
    public static final double DEFAULT_RADIUS_KM = 3.0;

    public boolean hasLocation() {
        return latitude != null && longitude != null;
    }

    /** 위경도 중 하나만 들어온 잘못된 조합인지 확인한다. */
    public boolean hasIncompleteLocation() {
        return (latitude == null) != (longitude == null);
    }

    public double radiusKmOrDefault() {
        return radiusKm == null ? DEFAULT_RADIUS_KM : radiusKm;
    }
}
