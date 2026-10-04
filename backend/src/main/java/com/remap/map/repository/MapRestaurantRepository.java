package com.remap.map.repository;

import com.remap.map.entity.MapRestaurant;
import com.remap.map.entity.MapRestaurantId;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MapRestaurantRepository extends JpaRepository<MapRestaurant, MapRestaurantId> {

    long countByMapId(Long mapId);

    void deleteByMapId(Long mapId);

    /** 특정 지도에 담긴 맛집 id 목록. */
    @Query("SELECT mr.restaurantId FROM MapRestaurant mr WHERE mr.mapId = :mapId")
    List<Long> findRestaurantIdsByMapId(@Param("mapId") Long mapId);

    /**
     * 여러 지도의 맛집 수를 한 번에 센다.
     *
     * <p>목록 화면에서 지도마다 따로 세면 N+1 이 되므로 한 번의 쿼리로 묶는다. 결과는 [mapId, count] 형태다.
     */
    @Query("SELECT mr.mapId, COUNT(mr) FROM MapRestaurant mr WHERE mr.mapId IN :mapIds GROUP BY mr.mapId")
    List<Object[]> countByMapIds(@Param("mapIds") List<Long> mapIds);

    /** 내가 어느 지도에든 담아 둔 맛집 id 목록. 저장 버튼 상태 표시에 쓴다. */
    @Query("SELECT DISTINCT mr.restaurantId FROM MapRestaurant mr WHERE mr.userId = :userId")
    List<Long> findRestaurantIdsByUserId(@Param("userId") Long userId);

    /** 내가 저장한 맛집 수. 여러 지도에 담긴 같은 맛집은 한 번만 센다. 마이페이지에서 쓴다. */
    @Query("SELECT COUNT(DISTINCT mr.restaurantId) FROM MapRestaurant mr WHERE mr.userId = :userId")
    long countDistinctRestaurantsByUserId(@Param("userId") Long userId);
}
