package com.remap.mypage.controller;

import com.remap.global.exception.ErrorResponse;
import com.remap.mypage.dto.MyPageResponse;
import com.remap.mypage.service.MyPageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 마이페이지 API.
 *
 * <p>경로에 회원 번호가 없다. 항상 토큰의 본인 정보만 돌려주므로 다른 사람의 마이페이지는 조회할 수 없다.
 */
@RestController
@RequestMapping("/api/mypage")
@Tag(name = "MyPage", description = "마이페이지 API")
public class MyPageController {

    private final MyPageService myPageService;

    public MyPageController(MyPageService myPageService) {
        this.myPageService = myPageService;
    }

    @GetMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(
            summary = "마이페이지 요약",
            description =
                    "프로필, 리뷰/저장 맛집/참여 모임/게시글/팔로워/팔로잉 수, 최근 활동 10건을 한 번에 조회한다."
                            + " 전체 목록은 /api/reviews/me, /api/maps/me/restaurants, /api/meets/me,"
                            + " /api/boards/me 를 쓴다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "조회 성공"),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<MyPageResponse> getMyPage(@AuthenticationPrincipal Long userId) {
        return ResponseEntity.ok(myPageService.getMyPage(userId));
    }
}
