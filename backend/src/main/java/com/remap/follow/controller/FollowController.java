package com.remap.follow.controller;

import com.remap.follow.dto.FollowStatsResponse;
import com.remap.follow.dto.FollowUserResponse;
import com.remap.follow.service.FollowService;
import com.remap.global.dto.PageResponse;
import com.remap.global.exception.ErrorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 팔로우 API.
 *
 * <p>대상 회원을 경로에 두고, 팔로우 하는 사람은 항상 토큰의 사용자로 정한다. 다른 사람 대신 팔로우하는 요청은 만들 수 없다.
 */
@RestController
@RequestMapping("/api/users/{userId}")
@Tag(name = "Follow", description = "팔로우 API")
public class FollowController {

    private static final int MAX_PAGE_SIZE = 100;

    private final FollowService followService;

    public FollowController(FollowService followService) {
        this.followService = followService;
    }

    @PostMapping("/follow")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "팔로우", description = "이 회원을 팔로우한다. 바뀐 팔로우 현황을 돌려준다.")
    @ApiResponses({
        @ApiResponse(responseCode = "201", description = "팔로우 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "자기 자신은 팔로우할 수 없음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 회원",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "409",
                description = "이미 팔로우 중",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<FollowStatsResponse> follow(
            @Parameter(description = "팔로우할 회원", example = "2") @PathVariable Long userId,
            @AuthenticationPrincipal Long myUserId) {

        return ResponseEntity.status(HttpStatus.CREATED).body(followService.follow(myUserId, userId));
    }

    @DeleteMapping("/follow")
    @SecurityRequirement(name = "bearerAuth")
    @Operation(summary = "언팔로우", description = "이 회원 팔로우를 취소한다. 바뀐 팔로우 현황을 돌려준다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "언팔로우 성공"),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 회원 또는 팔로우하지 않은 회원",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<FollowStatsResponse> unfollow(
            @PathVariable Long userId, @AuthenticationPrincipal Long myUserId) {

        return ResponseEntity.ok(followService.unfollow(myUserId, userId));
    }

    @GetMapping("/followers")
    @Operation(summary = "팔로워 목록", description = "이 회원을 팔로우하는 사람들. 로그인 없이 볼 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 회원",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<PageResponse<FollowUserResponse>> getFollowers(
            @PathVariable Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal Long viewerUserId) {

        return ResponseEntity.ok(
                followService.getFollowers(userId, safePage(page), safeSize(size), viewerUserId));
    }

    @GetMapping("/followings")
    @Operation(summary = "팔로잉 목록", description = "이 회원이 팔로우하는 사람들. 로그인 없이 볼 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 회원",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<PageResponse<FollowUserResponse>> getFollowings(
            @PathVariable Long userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @AuthenticationPrincipal Long viewerUserId) {

        return ResponseEntity.ok(
                followService.getFollowings(userId, safePage(page), safeSize(size), viewerUserId));
    }

    @GetMapping("/follow-stats")
    @Operation(
            summary = "팔로워 수 / 팔로잉 수",
            description = "회원 이름, 팔로워 수, 팔로잉 수, 보는 사람의 팔로우 여부를 조회한다. 로그인 없이 볼 수 있다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "404",
                description = "존재하지 않는 회원",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<FollowStatsResponse> getStats(
            @PathVariable Long userId, @AuthenticationPrincipal Long viewerUserId) {

        return ResponseEntity.ok(followService.getStats(userId, viewerUserId));
    }

    private int safePage(int page) {
        return Math.max(page, 0);
    }

    private int safeSize(int size) {
        return Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
    }
}
