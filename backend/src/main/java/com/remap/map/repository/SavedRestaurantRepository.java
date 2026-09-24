package com.remap.map.repository;

import com.remap.restaurant.entity.Restaurant;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

/**
 * 지도에 담긴 맛집을 Restaurant 형태로 꺼내오는 조회 전용 리포지토리.
 *
 * <p>map_restaurant 자체는 MapRestaurant 엔티티로 다루지만, 화면에는 맛집 정보가 필요해서 조인 결과를 Restaurant 로 받는다.
 */
public interface SavedRestaurantRepository extends Repository<Restaurant, Long> {

    /** 특정 지도에 담긴 맛집 목록. */
    @Query(
            value =
                    """
                    SELECT r.* FROM restaurant r
                    JOIN map_restaurant mr ON mr.restaurant_id = r.id
                    WHERE mr.map_id = :mapId
                    ORDER BY r.id DESC
                    """,
            countQuery =
                    """
                    SELECT COUNT(*) FROM restaurant r
                    JOIN map_restaurant mr ON mr.restaurant_id = r.id
                    WHERE mr.map_id = :mapId
                    """,
            nativeQuery = true)
    Page<Restaurant> findByMapId(@Param("mapId") Long mapId, Pageable pageable);

    /** 특정 지도에 담긴 맛집 전체 (페이지 없이). 지도 상세에서 사용한다. */
    @Query(
            value =
                    """
                    SELECT r.* FROM restaurant r
                    JOIN map_restaurant mr ON mr.restaurant_id = r.id
                    WHERE mr.map_id = :mapId
                    ORDER BY r.id DESC
                    """,
            nativeQuery = true)
    List<Restaurant> findAllByMapId(@Param("mapId") Long mapId);

    /**
     * 내가 가진 모든 지도에 담긴 맛집 목록.
     *
     * <p>지도가 여러 개여도 한 맛집이 두 번 나오지 않도록 중복을 제거한다.
     */
    @Query(
            value =
                    """
                    SELECT DISTINCT r.* FROM restaurant r
                    JOIN map_restaurant mr ON mr.restaurant_id = r.id
                    WHERE mr.user_id = :userId
                    ORDER BY r.id DESC
                    """,
            countQuery =
                    """
                    SELECT COUNT(DISTINCT r.id) FROM restaurant r
                    JOIN map_restaurant mr ON mr.restaurant_id = r.id
                    WHERE mr.user_id = :userId
                    """,
            nativeQuery = true)
    Page<Restaurant> findSavedByUserId(@Param("userId") Long userId, Pageable pageable);
}
