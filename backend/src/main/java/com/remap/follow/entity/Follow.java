package com.remap.follow.entity;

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
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDateTime;
import org.hibernate.annotations.CreationTimestamp;

/**
 * 팔로우 관계. schema.sql 의 follow 테이블과 대응한다.
 *
 * <p>follower 가 following 을 팔로우한다. (프롬프트의 user_id 가 follower_id 에 해당)
 *
 * <p>DB 기본키는 (id, follower_id, following_id) 복합키지만 id 가 AUTO_INCREMENT 라 id 하나만 식별자로 매핑한다.
 * (follower_id, following_id) 유니크 제약이 같은 사람을 두 번 팔로우하는 것을 DB 차원에서 막는다.
 */
@Entity
@Table(
        name = "follow",
        uniqueConstraints =
                @UniqueConstraint(
                        name = "uq_follow_pair",
                        columnNames = {"follower_id", "following_id"}))
public class Follow {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /** 팔로우 하는 사람 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "follower_id", nullable = false)
    private User follower;

    /** 팔로우 받는 사람 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "following_id", nullable = false)
    private User following;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected Follow() {}

    private Follow(User follower, User following) {
        this.follower = follower;
        this.following = following;
    }

    public static Follow create(User follower, User following) {
        return new Follow(follower, following);
    }

    public Long getId() {
        return id;
    }

    public User getFollower() {
        return follower;
    }

    public User getFollowing() {
        return following;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
