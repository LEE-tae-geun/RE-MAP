package com.remap.restaurant.repository;

import com.remap.restaurant.dto.RestaurantSearchCondition;
import com.remap.restaurant.entity.Restaurant;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.util.StringUtils;

/**
 * 맛집 검색 조건을 동적으로 조립한다.
 *
 * <p>인덱스 활용 관점 정리 (schema.sql 기준)
 *
 * <ul>
 *   <li>category: idx_restaurant_category 를 완전일치로 그대로 활용한다.
 *   <li>latitude/longitude: idx_restaurant_location 의 선두 컬럼인 latitude 범위 조건으로 탐색 범위를 줄인다.
 *   <li>name: idx_restaurant_name 이 있지만 앞뒤 와일드카드(%키워드%) 검색이라 인덱스를 타지 못한다. 상호명 중간의 단어로도
 *       찾을 수 있어야 해서 의도적으로 부분 일치를 택했다. 데이터가 많아지면 name 에 FULLTEXT 인덱스(ngram 파서)를 추가하는
 *       것이 정석이다.
 *   <li>address: 인덱스가 없어 지역 검색은 전체 스캔이 된다. 지역 검색을 자주 쓴다면 address 인덱스 추가나 지역 컬럼 분리를
 *       검토해야 한다.
 * </ul>
 */
public final class RestaurantSpecifications {

    /** 위도 1도당 거리(km). 경도는 위도에 따라 좁아지므로 cos 을 곱해 계산한다. */
    private static final double KM_PER_DEGREE = 111.32;

    /** 극지방에서 0으로 나누는 것을 막기 위한 하한값. */
    private static final double MIN_COS = 0.01;

    private static final char ESCAPE_CHAR = '!';

    private RestaurantSpecifications() {}

    public static Specification<Restaurant> search(RestaurantSearchCondition condition) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (StringUtils.hasText(condition.name())) {
                predicates.add(
                        cb.like(root.get("name"), containsPattern(condition.name()), ESCAPE_CHAR));
            }

            if (StringUtils.hasText(condition.region())) {
                predicates.add(
                        cb.like(
                                root.get("address"),
                                containsPattern(condition.region()),
                                ESCAPE_CHAR));
            }

            if (condition.province() != null) {
                // "충남 ..." / "충청남도 ..." 처럼 시/도 표기가 여러 가지라 그중 하나로 시작하면 된다.
                predicates.add(
                        cb.or(
                                condition.province().addressPrefixes().stream()
                                        .map(prefix -> cb.like(root.get("address"), escape(prefix) + " %", ESCAPE_CHAR))
                                        .toArray(Predicate[]::new)));
            }

            if (StringUtils.hasText(condition.city())) {
                // 주소를 공백으로 나눈 단어 중 하나와 정확히 같아야 한다.
                // "서구" 를 고르면 "부산 서구 ..." 는 걸리고 "부산 강서구 ..." 는 걸리지 않는다.
                String city = escape(condition.city().trim());
                predicates.add(
                        cb.or(
                                cb.like(root.get("address"), "% " + city + " %", ESCAPE_CHAR),
                                cb.like(root.get("address"), "% " + city, ESCAPE_CHAR)));
            }

            if (StringUtils.hasText(condition.category())) {
                predicates.add(cb.equal(root.get("category"), condition.category()));
            }

            if (condition.hasLocation()) {
                addLocationPredicates(predicates, root, cb, condition);
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }

    /**
     * 중심 좌표에서 반경 안에 들어오는 사각형 범위를 조건으로 추가한다.
     *
     * <p>정확한 원이 아니라 사각형이므로 모서리 쪽은 반경보다 조금 멀리 있는 가게도 포함될 수 있다. 대신 범위 조건이라 인덱스를 활용할 수
     * 있어 조회가 빠르다.
     */
    private static void addLocationPredicates(
            List<Predicate> predicates,
            jakarta.persistence.criteria.Root<Restaurant> root,
            jakarta.persistence.criteria.CriteriaBuilder cb,
            RestaurantSearchCondition condition) {

        double radiusKm = condition.radiusKmOrDefault();
        double centerLat = condition.latitude().doubleValue();

        double latDelta = radiusKm / KM_PER_DEGREE;
        double cos = Math.max(Math.cos(Math.toRadians(centerLat)), MIN_COS);
        double lonDelta = radiusKm / (KM_PER_DEGREE * cos);

        predicates.add(
                cb.between(
                        root.get("latitude"),
                        condition.latitude().subtract(BigDecimal.valueOf(latDelta)),
                        condition.latitude().add(BigDecimal.valueOf(latDelta))));

        predicates.add(
                cb.between(
                        root.get("longitude"),
                        condition.longitude().subtract(BigDecimal.valueOf(lonDelta)),
                        condition.longitude().add(BigDecimal.valueOf(lonDelta))));
    }

    /** 사용자가 입력한 % 나 _ 가 와일드카드로 동작하지 않도록 이스케이프한다. */
    private static String containsPattern(String keyword) {
        return "%" + escape(keyword.trim()) + "%";
    }

    private static String escape(String value) {
        return value.replace(String.valueOf(ESCAPE_CHAR), ESCAPE_CHAR + "" + ESCAPE_CHAR)
                .replace("%", ESCAPE_CHAR + "%")
                .replace("_", ESCAPE_CHAR + "_");
    }
}
