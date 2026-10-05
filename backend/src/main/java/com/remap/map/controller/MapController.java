package com.remap.map.controller;

import com.remap.global.dto.PageResponse;
import com.remap.global.exception.ErrorResponse;
import com.remap.map.dto.MapCreateRequest;
import com.remap.map.dto.MapDetailResponse;
import com.remap.map.dto.MapResponse;
import com.remap.map.dto.MapRestaurantsAddRequest;
import com.remap.map.dto.MapRestaurantsAddResponse;
import com.remap.map.dto.MapUpdateRequest;
import com.remap.map.dto.MapVisibilityRequest;
import com.remap.map.service.MapService;
import com.remap.restaurant.dto.RestaurantResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/maps")
@Tag(name = "Map", description = "나만의 맛집 지도 API")
public class MapController {

    private static final int MAX_PAGE_SIZE = 100;

    private final MapService mapService;

    public MapController(MapService mapService) {
        this.mapService = mapService;
    }

    /* ========================== 지도 자체 ========================== */

    @PostMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(
            summary = "지도 생성",
            description = "새 맛집 지도를 만든다. restaurant_ids 를 주면 만들면서 그 맛집들을 함께 담는다. 로그인이 필요하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "생성 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "입력값 오류",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MapResponse> createMap(
            @AuthenticationPrincipal Long userId, @Valid @RequestBody MapCreateRequest request) {

        MapResponse response = mapService.createMap(userId, request);

        return ResponseEntity.created(URI.create("/api/maps/" + response.id())).body(response);
    }

    @GetMapping("/me")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "내 지도 목록", description = "로그인한 회원이 만든 지도를 최신순으로 조회한다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<List<MapResponse>> getMyMaps(@AuthenticationPrincipal Long userId) {
        return ResponseEntity.ok(mapService.getMyMaps(userId));
    }

    /**
     * 공개 지도 목록. 로그인 없이 볼 수 있다.
     *
     * <p>비공개 지도는 조회 쿼리 단계에서 제외되므로 목록에 섞이지 않는다.
     */
    @GetMapping("/public")
    @Operation(
            summary = "공개 지도 목록",
            description = "다른 사용자가 공개해 둔 지도를 최신순으로 조회한다. 로그인 없이 호출할 수 있다.")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "조회 성공")})
    public ResponseEntity<PageResponse<MapResponse>> getPublicMaps(
            @Parameter(description = "지도 주인 회원 번호. 주면 그 회원의 공개 지도만 (프로필 화면용)", example = "2")
                    @RequestParam(required = false)
                    Long ownerId,
            @Parameter(description = "페이지 번호 (0부터)", example = "0")
                    @RequestParam(defaultValue = "0")
                    int page,
            @Parameter(description = "페이지당 개수 (최대 100)", example = "20")
                    @RequestParam(defaultValue = "20")
                    int size) {

        return ResponseEntity.ok(mapService.getPublicMaps(ownerId, safePage(page), safeSize(size)));
    }

    /** 내가 팔로우하는 사람들의 공개 지도. */
    @GetMapping("/following")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(
            summary = "팔로잉 공개 지도",
            description = "로그인한 회원이 팔로우하는 사람들의 공개 지도를 최신순으로 조회한다.")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "조회 성공")})
    public ResponseEntity<PageResponse<MapResponse>> getFollowingPublicMaps(
            @AuthenticationPrincipal Long userId,
            @Parameter(description = "페이지 번호 (0부터)", example = "0")
                    @RequestParam(defaultValue = "0")
                    int page,
            @Parameter(description = "페이지당 개수 (최대 100)", example = "20")
                    @RequestParam(defaultValue = "20")
                    int size) {

        return ResponseEntity.ok(
                mapService.getFollowingPublicMaps(userId, safePage(page), safeSize(size)));
    }

    /**
     * 지도 상세. 공개 지도는 로그인 없이 볼 수 있고, 비공개 지도는 소유자만 볼 수 있다.
     *
     * <p>로그인하지 않은 요청에서는 userId 가 null 로 들어온다.
     */
    @GetMapping("/{mapId}")
    @Operation(
            summary = "지도 상세 조회",
            description = "지도 정보와 담긴 맛집 목록을 조회한다. 공개 지도는 누구나, 비공개 지도는 소유자만 볼 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "403",
                description = "비공개 지도",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 지도",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MapDetailResponse> getMapDetail(
            @Parameter(description = "지도 고유번호", example = "1") @PathVariable Long mapId,
            @AuthenticationPrincipal Long userId) {

        return ResponseEntity.ok(mapService.getMapDetail(mapId, userId));
    }

    @PutMapping("/{mapId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "지도 수정", description = "지도 이름과 공개 여부를 바꾼다. 소유자만 가능하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "수정 성공"),
        @ApiResponse(
                responseCode = "403",
                description = "다른 사람의 지도",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 지도",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MapResponse> updateMap(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long mapId,
            @Valid @RequestBody MapUpdateRequest request) {

        return ResponseEntity.ok(mapService.updateMap(userId, mapId, request));
    }

    @DeleteMapping("/{mapId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "지도 삭제", description = "지도와 그 안에 담긴 맛집 목록을 함께 지운다. 소유자만 가능하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "삭제 성공"),
        @ApiResponse(
                responseCode = "403",
                description = "다른 사람의 지도",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 지도",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> deleteMap(
            @AuthenticationPrincipal Long userId, @PathVariable Long mapId) {

        mapService.deleteMap(userId, mapId);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{mapId}/visibility")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "공개/비공개 변경", description = "지도의 공개 여부만 바꾼다. 소유자만 가능하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "변경 성공"),
        @ApiResponse(
                responseCode = "403",
                description = "다른 사람의 지도",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 지도",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MapResponse> changeVisibility(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long mapId,
            @Valid @RequestBody MapVisibilityRequest request) {

        return ResponseEntity.ok(
                mapService.changeVisibility(userId, mapId, Boolean.TRUE.equals(request.isPublic())));
    }

    /* ====================== 지도에 담긴 맛집 ====================== */

    @PostMapping("/{mapId}/restaurants/{restaurantId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "지도에 맛집 추가", description = "지도에 맛집을 담는다. 같은 맛집은 한 번만 담을 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "추가 성공"),
        @ApiResponse(
                responseCode = "403",
                description = "다른 사람의 지도",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 지도 또는 맛집",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "409",
                description = "이미 담긴 맛집",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> addRestaurantToMap(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long mapId,
            @PathVariable Long restaurantId) {

        mapService.addRestaurant(userId, mapId, restaurantId);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @PostMapping("/{mapId}/restaurants")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(
            summary = "지도에 맛집 여러 곳 추가",
            description = "고른 맛집들을 한 번에 담는다. 이미 담긴 곳은 건너뛴다. 소유자만 가능하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "추가 성공 (added: 새로 담은 수, already_included: 건너뛴 수)"),
        @ApiResponse(
                responseCode = "400",
                description = "목록이 비었거나 100곳 초과",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "403",
                description = "다른 사람의 지도",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 지도 또는 맛집 (하나라도 없으면 아무것도 담지 않음)",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MapRestaurantsAddResponse> addRestaurantsToMap(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long mapId,
            @Valid @RequestBody MapRestaurantsAddRequest request) {

        return ResponseEntity.ok(mapService.addRestaurants(userId, mapId, request.restaurantIds()));
    }

    @DeleteMapping("/{mapId}/restaurants/{restaurantId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "지도에서 맛집 삭제", description = "지도에서 해당 맛집을 뺀다. 소유자만 가능하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "삭제 성공"),
        @ApiResponse(
                responseCode = "403",
                description = "다른 사람의 지도",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "지도에 담기지 않은 맛집",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> removeRestaurantFromMap(
            @AuthenticationPrincipal Long userId,
            @PathVariable Long mapId,
            @PathVariable Long restaurantId) {

        mapService.removeRestaurant(userId, mapId, restaurantId);
        return ResponseEntity.noContent().build();
    }

    /* ============ 저장 버튼(북마크)용. 지도를 고르지 않고 쓴다 ============ */

    @GetMapping("/me/restaurants")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "내 맛집 목록", description = "내가 가진 모든 지도에 담긴 맛집을 조회한다.")
    public ResponseEntity<PageResponse<RestaurantResponse>> getMySavedRestaurants(
            @AuthenticationPrincipal Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(
                mapService.getMySavedRestaurants(userId, safePage(page), safeSize(size)));
    }

    @GetMapping("/me/restaurants/ids")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "내가 저장한 맛집 id 목록", description = "저장 버튼을 켜고 끄기 위한 가벼운 조회이다.")
    public ResponseEntity<List<Long>> getMySavedRestaurantIds(
            @AuthenticationPrincipal Long userId) {
        return ResponseEntity.ok(mapService.getMySavedRestaurantIds(userId));
    }

    @PostMapping("/me/restaurants/{restaurantId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "맛집 저장", description = "기본 지도에 맛집을 담는다. 지도가 없으면 '내 맛집' 지도를 만든다.")
    public ResponseEntity<Void> saveRestaurant(
            @AuthenticationPrincipal Long userId, @PathVariable Long restaurantId) {

        mapService.saveRestaurant(userId, restaurantId);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @DeleteMapping("/me/restaurants/{restaurantId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "맛집 저장 취소", description = "내 모든 지도에서 해당 맛집을 뺀다.")
    public ResponseEntity<Void> unsaveRestaurant(
            @AuthenticationPrincipal Long userId, @PathVariable Long restaurantId) {

        mapService.unsaveRestaurant(userId, restaurantId);
        return ResponseEntity.noContent().build();
    }

    private int safePage(int page) {
        return Math.max(page, 0);
    }

    private int safeSize(int size) {
        return Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
    }
}
