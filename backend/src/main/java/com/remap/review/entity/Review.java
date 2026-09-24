package com.remap.review.entity;

import com.remap.restaurant.entity.Restaurant;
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
 * 리뷰 엔티티. schema.sql 의 review 테이블과 대응한다.
 *
 * <p>DB 의 기본키는 (id, user_id, restaurant_id) 복합키지만, id 가 AUTO_INCREMENT 라 그 자체로 행을 유일하게
 * 식별한다. 그래서 JPA 에서는 id 하나만 식별자로 매핑한다. (map, map_restaurant 은 이런 단독 식별자가 없어 엔티티로 매핑하지
 * 못하고 네이티브 쿼리를 쓰고 있다)
 *
 * <p>작성자와 맛집은 지연 로딩이다. 목록 조회에서 N+1 이 생기지 않도록 Repository 에서 fetch join 을 사용한다.
 */
@Entity
@Table(name = "review")
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /** 작성자 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    /** 리뷰 대상 맛집 */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "restaurant_id", nullable = false)
    private Restaurant restaurant;

    /** 별점 1~5. DB 에도 CHECK 제약이 걸려 있다. */
    @Column(name = "rating", nullable = false)
    private Integer rating;

    @Column(name = "content", columnDefinition = "TEXT")
    private String content;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected Review() {}

    private Review(User user, Restaurant restaurant, Integer rating, String content) {
        this.user = user;
        this.restaurant = restaurant;
        this.rating = rating;
        this.content = content;
    }

    public static Review create(User user, Restaurant restaurant, Integer rating, String content) {
        return new Review(user, restaurant, rating, content);
    }

    /** 별점과 내용을 수정한다. 작성자 확인은 서비스 계층에서 끝낸 뒤 호출해야 한다. */
    public void update(Integer rating, String content) {
        this.rating = rating;
        this.content = content;
    }

    /** 이 리뷰를 쓴 사람이 맞는지 확인한다. */
    public boolean isWrittenBy(Long userId) {
        return user.getId().equals(userId);
    }

    public Long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public Restaurant getRestaurant() {
        return restaurant;
    }

    public Integer getRating() {
        return rating;
    }

    public String getContent() {
        return content;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
