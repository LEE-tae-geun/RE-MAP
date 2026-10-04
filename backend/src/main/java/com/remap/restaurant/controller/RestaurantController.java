package com.remap.restaurant.controller;

import com.remap.global.dto.PageResponse;
import com.remap.global.exception.ErrorResponse;
import com.remap.global.exception.BusinessException;
import com.remap.global.exception.ErrorCode;
import com.remap.restaurant.dto.NearbyRestaurantResponse;
import com.remap.restaurant.dto.Province;
import com.remap.restaurant.dto.KakaoPlaceResponse;
import com.remap.restaurant.dto.RestaurantRegisterRequest;
import com.remap.restaurant.dto.RestaurantRegisterResponse;
import com.remap.restaurant.dto.RestaurantResponse;
import com.remap.restaurant.dto.RestaurantSearchCondition;
import com.remap.restaurant.service.RestaurantService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.net.URI;
import java.util.List;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/restaurants")
@Tag(name = "Restaurant", description = "맛집 API")
public class RestaurantController {

    private final RestaurantService restaurantService;

    public RestaurantController(RestaurantService restaurantService) {
        this.restaurantService = restaurantService;
    }

    /**
     * 맛집을 등록한다. 카카오맵에 실제로 있는 음식점/카페만 등록된다.
     *
     * <p>로그인이 필요한 API 이다. 카카오 장소 검색 결과에서 고른 장소를 보내면 서버가 카카오에 다시 확인한다.
     */
    @PostMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(
            summary = "맛집 등록 (카카오맵 확인)",
            description =
                    "카카오 장소 검색에서 고른 장소를 등록한다. 서버가 카카오에 다시 확인해 실제로 있는 음식점/카페일 때만"
                            + " 등록하며, 상호명/주소/좌표/전화/카테고리는 카카오 값으로 저장한다."
                            + " 이미 등록된 장소면 기존 맛집을 돌려준다(200, created=false).")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "새로 등록함"),
        @ApiResponse(responseCode = "200", description = "이미 등록된 맛집이라 기존 정보를 돌려줌"),
        @ApiResponse(
                responseCode = "400",
                description = "입력값 오류 / 카카오맵에 없는 장소(REST_006) / 음식점·카페가 아님(REST_007)",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "502",
                description = "카카오 API 오류 (KAKAO_002)",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "503",
                description = "카카오 REST API 키가 설정되지 않음 (KAKAO_001)",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<RestaurantRegisterResponse> register(
            @Valid @RequestBody RestaurantRegisterRequest request,
            @AuthenticationPrincipal Long userId) {

        RestaurantRegisterResponse response = restaurantService.register(request, userId);

        if (!response.created()) {
            return ResponseEntity.ok(response);
        }
        return ResponseEntity.created(URI.create("/api/restaurants/" + response.restaurant().id()))
                .body(response);
    }

    /**
     * 등록할 맛집을 카카오맵에서 찾는다.
     *
     * <p>카카오 API 사용량이 걸려 있어 로그인한 사용자만 쓸 수 있다.
     */
    @GetMapping("/kakao-search")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(
            summary = "카카오 장소 검색 (등록용)",
            description =
                    "상호명으로 카카오맵을 검색해 음식점/카페만 돌려준다. 이미 등록된 곳은 registered_restaurant_id 가 채워진다."
                            + " 위도/경도를 주면 그 근처 결과가 먼저 나온다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "검색 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "검색어가 없거나 50자 초과",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "503",
                description = "카카오 REST API 키가 설정되지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<List<KakaoPlaceResponse>> searchKakaoPlaces(
            @Parameter(description = "상호명 검색어", example = "삼계탕") @RequestParam(required = false)
                    String query,
            @Parameter(description = "기준 위도 (선택)") @RequestParam(required = false) BigDecimal latitude,
            @Parameter(description = "기준 경도 (선택)") @RequestParam(required = false) BigDecimal longitude) {

        return ResponseEntity.ok(restaurantService.searchKakaoPlaces(query, latitude, longitude));
    }

    /**
     * 맛집을 검색한다. 로그인 없이 조회할 수 있다.
     *
     * <p>조건을 하나도 주지 않으면 전체 조회이고, 여러 개를 주면 모두 만족하는 결과만 나오는 복합 검색이 된다.
     */
    @GetMapping
    @Operation(
            summary = "맛집 검색 / 전체 조회",
            description =
                    "이름, 지역, 카테고리, 위치 조건으로 맛집을 검색한다. 조건을 생략하면 전체 조회가 되며, 여러 조건을 함께 주면"
                            + " 복합 검색이 된다. 로그인 없이 호출할 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "위경도를 하나만 넣었거나 정렬 항목이 잘못됨",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<PageResponse<RestaurantResponse>> search(
            @Parameter(description = "상호명 (부분 일치)", example = "삼계탕")
                    @RequestParam(required = false)
                    String name,
            @Parameter(description = "지역 (주소 부분 일치)", example = "종로구")
                    @RequestParam(required = false)
                    String region,
            @Parameter(description = "카테고리 (완전 일치)", example = "한식")
                    @RequestParam(required = false)
                    String category,
            @Parameter(description = "중심 위도. longitude 와 함께 사용한다.", example = "37.5730000")
                    @RequestParam(required = false)
                    BigDecimal latitude,
            @Parameter(description = "중심 경도. latitude 와 함께 사용한다.", example = "126.9850000")
                    @RequestParam(required = false)
                    BigDecimal longitude,
            @Parameter(description = "검색 반경(km). 생략하면 3km", example = "1.5")
                    @RequestParam(required = false)
                    Double radiusKm,
            @Parameter(
                            description =
                                    "시/도 (서울, 부산, 대구, 인천, 광주, 대전, 울산, 세종, 경기, 강원, 충북, 충남, 전북, 전남,"
                                            + " 경북, 경남, 제주)",
                            example = "충남")
                    @RequestParam(required = false)
                    String province,
            @Parameter(description = "시/군/구 (주소 단어 완전 일치). province 와 함께 쓴다.", example = "천안시")
                    @RequestParam(required = false)
                    String city,
            @ParameterObject
                    @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC)
                    Pageable pageable) {

        Province provinceValue = null;
        if (province != null && !province.isBlank()) {
            provinceValue =
                    Province.fromKey(province)
                            .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_PROVINCE));
        }

        RestaurantSearchCondition condition =
                new RestaurantSearchCondition(
                        name, region, category, latitude, longitude, radiusKm, provinceValue, city);

        return ResponseEntity.ok(restaurantService.search(condition, pageable));
    }

    /**
     * 현재 위치 주변 맛집. 로그인 없이 조회할 수 있다.
     *
     * <p>위치는 브라우저의 Geolocation API 로 프론트엔드가 구해서 넘긴다. 서버는 받은 좌표로 조회만 한다.
     */
    @GetMapping("/nearby")
    @Operation(
            summary = "주변 맛집 (가까운 순)",
            description =
                    "기준 좌표에서 반경 안의 맛집을 가까운 순으로 조회한다. 각 맛집에 거리(distance_km)가 함께 온다."
                            + " 반경은 최대 20km, 개수는 최대 100개. 로그인 없이 호출할 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "위도/경도/반경 범위 오류",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<List<NearbyRestaurantResponse>> searchNearby(
            @Parameter(description = "기준 위도", example = "37.5730000", required = true)
                    @RequestParam(required = false)
                    BigDecimal latitude,
            @Parameter(description = "기준 경도", example = "126.9850000", required = true)
                    @RequestParam(required = false)
                    BigDecimal longitude,
            @Parameter(description = "반경(km). 생략하면 3km, 최대 20km", example = "3")
                    @RequestParam(required = false)
                    Double radiusKm,
            @Parameter(description = "상호명 (부분 일치)", example = "삼계탕") @RequestParam(required = false)
                    String name,
            @Parameter(description = "카테고리 (완전 일치)", example = "한식")
                    @RequestParam(required = false)
                    String category,
            @Parameter(description = "최대 개수 (1~100)", example = "50")
                    @RequestParam(defaultValue = "50")
                    int limit) {

        int safeLimit = Math.min(Math.max(limit, 1), 100);

        return ResponseEntity.ok(
                restaurantService.searchNearby(
                        latitude, longitude, radiusKm, name, category, safeLimit));
    }

    /** 맛집 상세를 조회한다. 로그인 없이 조회할 수 있다. */
    @GetMapping("/{restaurantId}")
    @Operation(summary = "맛집 상세 조회", description = "맛집 고유번호로 상세 정보를 조회한다. 로그인 없이 호출할 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 맛집",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<RestaurantResponse> getDetail(
            @Parameter(description = "맛집 고유번호", example = "1") @PathVariable Long restaurantId) {

        return ResponseEntity.ok(restaurantService.getDetail(restaurantId));
    }
}
