package com.remap.board.repository;

import com.remap.board.entity.Board;
import com.remap.board.entity.BoardCategory;
import java.util.List;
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

    /*
     * ---------- FULLTEXT 검색 (검색어에 두 글자 이상 단어가 있을 때) ----------
     *
     * search() 의 LIKE '%검색어%' 는 인덱스를 못 타서, 전체 개수를 세려면 글 전체의 본문을 읽어야 한다.
     * (글 1만 개에서 약 60~70ms, 일치하는 글이 없으면 목록 쿼리도 끝까지 훑어 약 140ms)
     *
     * 그래서 board.ft_board_title_content (ngram FULLTEXT 인덱스) 로 후보를 먼저 좁히고, 후보에만 원래 LIKE 를 다시 건다.
     *   - 인덱스 조건은 "검색어의 두 글자 이상 조각이 모두 들어 있는 글" 이라 원래 LIKE 결과를 빠짐없이 포함한다.
     *   - 거기에 원래 LIKE 를 한 번 더 거니 결과는 search() 와 정확히 같다.
     * 작성자 이름 검색은 user 테이블이라 FULLTEXT 와 OR 로 묶으면 인덱스를 못 쓴다. (MySQL 이 글마다 서브쿼리를 돌린다)
     * 그래서 두 조건을 UNION 으로 따로 구해 글 id 만 모은다. 게시글/작성자는 id 로 다시 한 번에 가져온다.
     *
     * FULLTEXT 검색 비용은 쿼리 실행 전 "FULLTEXT initialization" 단계에서 대부분 든다. (검색어 조각이 흔할수록 비쌈)
     * id 목록과 전체 개수를 따로 물으면 이 비용을 두 번 내므로, COUNT(*) OVER () 로 한 번에 받는다.
     *
     * category 는 영문 코드 문자열(REVIEW 등)이다. native 쿼리라 enum 을 그대로 넘기지 않는다.
     * MySQL 의 BIGINT UNSIGNED 는 드라이버가 BigInteger 로 돌려줄 수 있어 Number 로 받는다.
     */
    String FULLTEXT_HIT_IDS =
            """
            SELECT b.id FROM board b
            WHERE MATCH(b.title, b.content) AGAINST(:fullText IN BOOLEAN MODE)
              AND (b.title LIKE :keyword ESCAPE '!' OR b.content LIKE :keyword ESCAPE '!')
              AND (:category IS NULL OR b.category = :category)
              AND (:userId IS NULL OR b.user_id = :userId)
            UNION
            SELECT b.id FROM board b JOIN `user` u ON u.id = b.user_id
            WHERE u.user_name LIKE :keyword ESCAPE '!'
              AND (:category IS NULL OR b.category = :category)
              AND (:userId IS NULL OR b.user_id = :userId)
            """;

    /**
     * FULLTEXT 검색으로 찾은 글 id 한 페이지(최신 글부터)와 전체 개수.
     *
     * @return 행마다 [글 id, 전체 개수]. 이 페이지에 글이 없으면 빈 목록이라 전체 개수도 알 수 없다.
     */
    @Query(
            value =
                    "SELECT hit.id, COUNT(*) OVER () FROM (" + FULLTEXT_HIT_IDS + ") hit"
                            + " ORDER BY hit.id DESC LIMIT :limit OFFSET :offset",
            nativeQuery = true)
    List<Object[]> searchPageByFullText(
            @Param("fullText") String fullText,
            @Param("keyword") String keyword,
            @Param("category") String category,
            @Param("userId") Long userId,
            @Param("limit") int limit,
            @Param("offset") long offset);

    /** FULLTEXT 검색으로 찾은 글 수. 마지막 페이지를 넘어간 요청처럼 페이지가 비었을 때만 쓴다. */
    @Query(value = "SELECT COUNT(*) FROM (" + FULLTEXT_HIT_IDS + ") hit", nativeQuery = true)
    long countByFullText(
            @Param("fullText") String fullText,
            @Param("keyword") String keyword,
            @Param("category") String category,
            @Param("userId") Long userId);

    /** id 로 게시글과 작성자를 한 번에. 최신 글부터. */
    @Query("SELECT b FROM Board b JOIN FETCH b.user WHERE b.id IN :ids ORDER BY b.id DESC")
    List<Board> findAllWithUserByIdIn(@Param("ids") List<Long> ids);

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

    /** 내가 쓴 최근 글 N건. 마이페이지 최근 활동용. List 라서 COUNT 쿼리가 따라 나가지 않는다. (findByUserId 는 Page) */
    @Query("SELECT b FROM Board b WHERE b.user.id = :userId ORDER BY b.id DESC")
    List<Board> findRecentByUserId(@Param("userId") Long userId, Pageable pageable);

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
