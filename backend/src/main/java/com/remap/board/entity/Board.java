package com.remap.board.entity;

import com.remap.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
 * 맛집 게시판 게시글. schema.sql 의 board 테이블과 대응한다.
 *
 * <p>DB 기본키는 (id, user_id) 복합키지만 id 가 AUTO_INCREMENT 라 그 자체로 행을 유일하게 식별한다. map, meet 과 같은 이유로
 * JPA 에서는 id 하나만 식별자로 매핑한다.
 */
@Entity
@Table(name = "board")
public class Board {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /** 작성자 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** 카테고리. DB 에는 REVIEW 같은 영문 이름이 들어간다. */
    @Enumerated(EnumType.STRING)
    @Column(name = "category", nullable = false, length = 20)
    private BoardCategory category = BoardCategory.DEFAULT;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected Board() {}

    private Board(User user, BoardCategory category, String title, String content) {
        this.user = user;
        this.category = category;
        this.title = title;
        this.content = content;
    }

    public static Board create(User user, BoardCategory category, String title, String content) {
        return new Board(user, category, title, content);
    }

    /** 카테고리, 제목, 내용을 수정한다. 작성자 확인은 서비스 계층에서 끝낸 뒤 호출해야 한다. */
    public void update(BoardCategory category, String title, String content) {
        this.category = category;
        this.title = title;
        this.content = content;
    }

    public boolean isWrittenBy(Long userId) {
        return userId != null && user.getId().equals(userId);
    }

    public Long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public BoardCategory getCategory() {
        return category;
    }

    public String getTitle() {
        return title;
    }

    public String getContent() {
        return content;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
