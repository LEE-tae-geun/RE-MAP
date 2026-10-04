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
import java.time.LocalDateTime;
import org.hibernate.annotations.CreationTimestamp;

/**
 * 밥친구 모임. schema.sql 의 meet 테이블과 대응한다.
 *
 * <p>DB 기본키는 (id, host_id) 복합키지만 id 가 AUTO_INCREMENT 라 그 자체로 행을 유일하게 식별한다. map 테이블과 같은 이유로
 * JPA 에서는 id 하나만 식별자로 매핑한다.
 *
 * <p>모집 상태 규칙
 *
 * <ul>
 *   <li>is_recruiting 은 주최자가 직접 마감하거나 다시 열 때만 바뀐다. 정원이 찼다고 자동으로 마감하지 않는다.
 *   <li>만날 시간(meeting_at)이 지나면 is_recruiting 값과 관계없이 마감으로 본다. 모집 기한을 따로 저장하는 컬럼이 없어
 *       만날 시간을 모집 기한으로 쓴다.
 * </ul>
 */
@Entity
@Table(name = "meet")
public class Meet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /** 주최자 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "host_id", nullable = false)
    private User host;

    @Column(name = "title", nullable = false, length = 200)
    private String title;

    /** 모집 내용 */
    @Column(name = "description", nullable = false, columnDefinition = "TEXT")
    private String description;

    /** 만나는 장소 */
    @Column(name = "location", nullable = false, length = 255)
    private String location;

    /** 만날 시간. 모집 기한으로도 쓴다. */
    @Column(name = "meeting_at", nullable = false)
    private LocalDateTime meetingAt;

    /** 모집 정원. 주최자를 포함한 인원이다. */
    @Column(name = "max_participants", nullable = false)
    private Integer maxParticipants;

    /** 주최자가 정한 모집 상태. TRUE 모집중, FALSE 마감 */
    @Column(name = "is_recruiting", nullable = false)
    private boolean isRecruiting;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected Meet() {}

    private Meet(
            User host,
            String title,
            String description,
            String location,
            LocalDateTime meetingAt,
            int maxParticipants) {
        this.host = host;
        this.title = title;
        this.description = description;
        this.location = location;
        this.meetingAt = meetingAt;
        this.maxParticipants = maxParticipants;
        this.isRecruiting = true;
    }

    public static Meet create(
            User host,
            String title,
            String description,
            String location,
            LocalDateTime meetingAt,
            int maxParticipants) {
        return new Meet(host, title, description, location, meetingAt, maxParticipants);
    }

    /** 모임 정보를 수정한다. 주최자 확인과 정원 검증은 서비스 계층에서 끝낸 뒤 호출해야 한다. */
    public void update(
            String title,
            String description,
            String location,
            LocalDateTime meetingAt,
            int maxParticipants) {
        this.title = title;
        this.description = description;
        this.location = location;
        this.meetingAt = meetingAt;
        this.maxParticipants = maxParticipants;
    }

    /** 주최자가 모집을 마감하거나 다시 연다. */
    public void changeRecruiting(boolean isRecruiting) {
        this.isRecruiting = isRecruiting;
    }

    public boolean isHostedBy(Long userId) {
        return userId != null && host.getId().equals(userId);
    }

    /** 만날 시간이 지나 모집 기한이 끝났는지 확인한다. */
    public boolean isPastDeadline(LocalDateTime now) {
        return !meetingAt.isAfter(now);
    }

    /** 지금 모집 중인지. 주최자가 마감하지 않았고 기한도 남아 있어야 한다. */
    public boolean isOpen(LocalDateTime now) {
        return isRecruiting && !isPastDeadline(now);
    }

    public Long getId() {
        return id;
    }

    public User getHost() {
        return host;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getLocation() {
        return location;
    }

    public LocalDateTime getMeetingAt() {
        return meetingAt;
    }

    public int getMaxParticipants() {
        return maxParticipants;
    }

    public boolean isRecruiting() {
        return isRecruiting;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
