package com.remap.restaurant.service;

import com.remap.global.dto.PageResponse;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.restaurant.dto.NearbyRestaurantResponse;
import com.remap.restaurant.dto.KakaoPlaceResponse;
import com.remap.restaurant.dto.RestaurantRegisterRequest;
import com.remap.restaurant.dto.RestaurantRegisterResponse;
import com.remap.restaurant.dto.RestaurantResponse;
import com.remap.restaurant.dto.RestaurantSearchCondition;
import com.remap.restaurant.entity.Restaurant;
import com.remap.restaurant.repository.RestaurantRepository;
import com.remap.restaurant.kakao.KakaoCategoryMapper;
import com.remap.restaurant.kakao.KakaoLocalClient;
import com.remap.restaurant.kakao.KakaoPlace;
import com.remap.restaurant.repository.RestaurantSpecifications;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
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
            Set.of("id", "name", "category", "createdAt", "avgRating", "reviewCount");

    /** 주변 검색 최대 반경(km). 후보를 메모리에서 거리 계산하므로 범위를 제한한다. */
    private static final double MAX_NEARBY_RADIUS_KM = 20.0;

    private static final double EARTH_RADIUS_KM = 6371.0;

    private final RestaurantRepository restaurantRepository;
    private final KakaoLocalClient kakaoLocalClient;

    public RestaurantService(
            RestaurantRepository restaurantRepository, KakaoLocalClient kakaoLocalClient) {
        this.restaurantRepository = restaurantRepository;
        this.kakaoLocalClient = kakaoLocalClient;
    }

    /**
     * 카카오맵에서 상호명으로 장소를 찾는다. 등록 화면에서 고를 후보를 보여주는 용도다.
     *
     * <p>음식점(FD6)과 카페(CE7)만 남기고, 이미 RE:MAP 에 등록된 곳은 그 맛집 번호를 함께 알려준다. 등록 여부는 한 번의 IN 쿼리로
     * 확인한다.
     */
    public List<KakaoPlaceResponse> searchKakaoPlaces(
            String query, BigDecimal latitude, BigDecimal longitude) {

        if (query == null || query.isBlank() || query.trim().length() > 50) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }

        List<KakaoPlace> places =
                kakaoLocalClient
                        .searchKeyword(
                                query.trim(),
                                longitude == null ? null : longitude.doubleValue(),
                                latitude == null ? null : latitude.doubleValue(),
                                null)
                        .stream()
                        .filter(KakaoPlace::isRestaurant)
                        .toList();

        Map<String, Long> registered = new HashMap<>();
        if (!places.isEmpty()) {
            restaurantRepository
                    .findAllByKakaoPlaceIdIn(places.stream().map(KakaoPlace::id).toList())
                    .forEach(r -> registered.put(r.getKakaoPlaceId(), r.getId()));
        }

        return places.stream()
                .map(
                        place -> {
                            Restaurant.KakaoPlaceInfo info = toInfo(place);
                            return new KakaoPlaceResponse(
                                    info.kakaoPlaceId(),
                                    info.name(),
                                    info.category(),
                                    info.kakaoCategory(),
                                    info.address(),
                                    info.latitude(),
                                    info.longitude(),
                                    info.phone(),
                                    info.placeUrl(),
                                    registered.get(place.id()));
                        })
                .toList();
    }

    /**
     * 맛집을 등록한다. 카카오맵에 실제로 있는 음식점/카페만 등록할 수 있다.
     *
     * <p>순서
     *
     * <ol>
     *   <li>같은 카카오 장소가 이미 등록되어 있으면 그 맛집을 돌려준다 (created = false)
     *   <li>카카오에 상호명 + 좌표로 다시 검색해 같은 장소 id 가 있는지 확인한다. 없으면 REST_006
     *   <li>음식점/카페가 아니면 REST_007
     *   <li>카카오 id 가 없는 샘플 중 상호명/주소가 같은 곳이 있으면 그 샘플에 카카오 id 를 연결하고 돌려준다
     *   <li>새로 저장한다. 상호명/주소/좌표/전화/카테고리는 카카오 응답 값이다
     * </ol>
     *
     * @param registrantUserId 등록한 회원. restaurant.created_by 에 남는다.
     */
    @Transactional
    public RestaurantRegisterResponse register(RestaurantRegisterRequest request, Long registrantUserId) {

        Optional<Restaurant> existing = restaurantRepository.findByKakaoPlaceId(request.kakaoPlaceId());
        if (existing.isPresent()) {
            return new RestaurantRegisterResponse(RestaurantResponse.from(existing.get()), false);
        }

        KakaoPlace place =
                kakaoLocalClient
                        .findPlace(
                                request.kakaoPlaceId(),
                                request.name().trim(),
                                request.latitude().doubleValue(),
                                request.longitude().doubleValue())
                        .orElseThrow(() -> new BusinessException(ErrorCode.PLACE_NOT_FOUND_ON_KAKAO));

        if (!place.isRestaurant()) {
            throw new BusinessException(ErrorCode.NOT_A_RESTAURANT);
        }

        Restaurant.KakaoPlaceInfo info = toInfo(place);

        Optional<Restaurant> sample =
                restaurantRepository.findFirstByNameAndAddressAndKakaoPlaceIdIsNull(
                        info.name(), info.address());
        if (sample.isPresent()) {
            sample.get().linkKakaoPlace(info);
            return new RestaurantRegisterResponse(RestaurantResponse.from(sample.get()), false);
        }

        Restaurant restaurant =
                Restaurant.registerFromKakao(
                        info,
                        blankToNull(request.description()),
                        blankToNull(request.openHours()),
                        blankToNull(request.priceRange()),
                        blankToNull(request.imageUrl()),
                        registrantUserId);

        try {
            restaurantRepository.saveAndFlush(restaurant);
        } catch (DataIntegrityViolationException e) {
            // 두 사람이 같은 가게를 거의 동시에 등록한 경우. 유니크 제약(uq_restaurant_kakao_place)이 막았다.
            throw new BusinessException(ErrorCode.DUPLICATE_RESTAURANT);
        }

        log.info("맛집 등록 완료: id={}, kakao={}, 등록자={}", restaurant.getId(), info.kakaoPlaceId(), registrantUserId);

        return new RestaurantRegisterResponse(RestaurantResponse.from(restaurant), true);
    }

    /** 카카오 응답을 저장할 형태로 바꾼다. 좌표는 DB 정밀도(소수 7자리)에 맞춘다. */
    private static Restaurant.KakaoPlaceInfo toInfo(KakaoPlace place) {
        return new Restaurant.KakaoPlaceInfo(
                place.id(),
                truncate(place.placeName(), 100),
                KakaoCategoryMapper.toRemapCategory(place.categoryGroupCode(), place.categoryName()),
                truncate(place.categoryName(), 100),
                truncate(place.bestAddress(), 255),
                new BigDecimal(place.y()).setScale(7, RoundingMode.HALF_UP),
                new BigDecimal(place.x()).setScale(7, RoundingMode.HALF_UP),
                truncate(place.phone(), 20),
                truncate(place.placeUrl(), 255));
    }

    private static String truncate(String value, int max) {
        return value == null || value.length() <= max ? value : value.substring(0, max);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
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

    /**
     * 기준 위치 주변 맛집을 가까운 순으로 조회한다.
     *
     * <p>1단계로 기존 검색과 같은 사각형 범위 조건(인덱스 사용)으로 후보를 좁히고, 2단계로 실제 직선거리(하버사인 공식)를 계산해 반경
     * 밖의 모서리 후보를 버린 뒤 가까운 순으로 정렬한다. 반경을 최대 20km 로 제한하므로 후보 수가 무한히 늘지 않는다.
     *
     * @param keyword 상호명 부분 일치. 없으면 null
     * @param category 카테고리 완전 일치. 없으면 null
     */
    public List<NearbyRestaurantResponse> searchNearby(
            BigDecimal latitude,
            BigDecimal longitude,
            Double radiusKm,
            String keyword,
            String category,
            int limit) {

        double radius = radiusKm == null ? RestaurantSearchCondition.DEFAULT_RADIUS_KM : radiusKm;

        if (latitude == null
                || longitude == null
                || Math.abs(latitude.doubleValue()) > 90
                || Math.abs(longitude.doubleValue()) > 180
                || radius <= 0
                || radius > MAX_NEARBY_RADIUS_KM) {
            throw new BusinessException(ErrorCode.INVALID_LOCATION_RANGE);
        }

        RestaurantSearchCondition condition =
                new RestaurantSearchCondition(
                        keyword, null, category, latitude, longitude, radius);

        double centerLat = latitude.doubleValue();
        double centerLng = longitude.doubleValue();

        return restaurantRepository.findAll(RestaurantSpecifications.search(condition)).stream()
                .map(
                        r ->
                                new NearbyRestaurantResponse(
                                        RestaurantResponse.from(r),
                                        roundKm(
                                                distanceKm(
                                                        centerLat,
                                                        centerLng,
                                                        r.getLatitude().doubleValue(),
                                                        r.getLongitude().doubleValue()))))
                .filter(n -> n.distanceKm() <= radius)
                .sorted(Comparator.comparingDouble(NearbyRestaurantResponse::distanceKm))
                .limit(limit)
                .toList();
    }

    /** 두 좌표 사이의 직선거리(km). 하버사인 공식. */
    private static double distanceKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a =
                Math.sin(dLat / 2) * Math.sin(dLat / 2)
                        + Math.cos(Math.toRadians(lat1))
                                * Math.cos(Math.toRadians(lat2))
                                * Math.sin(dLng / 2)
                                * Math.sin(dLng / 2);
        return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    private static double roundKm(double km) {
        return Math.round(km * 100) / 100.0;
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
