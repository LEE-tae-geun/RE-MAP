package com.remap.map.entity;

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
 * 나만의 맛집 지도. schema.sql 의 map 테이블과 대응한다.
 *
 * <p>클래스 이름을 Map 으로 하면 java.util.Map 과 겹쳐 혼동되므로 RestaurantMap 으로 둔다.
 *
 * <p>DB 기본키는 (id, user_id) 복합키지만 id 가 AUTO_INCREMENT 라 그 자체로 행을 유일하게 식별한다. 그래서 JPA 에서는 id
 * 하나만 식별자로 매핑한다.
 */
@Entity
@Table(name = "map")
public class RestaurantMap {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /** 지도 소유자 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User owner;

    /** 지도 이름. DB 는 NULL 을 허용하지만 API 에서는 필수로 받는다. */
    @Column(name = "title", length = 100)
    private String title;

    /** 공개 여부. 공개면 다른 사용자도 조회할 수 있다. */
    @Column(name = "is_public", nullable = false)
    private boolean isPublic;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected RestaurantMap() {}

    private RestaurantMap(User owner, String title, boolean isPublic) {
        this.owner = owner;
        this.title = title;
        this.isPublic = isPublic;
    }

    public static RestaurantMap create(User owner, String title, boolean isPublic) {
        return new RestaurantMap(owner, title, isPublic);
    }

    /** 이름과 공개 여부를 수정한다. 소유자 확인은 서비스 계층에서 끝낸 뒤 호출해야 한다. */
    public void update(String title, boolean isPublic) {
        this.title = title;
        this.isPublic = isPublic;
    }

    /** 공개 여부만 바꾼다. */
    public void changeVisibility(boolean isPublic) {
        this.isPublic = isPublic;
    }

    /** 이 지도의 주인이 맞는지 확인한다. */
    public boolean isOwnedBy(Long userId) {
        return owner.getId().equals(userId);
    }

    /** 이 사용자가 지도를 볼 수 있는지 확인한다. 공개 지도는 누구나, 비공개는 주인만 볼 수 있다. */
    public boolean isVisibleTo(Long userId) {
        return isPublic || (userId != null && isOwnedBy(userId));
    }

    public Long getId() {
        return id;
    }

    public User getOwner() {
        return owner;
    }

    public String getTitle() {
        return title;
    }

    public boolean isPublic() {
        return isPublic;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
