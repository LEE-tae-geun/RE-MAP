package com.remap.restaurant.service;

import com.remap.global.dto.PageResponse;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.restaurant.dto.RestaurantCreateRequest;
import com.remap.restaurant.dto.RestaurantResponse;
import com.remap.restaurant.dto.RestaurantSearchCondition;
import com.remap.restaurant.entity.Restaurant;
import com.remap.restaurant.repository.RestaurantRepository;
import com.remap.restaurant.repository.RestaurantSpecifications;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class RestaurantService {

    private static final Logger log = LoggerFactory.getLogger(RestaurantService.class);

    /**
     * 정렬 허용 항목.
     *
     * <p>사용자가 아무 컬럼이나 정렬 기준으로 넘기면 존재하지 않는 속성일 때 예외가 나고, 인덱스가 없는 컬럼으로 대량 정렬이 일어날 수도
     * 있어 허용 목록을 둔다.
     */
    private static final Set<String> SORTABLE_PROPERTIES =
            Set.of("id", "name", "category", "createdAt");

    private final RestaurantRepository restaurantRepository;

    public RestaurantService(RestaurantRepository restaurantRepository) {
        this.restaurantRepository = restaurantRepository;
    }

    /**
     * 맛집을 등록한다.
     *
     * <p>순서: 중복 검사 -> 저장
     *
     * @param registrantUserId 등록을 요청한 회원의 고유번호. restaurant 테이블에 등록자 컬럼이 없어 저장하지는 못하고, 추적을 위해
     *     로그로만 남긴다.
     */
    @Transactional
    public RestaurantResponse register(RestaurantCreateRequest request, Long registrantUserId) {

        // 상호명과 주소가 모두 같으면 이미 등록된 가게로 본다.
        if (restaurantRepository.existsByNameAndAddress(request.name(), request.address())) {
            throw new BusinessException(ErrorCode.DUPLICATE_RESTAURANT);
        }

        Restaurant restaurant =
                Restaurant.create(
                        request.name(),
                        request.category(),
                        request.address(),
                        request.latitude(),
                        request.longitude(),
                        request.description(),
                        request.phone(),
                        request.openHours(),
                        request.priceRange(),
                        request.imageUrl());

        Restaurant saved = restaurantRepository.save(restaurant);

        log.info("맛집 등록 완료: id={}, name={}, 등록자={}", saved.getId(), saved.getName(), registrantUserId);

        return RestaurantResponse.from(saved);
    }

    /**
     * 맛집을 검색한다.
     *
     * <p>이름, 지역, 카테고리, 위치 조건 중 들어온 것만 AND 로 묶여 적용되므로, 조건을 하나도 주지 않으면 전체 조회가 되고 여러 개를
     * 주면 복합 검색이 된다.
     *
     * <p>대량 데이터를 고려해 항상 페이지 단위로 조회한다.
     */
    public PageResponse<RestaurantResponse> search(
            RestaurantSearchCondition condition, Pageable pageable) {

        if (condition.hasIncompleteLocation()) {
            throw new BusinessException(ErrorCode.INCOMPLETE_LOCATION);
        }

        validateSort(pageable);

        Page<Restaurant> restaurants =
                restaurantRepository.findAll(RestaurantSpecifications.search(condition), pageable);

        // Entity 를 그대로 내보내지 않고 DTO 로 변환한다.
        return PageResponse.from(restaurants.map(RestaurantResponse::from));
    }

    /** 맛집 상세를 조회한다. */
    public RestaurantResponse getDetail(Long restaurantId) {
        Restaurant restaurant =
                restaurantRepository
                        .findById(restaurantId)
                        .orElseThrow(
                                () -> new BusinessException(ErrorCode.RESTAURANT_NOT_FOUND));

        return RestaurantResponse.from(restaurant);
    }

    private void validateSort(Pageable pageable) {
        for (Sort.Order order : pageable.getSort()) {
            if (!SORTABLE_PROPERTIES.contains(order.getProperty())) {
                throw new BusinessException(ErrorCode.INVALID_SORT_PROPERTY);
            }
        }
    }
}
