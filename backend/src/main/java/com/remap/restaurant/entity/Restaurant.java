package com.remap.restaurant.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.hibernate.annotations.CreationTimestamp;

/**
 * 맛집 엔티티. schema.sql 의 restaurant 테이블과 1:1로 대응한다.
 *
 * <p>현재 테이블에는 등록자(회원)를 가리키는 컬럼이 없다. 따라서 "누가 이 맛집을 등록했는지"는 DB 에 남지 않는다. 등록자를 기록해야 한다면
 * restaurant 테이블에 created_by 컬럼과 user 테이블로의 FK 를 추가해야 한다.
 */
@Entity
@Table(name = "restaurant")
public class Restaurant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /** 상호명 */
    @Column(name = "name", nullable = false, length = 100)
    private String name;

    /** 한식/중식/일식/양식 등 */
    @Column(name = "category", nullable = false, length = 50)
    private String category;

    @Column(name = "address", nullable = false, length = 255)
    private String address;

    /** 위도. DB 는 DECIMAL(10,7) 이므로 BigDecimal 로 받는다. */
    @Column(name = "latitude", nullable = false, precision = 10, scale = 7)
    private BigDecimal latitude;

    /** 경도 */
    @Column(name = "longitude", nullable = false, precision = 10, scale = 7)
    private BigDecimal longitude;

    /* --- 아래는 상세보기 화면을 위한 항목이다. 등록 시 비워 둘 수 있다. --- */

    /** 가게 소개 */
    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    /** 전화번호 */
    @Column(name = "phone", length = 20)
    private String phone;

    /** 영업시간 */
    @Column(name = "open_hours", length = 255)
    private String openHours;

    /** 가격대 */
    @Column(name = "price_range", length = 20)
    private String priceRange;

    /** 대표 이미지 경로/URL */
    @Column(name = "image_url", length = 500)
    private String imageUrl;

    /** 평점 평균. 리뷰가 바뀔 때마다 ReviewService 가 refreshRating 으로 갱신한다. */
    @Column(name = "avg_rating", nullable = false, precision = 2, scale = 1)
    private BigDecimal avgRating = BigDecimal.ZERO;

    /** 리뷰 개수. 위와 같다. */
    @Column(name = "review_count", nullable = false)
    private Integer reviewCount = 0;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected Restaurant() {}

    private Restaurant(
            String name,
            String category,
            String address,
            BigDecimal latitude,
            BigDecimal longitude,
            String description,
            String phone,
            String openHours,
            String priceRange,
            String imageUrl) {
        this.name = name;
        this.category = category;
        this.address = address;
        this.latitude = latitude;
        this.longitude = longitude;
        this.description = description;
        this.phone = phone;
        this.openHours = openHours;
        this.priceRange = priceRange;
        this.imageUrl = imageUrl;
    }

    public static Restaurant create(
            String name,
            String category,
            String address,
            BigDecimal latitude,
            BigDecimal longitude,
            String description,
            String phone,
            String openHours,
            String priceRange,
            String imageUrl) {
        return new Restaurant(
                name, category, address, latitude, longitude,
                description, phone, openHours, priceRange, imageUrl);
    }

    /**
     * 리뷰가 추가/수정/삭제된 뒤 평점 평균과 리뷰 수를 다시 반영한다.
     *
     * <p>리뷰가 하나도 남지 않으면 0 으로 되돌린다.
     */
    public void refreshRating(BigDecimal avgRating, int reviewCount) {
        this.avgRating = avgRating;
        this.reviewCount = reviewCount;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getCategory() {
        return category;
    }

    public String getAddress() {
        return address;
    }

    public BigDecimal getLatitude() {
        return latitude;
    }

    public BigDecimal getLongitude() {
        return longitude;
    }

    public String getDescription() {
        return description;
    }

    public String getPhone() {
        return phone;
    }

    public String getOpenHours() {
        return openHours;
    }

    public String getPriceRange() {
        return priceRange;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public BigDecimal getAvgRating() {
        return avgRating;
    }

    public Integer getReviewCount() {
        return reviewCount;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
