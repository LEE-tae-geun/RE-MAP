package com.remap.restaurant.controller;

import com.remap.global.dto.PageResponse;
import com.remap.global.exception.ErrorResponse;
import com.remap.restaurant.dto.RestaurantCreateRequest;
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
     * 맛집을 등록한다.
     *
     * <p>로그인이 필요한 API 이다. SecurityConfig 에서 조회(GET)만 공개로 열어두고 나머지는 인증 대상으로 두고 있어, 토큰이 없으면
     * 401 이 반환된다.
     */
    @PostMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "맛집 등록", description = "새로운 맛집을 등록한다. 로그인이 필요하다.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "등록 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "입력값 오류",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "409",
                description = "이미 등록된 맛집",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<RestaurantResponse> register(
            @Valid @RequestBody RestaurantCreateRequest request,
            @AuthenticationPrincipal Long userId) {

        RestaurantResponse response = restaurantService.register(request, userId);

        return ResponseEntity.created(URI.create("/api/restaurants/" + response.id()))
                .body(response);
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
            @ParameterObject
                    @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC)
                    Pageable pageable) {

        RestaurantSearchCondition condition =
                new RestaurantSearchCondition(
                        name, region, category, latitude, longitude, radiusKm);

        return ResponseEntity.ok(restaurantService.search(condition, pageable));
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
