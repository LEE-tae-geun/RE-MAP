package com.remap.restaurant.repository;

import com.remap.restaurant.entity.Restaurant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface RestaurantRepository
        extends JpaRepository<Restaurant, Long>, JpaSpecificationExecutor<Restaurant> {

    /**
     * 중복 맛집 검사용.
     *
     * <p>상호명과 주소가 모두 같으면 같은 가게로 본다. restaurant 테이블에 UNIQUE 제약이 없어 DB 차원의 보장은 없고, 이 검사에만
     * 의존한다는 점에 유의한다.
     */
    boolean existsByNameAndAddress(String name, String address);
}
