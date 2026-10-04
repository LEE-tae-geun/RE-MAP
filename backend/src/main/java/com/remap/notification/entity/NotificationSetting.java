package com.remap.notification.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import org.hibernate.annotations.UpdateTimestamp;

/**
 * 회원별 알림 설정. schema.sql 의 notification_setting 테이블과 대응한다.
 *
 * <p>설정을 한 번도 바꾸지 않은 회원은 줄이 없으며, 그때는 모든 알림을 받는 것으로 본다.
 */
@Entity
@Table(name = "notification_setting")
public class NotificationSetting {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "comment_enabled", nullable = false)
    private boolean commentEnabled = true;

    @Column(name = "meet_enabled", nullable = false)
    private boolean meetEnabled = true;

    @Column(name = "follow_enabled", nullable = false)
    private boolean followEnabled = true;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected NotificationSetting() {}

    /** 모든 알림을 받는 기본 설정 */
    public static NotificationSetting defaults(Long userId) {
        NotificationSetting s = new NotificationSetting();
        s.userId = userId;
        return s;
    }

    public void update(boolean commentEnabled, boolean meetEnabled, boolean followEnabled) {
        this.commentEnabled = commentEnabled;
        this.meetEnabled = meetEnabled;
        this.followEnabled = followEnabled;
    }

    /** 이 종류의 알림을 받는지 */
    public boolean isEnabled(NotificationType type) {
        return switch (type) {
            case COMMENT -> commentEnabled;
            case MEET_JOIN -> meetEnabled;
            case FOLLOW -> followEnabled;
        };
    }

    public Long getUserId() {
        return userId;
    }

    public boolean isCommentEnabled() {
        return commentEnabled;
    }

    public boolean isMeetEnabled() {
        return meetEnabled;
    }

    public boolean isFollowEnabled() {
        return followEnabled;
    }
}
