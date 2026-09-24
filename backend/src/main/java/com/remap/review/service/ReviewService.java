package com.remap.review.service;

import com.remap.global.dto.PageResponse;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.restaurant.entity.Restaurant;
import com.remap.restaurant.repository.RestaurantRepository;
import com.remap.review.dto.ReviewCreateRequest;
import com.remap.review.dto.ReviewResponse;
import com.remap.review.dto.ReviewUpdateRequest;
import com.remap.review.entity.Review;
import com.remap.review.repository.ReviewRepository;
import com.remap.user.entity.User;
import com.remap.user.repository.UserRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final RestaurantRepository restaurantRepository;
    private final UserRepository userRepository;

    public ReviewService(
            ReviewRepository reviewRepository,
            RestaurantRepository restaurantRepository,
            UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.restaurantRepository = restaurantRepository;
        this.userRepository = userRepository;
    }

    /* ------------------------------ 작성 ------------------------------ */

    /**
     * 리뷰를 작성한다.
     *
     * <p>작성 후 해당 맛집의 평점 평균과 리뷰 수를 다시 계산해 반영한다.
     */
    @Transactional
    public ReviewResponse create(Long userId, Long restaurantId, ReviewCreateRequest request) {

        User user =
                userRepository
                        .findById(userId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        Restaurant restaurant =
                restaurantRepository
                        .findById(restaurantId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.RESTAURANT_NOT_FOUND));

        Review review = Review.create(user, restaurant, request.rating(), request.content());
        Review saved = reviewRepository.save(review);

        refreshRestaurantRating(restaurant);

        return ReviewResponse.from(saved);
    }

    /* ------------------------------ 조회 ------------------------------ */

    /** 특정 맛집의 리뷰 목록. 로그인 없이 볼 수 있다. */
    public PageResponse<ReviewResponse> getByRestaurant(Long restaurantId, int page, int size) {

        if (!restaurantRepository.existsById(restaurantId)) {
            throw new BusinessException(ErrorCode.RESTAURANT_NOT_FOUND);
        }

        Page<Review> reviews =
                reviewRepository.findByRestaurantId(restaurantId, PageRequest.of(page, size));

        return PageResponse.from(reviews.map(ReviewResponse::from));
    }

    /** 내가 쓴 리뷰 목록. */
    public PageResponse<ReviewResponse> getMyReviews(Long userId, int page, int size) {

        Page<Review> reviews = reviewRepository.findByUserId(userId, PageRequest.of(page, size));

        return PageResponse.from(reviews.map(ReviewResponse::from));
    }

    /* ------------------------------ 수정 ------------------------------ */

    /**
     * 리뷰를 수정한다.
     *
     * <p>본인이 쓴 리뷰인지 이 계층에서 반드시 확인한다. 컨트롤러가 토큰에서 꺼낸 사용자 번호를 그대로 믿지 않고, 저장된 작성자와 대조한다.
     */
    @Transactional
    public ReviewResponse update(Long userId, Long reviewId, ReviewUpdateRequest request) {

        Review review = findReviewOrThrow(reviewId);
        validateWriter(review, userId);

        review.update(request.rating(), request.content());

        // 별점이 바뀌었을 수 있으므로 평균을 다시 계산한다.
        reviewRepository.flush();
        refreshRestaurantRating(review.getRestaurant());

        return ReviewResponse.from(review);
    }

    /* ------------------------------ 삭제 ------------------------------ */

    /** 리뷰를 삭제한다. 수정과 마찬가지로 작성자 본인만 가능하다. */
    @Transactional
    public void delete(Long userId, Long reviewId) {

        Review review = findReviewOrThrow(reviewId);
        validateWriter(review, userId);

        Restaurant restaurant = review.getRestaurant();

        reviewRepository.delete(review);

        // 삭제를 DB 에 먼저 반영해야 평균이 올바르게 계산된다.
        reviewRepository.flush();
        refreshRestaurantRating(restaurant);
    }

    /* ------------------------------ 내부 ------------------------------ */

    private Review findReviewOrThrow(Long reviewId) {
        return reviewRepository
                .findWithUserAndRestaurantById(reviewId)
                .orElseThrow(() -> new BusinessException(ErrorCode.REVIEW_NOT_FOUND));
    }

    /** 다른 사람의 리뷰를 건드리려 하면 403 으로 막는다. */
    private void validateWriter(Review review, Long userId) {
        if (!review.isWrittenBy(userId)) {
            throw new BusinessException(ErrorCode.REVIEW_FORBIDDEN);
        }
    }

    /**
     * 맛집의 평점 평균과 리뷰 수를 리뷰 테이블에서 다시 계산해 반영한다.
     *
     * <p>증감식으로 더하고 빼는 대신 매번 전체를 다시 계산한다. 계산이 어긋날 여지가 없고, 리뷰 수가 많지 않은 단계에서는 비용도 크지 않다.
     *
     * <p>restaurant 는 영속 상태이므로 값만 바꾸면 트랜잭션이 끝날 때 반영된다.
     */
    private void refreshRestaurantRating(Restaurant restaurant) {

        Long restaurantId = restaurant.getId();

        long count = reviewRepository.countByRestaurantId(restaurantId);
        Double average = reviewRepository.averageRatingByRestaurantId(restaurantId);

        BigDecimal rounded =
                average == null
                        ? BigDecimal.ZERO.setScale(1, RoundingMode.HALF_UP)
                        : BigDecimal.valueOf(average).setScale(1, RoundingMode.HALF_UP);

        restaurant.refreshRating(rounded, (int) count);
    }
}
