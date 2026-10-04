package com.remap.home.controller;

import com.remap.home.dto.HomeSummaryResponse;
import com.remap.home.service.HomeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 메인 화면 API. 로그인 없이 볼 수 있다. */
@RestController
@RequestMapping("/api/home")
@Tag(name = "Home", description = "메인 화면 API")
public class HomeController {

    private final HomeService homeService;

    public HomeController(HomeService homeService) {
        this.homeService = homeService;
    }

    @GetMapping("/summary")
    @Operation(
            summary = "메인 화면 요약",
            description = "등록된 맛집 수, 회원 수, 리뷰 수, 카테고리별 맛집 수를 조회한다. 로그인 없이 호출할 수 있다.")
    @ApiResponses({@ApiResponse(responseCode = "200", description = "조회 성공")})
    public ResponseEntity<HomeSummaryResponse> getSummary() {
        return ResponseEntity.ok(homeService.getSummary());
    }
}
