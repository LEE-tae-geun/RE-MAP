package com.remap.review.repository;

import com.remap.review.entity.Review;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    /**
     * 특정 맛집의 리뷰 목록.
     *
     * <p>응답에 작성자 이름과 맛집 이름이 모두 들어가므로 둘 다 fetch join 해서 N+1 을 막는다.
     */
    @Query(
            value =
                    """
                    SELECT r FROM Review r
                    JOIN FETCH r.user
                    JOIN FETCH r.restaurant
                    WHERE r.restaurant.id = :restaurantId
                    ORDER BY r.id DESC
                    """,
            countQuery = "SELECT COUNT(r) FROM Review r WHERE r.restaurant.id = :restaurantId")
    Page<Review> findByRestaurantId(@Param("restaurantId") Long restaurantId, Pageable pageable);

    /** 내가 쓴 리뷰 목록. 맛집마다 이름이 달라 fetch join 이 특히 중요하다. */
    @Query(
            value =
                    """
                    SELECT r FROM Review r
                    JOIN FETCH r.user
                    JOIN FETCH r.restaurant
                    WHERE r.user.id = :userId
                    ORDER BY r.id DESC
                    """,
            countQuery = "SELECT COUNT(r) FROM Review r WHERE r.user.id = :userId")
    Page<Review> findByUserId(@Param("userId") Long userId, Pageable pageable);

    /**
     * 내가 쓴 최근 리뷰 N건. 마이페이지 최근 활동용.
     *
     * <p>findByUserId 와 같지만 Page 가 아니라 List 라서 전체 개수(COUNT) 쿼리가 따라 나가지 않는다. 마이페이지는 리뷰 수를
     * 숫자 카드에서 이미 세므로, Page 로 받으면 같은 COUNT 를 두 번 하게 된다.
     */
    @Query(
            """
            SELECT r FROM Review r
            JOIN FETCH r.restaurant
            WHERE r.user.id = :userId
            ORDER BY r.id DESC
            """)
    List<Review> findRecentByUserId(@Param("userId") Long userId, Pageable pageable);

    /** 수정/삭제 시 작성자 확인을 위해 작성자까지 같이 가져온다. */
    @Query("SELECT r FROM Review r JOIN FETCH r.user JOIN FETCH r.restaurant WHERE r.id = :reviewId")
    Optional<Review> findWithUserAndRestaurantById(@Param("reviewId") Long reviewId);

    /** 맛집 평점 평균. 리뷰가 없으면 null 이 나온다. */
    @Query("SELECT AVG(r.rating) FROM Review r WHERE r.restaurant.id = :restaurantId")
    Double averageRatingByRestaurantId(@Param("restaurantId") Long restaurantId);

    long countByRestaurantId(Long restaurantId);

    /** 회원이 쓴 리뷰 수. 마이페이지에서 쓴다. */
    @Query("SELECT COUNT(r) FROM Review r WHERE r.user.id = :userId")
    long countByUserId(@Param("userId") Long userId);
}
