package com.remap.board.repository;

import com.remap.board.entity.Board;
import com.remap.board.entity.BoardCategory;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BoardRepository extends JpaRepository<Board, Long> {

    /**
     * 게시글 목록. 최신 글부터 보여준다.
     *
     * <p>목록에 작성자 이름이 나오므로 작성자를 fetch join 해서 N+1 을 막는다.
     *
     * @param keyword LIKE 패턴. 검색어가 없으면 null 을 넘긴다. 제목, 내용, 작성자 이름에서 찾는다.
     * @param category 카테고리. 전체면 null
     * @param userId 작성자. 이 회원의 글만 볼 때 쓰고, 전체면 null
     */
    @Query(
            value =
                    """
                    SELECT b FROM Board b
                    JOIN FETCH b.user u
                    WHERE (:userId IS NULL OR u.id = :userId)
                      AND (:category IS NULL OR b.category = :category)
                      AND (:keyword IS NULL
                           OR b.title LIKE :keyword ESCAPE '!'
                           OR b.content LIKE :keyword ESCAPE '!'
                           OR u.userName LIKE :keyword ESCAPE '!')
                    ORDER BY b.id DESC
                    """,
            countQuery =
                    """
                    SELECT COUNT(b) FROM Board b
                    JOIN b.user u
                    WHERE (:userId IS NULL OR u.id = :userId)
                      AND (:category IS NULL OR b.category = :category)
                      AND (:keyword IS NULL
                           OR b.title LIKE :keyword ESCAPE '!'
                           OR b.content LIKE :keyword ESCAPE '!'
                           OR u.userName LIKE :keyword ESCAPE '!')
                    """)
    Page<Board> search(
            @Param("keyword") String keyword,
            @Param("category") BoardCategory category,
            @Param("userId") Long userId,
            Pageable pageable);

    /**
     * 내가 팔로우하는 사람들이 쓴 글. 최신 글부터.
     *
     * <p>팔로우 목록을 먼저 가져와 IN 으로 넘기지 않고 서브쿼리로 한 번에 거른다. (팔로우가 많아도 쿼리 1번)
     *
     * @param keyword LIKE 패턴. 없으면 null
     * @param category 카테고리. 전체면 null
     */
    @Query(
            value =
                    """
                    SELECT b FROM Board b
                    JOIN FETCH b.user u
                    WHERE u.id IN (SELECT f.following.id FROM Follow f WHERE f.follower.id = :viewerId)
                      AND (:category IS NULL OR b.category = :category)
                      AND (:keyword IS NULL
                           OR b.title LIKE :keyword ESCAPE '!'
                           OR b.content LIKE :keyword ESCAPE '!'
                           OR u.userName LIKE :keyword ESCAPE '!')
                    ORDER BY b.id DESC
                    """,
            countQuery =
                    """
                    SELECT COUNT(b) FROM Board b
                    JOIN b.user u
                    WHERE u.id IN (SELECT f.following.id FROM Follow f WHERE f.follower.id = :viewerId)
                      AND (:category IS NULL OR b.category = :category)
                      AND (:keyword IS NULL
                           OR b.title LIKE :keyword ESCAPE '!'
                           OR b.content LIKE :keyword ESCAPE '!'
                           OR u.userName LIKE :keyword ESCAPE '!')
                    """)
    Page<Board> searchFollowing(
            @Param("viewerId") Long viewerId,
            @Param("keyword") String keyword,
            @Param("category") BoardCategory category,
            Pageable pageable);

    /** 내가 쓴 글. */
    @Query(
            value = "SELECT b FROM Board b JOIN FETCH b.user WHERE b.user.id = :userId ORDER BY b.id DESC",
            countQuery = "SELECT COUNT(b) FROM Board b WHERE b.user.id = :userId")
    Page<Board> findByUserId(@Param("userId") Long userId, Pageable pageable);

    /** 내가 쓴 글 중 한 카테고리. */
    @Query(
            value =
                    "SELECT b FROM Board b JOIN FETCH b.user"
                            + " WHERE b.user.id = :userId AND b.category = :category ORDER BY b.id DESC",
            countQuery =
                    "SELECT COUNT(b) FROM Board b WHERE b.user.id = :userId AND b.category = :category")
    Page<Board> findByUserIdAndCategory(
            @Param("userId") Long userId,
            @Param("category") BoardCategory category,
            Pageable pageable);

    /** 회원이 쓴 글 수. 마이페이지에서 쓴다. */
    @Query("SELECT COUNT(b) FROM Board b WHERE b.user.id = :userId")
    long countByUserId(@Param("userId") Long userId);

    /** 상세/수정/삭제. 작성자 확인과 이름 표시를 위해 작성자를 함께 가져온다. */
    @Query("SELECT b FROM Board b JOIN FETCH b.user WHERE b.id = :boardId")
    Optional<Board> findWithUserById(@Param("boardId") Long boardId);
}
