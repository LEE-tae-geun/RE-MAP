package com.remap.map.repository;

import com.remap.map.entity.RestaurantMap;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RestaurantMapRepository extends JpaRepository<RestaurantMap, Long> {

    /** 내 지도 목록. 최근에 만든 것부터 보여준다. */
    @Query("SELECT m FROM RestaurantMap m JOIN FETCH m.owner WHERE m.owner.id = :userId ORDER BY m.id DESC")
    List<RestaurantMap> findByOwnerId(@Param("userId") Long userId);

    /** 상세 조회. 소유자 이름을 함께 보여주므로 fetch join 한다. */
    @Query("SELECT m FROM RestaurantMap m JOIN FETCH m.owner WHERE m.id = :mapId")
    Optional<RestaurantMap> findWithOwnerById(@Param("mapId") Long mapId);

    /**
     * 공개된 지도 목록.
     *
     * <p>비공개 지도는 아예 조회 대상에서 빠지므로, 목록에서는 남의 비공개 지도가 보일 여지가 없다.
     */
    @Query(
            value =
                    "SELECT m FROM RestaurantMap m JOIN FETCH m.owner"
                            + " WHERE m.isPublic = true ORDER BY m.id DESC",
            countQuery = "SELECT COUNT(m) FROM RestaurantMap m WHERE m.isPublic = true")
    Page<RestaurantMap> findPublicMaps(Pageable pageable);

    /** 저장 버튼이 쓰는 기본 지도. 가장 먼저 만든 지도를 쓴다. */
    @Query("SELECT m FROM RestaurantMap m WHERE m.owner.id = :userId ORDER BY m.id ASC LIMIT 1")
    Optional<RestaurantMap> findFirstByOwnerId(@Param("userId") Long userId);
}
