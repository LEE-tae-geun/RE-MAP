package com.remap.restaurant.repository;

import com.remap.restaurant.entity.Restaurant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface RestaurantRepository
        extends JpaRepository<Restaurant, Long>, JpaSpecificationExecutor<Restaurant> {

    /**
     * 중복 맛집 검사용.
     *
     * <p>상호명과 주소가 모두 같으면 같은 가게로 본다. restaurant 테이블에 UNIQUE 제약이 없어 DB 차원의 보장은 없고, 이 검사에만
     * 의존한다는 점에 유의한다.
     */
    boolean existsByNameAndAddress(String name, String address);

    /** 카카오 장소 id 로 찾는다. 같은 가게가 이미 등록되었는지 확인할 때 쓴다. */
    Optional<Restaurant> findByKakaoPlaceId(String kakaoPlaceId);

    /** 검색 결과 여러 곳 중 이미 등록된 것. 장소마다 따로 조회하지 않도록 한 번에 가져온다. */
    List<Restaurant> findAllByKakaoPlaceIdIn(Collection<String> kakaoPlaceIds);

    /** 카카오 id 가 아직 없는 샘플 맛집 중 상호명과 주소가 같은 것. 카카오 장소와 연결할 때 쓴다. */
    Optional<Restaurant> findFirstByNameAndAddressAndKakaoPlaceIdIsNull(String name, String address);

    /** 카테고리별 맛집 수. 메인 화면 카테고리 목록에 쓴다. 결과는 [category, count] 형태다. */
    @Query("SELECT r.category, COUNT(r) FROM Restaurant r GROUP BY r.category")
    List<Object[]> countByCategory();
}
