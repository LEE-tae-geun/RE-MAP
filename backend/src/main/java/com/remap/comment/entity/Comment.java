package com.remap.comment.entity;

import com.remap.board.entity.Board;
import com.remap.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import org.hibernate.annotations.CreationTimestamp;

/**
 * 게시글 댓글. schema.sql 의 comment 테이블과 대응한다.
 *
 * <p>DB 기본키는 (id, board_id, user_id) 복합키지만 id 가 AUTO_INCREMENT 라 id 하나만 식별자로 매핑한다.
 */
@Entity
@Table(name = "comment")
public class Comment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "board_id", nullable = false)
    private Board board;

    /** 작성자 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "content", nullable = false, length = 1000)
    private String content;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected Comment() {}

    private Comment(Board board, User user, String content) {
        this.board = board;
        this.user = user;
        this.content = content;
    }

    public static Comment create(Board board, User user, String content) {
        return new Comment(board, user, content);
    }

    /** 내용을 수정한다. 작성자 확인은 서비스 계층에서 끝낸 뒤 호출해야 한다. */
    public void update(String content) {
        this.content = content;
    }

    public boolean isWrittenBy(Long userId) {
        return userId != null && user.getId().equals(userId);
    }

    public Long getId() {
        return id;
    }

    public Board getBoard() {
        return board;
    }

    public User getUser() {
        return user;
    }

    public String getContent() {
        return content;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
