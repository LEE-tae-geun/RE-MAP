package com.remap.follow.repository;

import com.remap.follow.entity.Follow;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FollowRepository extends JpaRepository<Follow, Long> {

    @Query(
            "SELECT COUNT(f) > 0 FROM Follow f"
                    + " WHERE f.follower.id = :followerId AND f.following.id = :followingId")
    boolean existsPair(
            @Param("followerId") Long followerId, @Param("followingId") Long followingId);

    @Query(
            "SELECT f FROM Follow f"
                    + " WHERE f.follower.id = :followerId AND f.following.id = :followingId")
    Optional<Follow> findPair(
            @Param("followerId") Long followerId, @Param("followingId") Long followingId);

    /** 이 사람을 팔로우하는 사람들(팔로워). 이름을 보여주므로 follower 를 fetch join 한다. */
    @Query(
            value =
                    """
                    SELECT f FROM Follow f
                    JOIN FETCH f.follower
                    WHERE f.following.id = :userId
                    ORDER BY f.id DESC
                    """,
            countQuery = "SELECT COUNT(f) FROM Follow f WHERE f.following.id = :userId")
    Page<Follow> findFollowers(@Param("userId") Long userId, Pageable pageable);

    /** 이 사람이 팔로우하는 사람들(팔로잉). 이름을 보여주므로 following 을 fetch join 한다. */
    @Query(
            value =
                    """
                    SELECT f FROM Follow f
                    JOIN FETCH f.following
                    WHERE f.follower.id = :userId
                    ORDER BY f.id DESC
                    """,
            countQuery = "SELECT COUNT(f) FROM Follow f WHERE f.follower.id = :userId")
    Page<Follow> findFollowings(@Param("userId") Long userId, Pageable pageable);

    /** 최근 팔로우한 N명. 마이페이지 최근 활동용. List 라서 COUNT 쿼리가 따라 나가지 않는다. (findFollowings 는 Page) */
    @Query(
            """
            SELECT f FROM Follow f
            JOIN FETCH f.following
            WHERE f.follower.id = :userId
            ORDER BY f.id DESC
            """)
    List<Follow> findRecentFollowings(@Param("userId") Long userId, Pageable pageable);

    @Query("SELECT COUNT(f) FROM Follow f WHERE f.following.id = :userId")
    long countFollowers(@Param("userId") Long userId);

    @Query("SELECT COUNT(f) FROM Follow f WHERE f.follower.id = :userId")
    long countFollowings(@Param("userId") Long userId);

    /**
     * 목록에 나온 사람들 중 보는 사람이 이미 팔로우한 사람.
     *
     * <p>목록의 '팔로우' 버튼 상태를 사람마다 따로 묻지 않고 한 번에 가져온다.
     */
    @Query(
            "SELECT f.following.id FROM Follow f"
                    + " WHERE f.follower.id = :viewerId AND f.following.id IN :userIds")
    List<Long> findFollowingIdsAmong(
            @Param("viewerId") Long viewerId, @Param("userIds") List<Long> userIds);

    /**
     * 목록에 나온 사람들 중 보는 사람을 팔로우하고 있는 사람. (맞팔로우 표시용)
     *
     * <p>findFollowingIdsAmong 의 반대 방향이다. 역시 한 번의 쿼리로 가져온다.
     */
    @Query(
            "SELECT f.follower.id FROM Follow f"
                    + " WHERE f.following.id = :viewerId AND f.follower.id IN :userIds")
    List<Long> findFollowerIdsAmong(
            @Param("viewerId") Long viewerId, @Param("userIds") List<Long> userIds);
}
