package com.remap.review.controller;

import com.remap.global.dto.PageResponse;
import com.remap.global.exception.ErrorResponse;
import com.remap.review.dto.ReviewCreateRequest;
import com.remap.review.dto.ReviewResponse;
import com.remap.review.dto.ReviewUpdateRequest;
import com.remap.review.service.ReviewService;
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
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 리뷰 API.
 *
 * <p>리뷰는 맛집에 속하므로 작성과 목록 조회는 맛집 하위 경로를 쓰고, 개별 리뷰를 대상으로 하는 수정/삭제는 /api/reviews 를 쓴다.
 */
@RestController
@RequestMapping("/api")
@Tag(name = "Review", description = "리뷰 API")
public class ReviewController {

    private static final int MAX_PAGE_SIZE = 100;

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    /** 리뷰 작성. 로그인이 필요하다. */
    @PostMapping("/restaurants/{restaurantId}/reviews")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "리뷰 작성", description = "맛집에 리뷰를 남긴다. 작성 후 맛집 평점 평균이 다시 계산된다.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "작성 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "별점 범위나 내용이 올바르지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 맛집",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<ReviewResponse> create(
            @AuthenticationPrincipal Long userId,
            @Parameter(description = "맛집 고유번호", example = "1") @PathVariable Long restaurantId,
            @Valid @RequestBody ReviewCreateRequest request) {

        ReviewResponse response = reviewService.create(userId, restaurantId, request);

        return ResponseEntity.created(URI.create("/api/reviews/" + response.id())).body(response);
    }

    /** 특정 맛집의 리뷰 목록. 로그인 없이 볼 수 있다. */
    @GetMapping("/restaurants/{restaurantId}/reviews")
    @Operation(summary = "맛집 리뷰 목록", description = "해당 맛집의 리뷰를 최신순으로 조회한다. 로그인 없이 호출할 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 맛집",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<PageResponse<ReviewResponse>> getByRestaurant(
            @Parameter(description = "맛집 고유번호", example = "1") @PathVariable Long restaurantId,
            @Parameter(description = "페이지 번호 (0부터)", example = "0")
                    @RequestParam(defaultValue = "0")
                    int page,
            @Parameter(description = "페이지당 개수 (최대 100)", example = "20")
                    @RequestParam(defaultValue = "20")
                    int size) {

        return ResponseEntity.ok(
                reviewService.getByRestaurant(restaurantId, safePage(page), safeSize(size)));
    }

    /** 내가 쓴 리뷰 목록. */
    @GetMapping("/reviews/me")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "내가 쓴 리뷰 목록", description = "로그인한 회원이 작성한 리뷰를 최신순으로 조회한다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<PageResponse<ReviewResponse>> getMyReviews(
            @AuthenticationPrincipal Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {

        return ResponseEntity.ok(reviewService.getMyReviews(userId, safePage(page), safeSize(size)));
    }

    /** 리뷰 수정. 작성자 본인만 가능하다. */
    @PutMapping("/reviews/{reviewId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "리뷰 수정", description = "본인이 작성한 리뷰만 수정할 수 있다. 수정 후 평점 평균이 다시 계산된다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "수정 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "별점 범위나 내용이 올바르지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "403",
                description = "다른 사람이 작성한 리뷰",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 리뷰",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<ReviewResponse> update(
            @AuthenticationPrincipal Long userId,
            @Parameter(description = "리뷰 고유번호", example = "1") @PathVariable Long reviewId,
            @Valid @RequestBody ReviewUpdateRequest request) {

        return ResponseEntity.ok(reviewService.update(userId, reviewId, request));
    }

    /** 리뷰 삭제. 작성자 본인만 가능하다. */
    @DeleteMapping("/reviews/{reviewId}")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "리뷰 삭제", description = "본인이 작성한 리뷰만 삭제할 수 있다. 삭제 후 평점 평균이 다시 계산된다.")
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "삭제 성공"),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "403",
                description = "다른 사람이 작성한 리뷰",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 리뷰",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal Long userId,
            @Parameter(description = "리뷰 고유번호", example = "1") @PathVariable Long reviewId) {

        reviewService.delete(userId, reviewId);
        return ResponseEntity.noContent().build();
    }

    private int safePage(int page) {
        return Math.max(page, 0);
    }

    private int safeSize(int size) {
        return Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
    }
}
