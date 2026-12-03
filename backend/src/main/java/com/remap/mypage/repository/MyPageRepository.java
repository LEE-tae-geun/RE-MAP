package com.remap.mypage.repository;

import com.remap.user.entity.User;
import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

/**
 * 마이페이지 전용 조회.
 *
 * <p>Spring Data 리포지토리는 엔티티 하나에 묶여야 해서 User 를 붙였지만, 여러 테이블을 한 번에 센다.
 */
public interface MyPageRepository extends Repository<User, Long> {

    /**
     * 마이페이지 숫자 카드 6개를 쿼리 한 번으로 센다.
     *
     * <p>예전에는 리뷰/맛집/모임/글/팔로워/팔로잉 리포지토리의 count 메서드를 하나씩 불러 쿼리가 6번 나갔다. 각 COUNT 는 인덱스로 금방
     * 끝나서 DB 일보다 "요청 보내고 답 받는" 왕복 비용이 더 컸다. 스칼라 서브쿼리로 묶으면 DB 가 하는 일은 같고 왕복만 1번이 된다.
     *
     * <p>각 서브쿼리는 원래 count 메서드와 같은 조건이다. (map_restaurant 는 같은 맛집을 여러 지도에 담아도 1개로 센다)
     *
     * @return 한 행. [리뷰 수, 저장한 맛집 수, 참여 모임 수, 게시글 수, 팔로워 수, 팔로잉 수]
     */
    @Query(
            value =
                    """
                    SELECT
                        (SELECT COUNT(*) FROM review WHERE user_id = :userId),
                        (SELECT COUNT(DISTINCT restaurant_id) FROM map_restaurant WHERE user_id = :userId),
                        (SELECT COUNT(*) FROM meet_participant WHERE user_id = :userId),
                        (SELECT COUNT(*) FROM board WHERE user_id = :userId),
                        (SELECT COUNT(*) FROM follow WHERE following_id = :userId),
                        (SELECT COUNT(*) FROM follow WHERE follower_id = :userId)
                    """,
            nativeQuery = true)
    List<Object[]> countStats(@Param("userId") Long userId);
}
