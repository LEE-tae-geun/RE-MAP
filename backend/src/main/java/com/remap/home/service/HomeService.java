package com.remap.home.service;

import com.remap.home.dto.HomeSummaryResponse;
import com.remap.restaurant.repository.RestaurantRepository;
import com.remap.review.repository.ReviewRepository;
import com.remap.user.repository.UserRepository;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 메인 화면 요약.
 *
 * <p>개수만 세므로 쿼리는 4번(맛집 수, 회원 수, 리뷰 수, 카테고리별 수)으로 고정이다. 회원 정보는 수만 내려주고 개인정보는 다루지
 * 않는다.
 */
@Service
@Transactional(readOnly = true)
public class HomeService {

    private final RestaurantRepository restaurantRepository;
    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;

    public HomeService(
            RestaurantRepository restaurantRepository,
            UserRepository userRepository,
            ReviewRepository reviewRepository) {
        this.restaurantRepository = restaurantRepository;
        this.userRepository = userRepository;
        this.reviewRepository = reviewRepository;
    }

    public HomeSummaryResponse getSummary() {

        Map<String, Long> categoryCounts = new LinkedHashMap<>();
        for (Object[] row : restaurantRepository.countByCategory()) {
            categoryCounts.put((String) row[0], (Long) row[1]);
        }

        return new HomeSummaryResponse(
                restaurantRepository.count(),
                userRepository.count(),
                reviewRepository.count(),
                categoryCounts);
    }
}
