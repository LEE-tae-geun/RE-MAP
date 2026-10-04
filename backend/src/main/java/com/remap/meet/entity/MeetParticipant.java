package com.remap.meet.entity;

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
 * 모임 참여자. schema.sql 의 meet_participant 테이블과 대응한다.
 *
 * <p>주최자도 모임을 만들 때 참여자로 함께 저장한다. 그래서 이 테이블의 행 수가 곧 현재 인원이다.
 *
 * <p>(meet_id, user_id) 유니크 제약이 "같은 사람이 같은 모임에 두 번 참여할 수 없다"는 규칙을 DB 차원에서 보장한다.
 */
@Entity
@Table(
        name = "meet_participant",
        uniqueConstraints =
                @UniqueConstraint(
                        name = "uq_meet_participant",
                        columnNames = {"meet_id", "user_id"}))
public class MeetParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "meet_id", nullable = false)
    private Meet meet;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @CreationTimestamp
    @Column(name = "joined_at", nullable = false, updatable = false)
    private LocalDateTime joinedAt;

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected MeetParticipant() {}

    private MeetParticipant(Meet meet, User user) {
        this.meet = meet;
        this.user = user;
    }

    public static MeetParticipant create(Meet meet, User user) {
        return new MeetParticipant(meet, user);
    }

    public Long getId() {
        return id;
    }

    public Meet getMeet() {
        return meet;
    }

    public User getUser() {
        return user;
    }

    public LocalDateTime getJoinedAt() {
        return joinedAt;
    }
}
