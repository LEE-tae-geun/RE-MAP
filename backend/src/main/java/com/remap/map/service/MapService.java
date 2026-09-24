package com.remap.map.service;

import com.remap.global.dto.PageResponse;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.map.dto.MapCreateRequest;
import com.remap.map.dto.MapDetailResponse;
import com.remap.map.dto.MapResponse;
import com.remap.map.dto.MapUpdateRequest;
import com.remap.map.entity.MapRestaurant;
import com.remap.map.entity.MapRestaurantId;
import com.remap.map.entity.RestaurantMap;
import com.remap.map.repository.MapRestaurantRepository;
import com.remap.map.repository.RestaurantMapRepository;
import com.remap.map.repository.SavedRestaurantRepository;
import com.remap.restaurant.dto.RestaurantResponse;
import com.remap.restaurant.entity.Restaurant;
import com.remap.restaurant.repository.RestaurantRepository;
import com.remap.user.entity.User;
import com.remap.user.repository.UserRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 나만의 맛집 지도 서비스.
 *
 * <p>권한 규칙
 *
 * <ul>
 *   <li>생성: 로그인한 사용자
 *   <li>수정/삭제/맛집 추가/맛집 삭제/공개 여부 변경: 지도 소유자만
 *   <li>조회: 공개 지도는 누구나, 비공개 지도는 소유자만
 * </ul>
 *
 * <p>권한 확인은 모두 이 계층에서 한다. 컨트롤러가 넘겨준 사용자 번호를 그대로 믿지 않고 저장된 소유자와 대조한다.
 */
@Service
@Transactional(readOnly = true)
public class MapService {

    /** 지도 이름을 따로 정하지 않고 저장 버튼만 쓴 사용자에게 만들어 주는 기본 지도 이름. */
    private static final String DEFAULT_MAP_TITLE = "내 맛집";

    private final RestaurantMapRepository restaurantMapRepository;
    private final MapRestaurantRepository mapRestaurantRepository;
    private final SavedRestaurantRepository savedRestaurantRepository;
    private final RestaurantRepository restaurantRepository;
    private final UserRepository userRepository;

    public MapService(
            RestaurantMapRepository restaurantMapRepository,
            MapRestaurantRepository mapRestaurantRepository,
            SavedRestaurantRepository savedRestaurantRepository,
            RestaurantRepository restaurantRepository,
            UserRepository userRepository) {
        this.restaurantMapRepository = restaurantMapRepository;
        this.mapRestaurantRepository = mapRestaurantRepository;
        this.savedRestaurantRepository = savedRestaurantRepository;
        this.restaurantRepository = restaurantRepository;
        this.userRepository = userRepository;
    }

    /* ========================== 1. 지도 생성 ========================== */

    @Transactional
    public MapResponse createMap(Long userId, MapCreateRequest request) {

        User owner =
                userRepository
                        .findById(userId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        RestaurantMap map =
                RestaurantMap.create(owner, request.title(), request.isPublicOrDefault());

        return MapResponse.of(restaurantMapRepository.save(map), 0);
    }

    /* ========================= 2. 내 지도 조회 ========================= */

    public List<MapResponse> getMyMaps(Long userId) {
        List<RestaurantMap> maps = restaurantMapRepository.findByOwnerId(userId);
        Map<Long, Long> counts = countRestaurantsOf(maps);

        return maps.stream()
                .map(map -> MapResponse.of(map, counts.getOrDefault(map.getId(), 0L)))
                .toList();
    }

    /* ====================== 공개 지도 목록 조회 ====================== */

    /**
     * 다른 사람이 공개해 둔 지도를 둘러본다. 로그인 없이 볼 수 있다.
     *
     * <p>쿼리에서 is_public = true 인 지도만 가져오므로 비공개 지도가 목록에 섞일 수 없다. 화면에서 감추는 방식이 아니라 조회
     * 자체가 공개 지도로 한정된다.
     */
    public PageResponse<MapResponse> getPublicMaps(int page, int size) {

        Page<RestaurantMap> maps =
                restaurantMapRepository.findPublicMaps(PageRequest.of(page, size));

        Map<Long, Long> counts = countRestaurantsOf(maps.getContent());

        return PageResponse.from(
                maps.map(map -> MapResponse.of(map, counts.getOrDefault(map.getId(), 0L))));
    }

    /* ======================== 3. 지도 상세 조회 ======================== */

    /**
     * 지도 상세를 조회한다.
     *
     * @param viewerUserId 보는 사람. 로그인하지 않았으면 null 이다.
     */
    public MapDetailResponse getMapDetail(Long mapId, Long viewerUserId) {

        RestaurantMap map = findMapOrThrow(mapId);

        if (!map.isVisibleTo(viewerUserId)) {
            throw new BusinessException(ErrorCode.MAP_PRIVATE);
        }

        List<RestaurantResponse> restaurants =
                savedRestaurantRepository.findAllByMapId(mapId).stream()
                        .map(RestaurantResponse::from)
                        .toList();

        return MapDetailResponse.of(MapResponse.of(map, restaurants.size()), restaurants);
    }

    /* ========================== 4. 지도 수정 ========================== */

    @Transactional
    public MapResponse updateMap(Long userId, Long mapId, MapUpdateRequest request) {

        RestaurantMap map = findMapOrThrow(mapId);
        validateOwner(map, userId);

        map.update(request.title(), Boolean.TRUE.equals(request.isPublic()));

        return MapResponse.of(map, mapRestaurantRepository.countByMapId(mapId));
    }

    /* ========================== 5. 지도 삭제 ========================== */

    @Transactional
    public void deleteMap(Long userId, Long mapId) {

        RestaurantMap map = findMapOrThrow(mapId);
        validateOwner(map, userId);

        // FK 에 ON DELETE CASCADE 가 걸려 있지만, 순서를 분명히 하려고 담긴 맛집을 먼저 지운다.
        mapRestaurantRepository.deleteByMapId(mapId);
        restaurantMapRepository.delete(map);
    }

    /* ====================== 6. 지도에 맛집 추가 ====================== */

    @Transactional
    public void addRestaurant(Long userId, Long mapId, Long restaurantId) {

        RestaurantMap map = findMapOrThrow(mapId);
        validateOwner(map, userId);

        if (!restaurantRepository.existsById(restaurantId)) {
            throw new BusinessException(ErrorCode.RESTAURANT_NOT_FOUND);
        }

        MapRestaurantId key = new MapRestaurantId(restaurantId, mapId, userId);

        // 같은 지도에 같은 맛집을 두 번 담을 수 없다. 복합 기본키가 DB 차원의 최종 방어선이다.
        if (mapRestaurantRepository.existsById(key)) {
            throw new BusinessException(ErrorCode.ALREADY_SAVED_RESTAURANT);
        }

        mapRestaurantRepository.save(MapRestaurant.create(restaurantId, mapId, userId));
    }

    /* ==================== 7. 지도에서 맛집 삭제 ==================== */

    @Transactional
    public void removeRestaurant(Long userId, Long mapId, Long restaurantId) {

        RestaurantMap map = findMapOrThrow(mapId);
        validateOwner(map, userId);

        MapRestaurantId key = new MapRestaurantId(restaurantId, mapId, userId);

        if (!mapRestaurantRepository.existsById(key)) {
            throw new BusinessException(ErrorCode.NOT_SAVED_RESTAURANT);
        }

        mapRestaurantRepository.deleteById(key);
    }

    /* ==================== 8. 공개/비공개 변경 ==================== */

    @Transactional
    public MapResponse changeVisibility(Long userId, Long mapId, boolean isPublic) {

        RestaurantMap map = findMapOrThrow(mapId);
        validateOwner(map, userId);

        map.changeVisibility(isPublic);

        return MapResponse.of(map, mapRestaurantRepository.countByMapId(mapId));
    }

    /* ============== 저장 버튼(북마크)용. 지도를 고르지 않고 쓴다 ============== */

    /** 내가 가진 모든 지도에 담긴 맛집 목록. */
    public PageResponse<RestaurantResponse> getMySavedRestaurants(Long userId, int page, int size) {

        Page<Restaurant> restaurants =
                savedRestaurantRepository.findSavedByUserId(userId, PageRequest.of(page, size));

        return PageResponse.from(restaurants.map(RestaurantResponse::from));
    }

    /** 내가 어느 지도에든 담아 둔 맛집 id 목록. 저장 버튼을 켜고 끄는 데 쓴다. */
    public List<Long> getMySavedRestaurantIds(Long userId) {
        return mapRestaurantRepository.findRestaurantIdsByUserId(userId);
    }

    /**
     * 맛집을 기본 지도에 담는다.
     *
     * <p>지도를 따로 고르지 않는 저장 버튼용이다. 지도가 하나도 없으면 '내 맛집' 지도를 만들어 준다.
     */
    @Transactional
    public void saveRestaurant(Long userId, Long restaurantId) {

        RestaurantMap map =
                restaurantMapRepository
                        .findFirstByOwnerId(userId)
                        .orElseGet(() -> createDefaultMap(userId));

        addRestaurant(userId, map.getId(), restaurantId);
    }

    /**
     * 저장을 취소한다.
     *
     * <p>저장 버튼은 "어딘가에 담겨 있는가"를 기준으로 표시되므로, 취소할 때도 내 모든 지도에서 뺀다.
     */
    @Transactional
    public void unsaveRestaurant(Long userId, Long restaurantId) {

        List<RestaurantMap> myMaps = restaurantMapRepository.findByOwnerId(userId);

        boolean removed = false;
        for (RestaurantMap map : myMaps) {
            MapRestaurantId key = new MapRestaurantId(restaurantId, map.getId(), userId);
            if (mapRestaurantRepository.existsById(key)) {
                mapRestaurantRepository.deleteById(key);
                removed = true;
            }
        }

        if (!removed) {
            throw new BusinessException(ErrorCode.NOT_SAVED_RESTAURANT);
        }
    }

    /* ============================== 내부 ============================== */

    /** 지도 여러 개의 맛집 수를 한 번의 쿼리로 세어 map 으로 돌려준다. */
    private Map<Long, Long> countRestaurantsOf(List<RestaurantMap> maps) {

        if (maps.isEmpty()) {
            return Map.of();
        }

        List<Long> mapIds = maps.stream().map(RestaurantMap::getId).toList();

        Map<Long, Long> counts = new HashMap<>();
        for (Object[] row : mapRestaurantRepository.countByMapIds(mapIds)) {
            counts.put((Long) row[0], (Long) row[1]);
        }
        return counts;
    }

    private RestaurantMap findMapOrThrow(Long mapId) {
        return restaurantMapRepository
                .findWithOwnerById(mapId)
                .orElseThrow(() -> new BusinessException(ErrorCode.MAP_NOT_FOUND));
    }

    /** 남의 지도를 건드리려 하면 403 으로 막는다. */
    private void validateOwner(RestaurantMap map, Long userId) {
        if (!map.isOwnedBy(userId)) {
            throw new BusinessException(ErrorCode.MAP_FORBIDDEN);
        }
    }

    private RestaurantMap createDefaultMap(Long userId) {
        User owner =
                userRepository
                        .findById(userId)
                        .orElseThrow(() -> new BusinessException(ErrorCode.USER_NOT_FOUND));

        return restaurantMapRepository.save(RestaurantMap.create(owner, DEFAULT_MAP_TITLE, false));
    }
}
