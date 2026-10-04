package com.remap.comment.repository;

import com.remap.comment.entity.Comment;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    /**
     * 게시글의 댓글 목록. 먼저 단 댓글부터 보여준다.
     *
     * <p>댓글마다 작성자 이름이 필요하므로 작성자를 fetch join 한다. 댓글이 몇 개든 쿼리는 한 번이다.
     */
    @Query(
            """
            SELECT c FROM Comment c
            JOIN FETCH c.user
            WHERE c.board.id = :boardId
            ORDER BY c.id ASC
            """)
    List<Comment> findAllWithUserByBoardId(@Param("boardId") Long boardId);

    /** 수정/삭제. 작성자 확인을 위해 작성자를 함께 가져온다. */
    @Query("SELECT c FROM Comment c JOIN FETCH c.user WHERE c.id = :commentId")
    Optional<Comment> findWithUserById(@Param("commentId") Long commentId);

    @Query("SELECT COUNT(c) FROM Comment c WHERE c.board.id = :boardId")
    long countByBoardId(@Param("boardId") Long boardId);

    /**
     * 여러 게시글의 댓글 수를 한 번에 센다.
     *
     * <p>목록에서 게시글마다 따로 세면 N+1 이 되므로 한 번의 쿼리로 묶는다. 결과는 [boardId, count] 형태다.
     */
    @Query(
            "SELECT c.board.id, COUNT(c) FROM Comment c"
                    + " WHERE c.board.id IN :boardIds GROUP BY c.board.id")
    List<Object[]> countByBoardIds(@Param("boardIds") List<Long> boardIds);

    /** 회원이 단 최근 댓글. 마이페이지 최근 활동에서 게시글 제목을 함께 보여주므로 게시글을 fetch join 한다. */
    @Query("SELECT c FROM Comment c JOIN FETCH c.board WHERE c.user.id = :userId ORDER BY c.id DESC")
    List<Comment> findRecentByUserId(@Param("userId") Long userId, Pageable pageable);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Comment c WHERE c.board.id = :boardId")
    void deleteByBoardId(@Param("boardId") Long boardId);
}
