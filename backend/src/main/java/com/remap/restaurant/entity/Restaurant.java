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
 * <p>사용자 등록은 카카오맵에서 실제로 확인된 장소만 받는다. 상호명, 주소, 좌표, 전화번호, 카테고리는 사용자가 보낸 값이 아니라 카카오가
 * 돌려준 값으로 채운다. 소개, 영업시간, 가격대, 이미지처럼 카카오가 주지 않는 항목만 사용자가 적는다.
 */
@Entity
@Table(name = "restaurant")
public class Restaurant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long id;

    /** 카카오맵 장소 id. 같은 가게의 중복 등록을 막는 기준이다. 샘플 데이터는 null 이다. */
    @Column(name = "kakao_place_id", length = 20, unique = true)
    private String kakaoPlaceId;

    /** 상호명 */
    @Column(name = "name", nullable = false, length = 100)
    private String name;

    /** 한식/중식/일식/양식 등 */
    @Column(name = "category", nullable = false, length = 50)
    private String category;

    /** 카카오 원본 분류. 우리 분류(category)로 바꾸기 전 값을 남겨 둔다. */
    @Column(name = "kakao_category", length = 100)
    private String kakaoCategory;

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

    /** 카카오맵 장소 페이지 링크 */
    @Column(name = "kakao_place_url", length = 255)
    private String kakaoPlaceUrl;

    /** 평점 평균. 리뷰가 바뀔 때마다 ReviewService 가 refreshRating 으로 갱신한다. */
    @Column(name = "avg_rating", nullable = false, precision = 2, scale = 1)
    private BigDecimal avgRating = BigDecimal.ZERO;

    /** 리뷰 개수. 위와 같다. */
    @Column(name = "review_count", nullable = false)
    private Integer reviewCount = 0;

    /** 출처. SAMPLE(SQL 스크립트), USER(사용자 등록), KAKAO_SEED(미리 채운 데이터) */
    @Column(name = "source", nullable = false, length = 20)
    private String source = SOURCE_SAMPLE;

    /** 등록한 회원 번호. 샘플은 null, 회원이 탈퇴하면 DB 가 null 로 바꾼다. */
    @Column(name = "created_by")
    private Long createdBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public static final String SOURCE_SAMPLE = "SAMPLE";
    public static final String SOURCE_USER = "USER";

    /** JPA 기본 생성자. 직접 호출하지 않는다. */
    protected Restaurant() {}

    /**
     * 카카오맵에서 확인된 장소로 맛집을 만든다.
     *
     * <p>사용자가 직접 위경도나 주소를 입력해 만드는 방법은 두지 않는다. 존재하지 않는 가게가 등록되는 것을 막기 위해서다.
     *
     * @param place 서버가 카카오 API 로 다시 조회한 장소 정보
     */
    public static Restaurant registerFromKakao(
            KakaoPlaceInfo place,
            String description,
            String openHours,
            String priceRange,
            String imageUrl,
            Long createdBy) {

        Restaurant r = new Restaurant();
        r.kakaoPlaceId = place.kakaoPlaceId();
        r.name = place.name();
        r.category = place.category();
        r.kakaoCategory = place.kakaoCategory();
        r.address = place.address();
        r.latitude = place.latitude();
        r.longitude = place.longitude();
        r.phone = place.phone();
        r.kakaoPlaceUrl = place.placeUrl();
        r.description = description;
        r.openHours = openHours;
        r.priceRange = priceRange;
        r.imageUrl = imageUrl;
        r.source = SOURCE_USER;
        r.createdBy = createdBy;
        return r;
    }

    /**
     * 카카오 장소 id 가 없던 샘플 맛집이 카카오의 같은 가게로 확인되면 연결한다.
     *
     * <p>이후 같은 가게를 다시 등록하려 하면 카카오 장소 id 로 바로 찾을 수 있다.
     */
    public void linkKakaoPlace(KakaoPlaceInfo place) {
        this.kakaoPlaceId = place.kakaoPlaceId();
        this.kakaoCategory = place.kakaoCategory();
        this.kakaoPlaceUrl = place.placeUrl();
        if (this.phone == null) {
            this.phone = place.phone();
        }
    }

    /** 카카오에서 확인한 장소 정보. 서버가 카카오 API 응답으로만 만든다. */
    public record KakaoPlaceInfo(
            String kakaoPlaceId,
            String name,
            String category,
            String kakaoCategory,
            String address,
            BigDecimal latitude,
            BigDecimal longitude,
            String phone,
            String placeUrl) {}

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

    public String getKakaoPlaceId() {
        return kakaoPlaceId;
    }

    public String getKakaoCategory() {
        return kakaoCategory;
    }

    public String getKakaoPlaceUrl() {
        return kakaoPlaceUrl;
    }

    public String getSource() {
        return source;
    }

    public Long getCreatedBy() {
        return createdBy;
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
