package com.remap.notification.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import org.hibernate.annotations.CreationTimestamp;

/**
 * 알림. schema.sql 의 notification 테이블과 대응한다.
 *
 * <p>문구는 알림이 생길 때의 내용을 그대로 저장한다. 목록을 보여줄 때 다른 테이블을 다시 조회하지 않아도 되고, 원본 글이 지워져도
 * 알림은 남는다. 회원은 번호만 들고 있다. (알림 목록에 회원 정보를 붙일 일이 없어 관계 매핑을 두지 않았다)
 */
@Entity
@Table(name = "notification")
public class Notification {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /** 받는 회원 */
    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false, length = 20)
    private NotificationType type;

    /** 알림을 일으킨 회원. 탈퇴하면 null */
    @Column(name = "actor_id")
    private Long actorId;

    @Column(name = "message", nullable = false, length = 255)
    private String message;

    @Column(name = "sub", length = 255)
    private String sub;

    /** 누르면 이동할 화면 주소 (예: /blog/3) */
    @Column(name = "link", length = 255)
    private String link;

    @Column(name = "is_read", nullable = false)
    private boolean read;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected Notification() {}

    public static Notification create(
            Long userId, NotificationType type, Long actorId, String message, String sub, String link) {
        Notification n = new Notification();
        n.userId = userId;
        n.type = type;
        n.actorId = actorId;
        n.message = cut(message);
        n.sub = cut(sub);
        n.link = cut(link);
        return n;
    }

    public void markRead() {
        this.read = true;
    }

    public boolean belongsTo(Long userId) {
        return this.userId.equals(userId);
    }

    /** 컬럼 길이(255)를 넘는 문구는 잘라서 저장한다. */
    private static String cut(String value) {
        return value == null || value.length() <= 255 ? value : value.substring(0, 254) + "…";
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public NotificationType getType() {
        return type;
    }

    public Long getActorId() {
        return actorId;
    }

    public String getMessage() {
        return message;
    }

    public String getSub() {
        return sub;
    }

    public String getLink() {
        return link;
    }

    public boolean isRead() {
        return read;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
