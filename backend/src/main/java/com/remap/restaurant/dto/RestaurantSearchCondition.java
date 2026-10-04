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
        Double radiusKm,
        /** 시/도. 주소 앞부분으로 판단한다. (Province 참고) */
        Province province,
        /** 시/군/구. 주소 안의 단어로 완전 일치한다. ("서구" 가 "강서구" 에 걸리지 않는다) */
        String city) {

    /** 시/도, 시/군/구 조건이 없는 기존 형태. 다른 기능(AI 추천, 주변 검색)이 그대로 쓴다. */
    public RestaurantSearchCondition(
            String name,
            String region,
            String category,
            BigDecimal latitude,
            BigDecimal longitude,
            Double radiusKm) {
        this(name, region, category, latitude, longitude, radiusKm, null, null);
    }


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
