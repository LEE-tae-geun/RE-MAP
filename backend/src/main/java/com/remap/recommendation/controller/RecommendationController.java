package com.remap.recommendation.controller;

import com.remap.global.exception.ErrorResponse;
import com.remap.recommendation.dto.RecommendationRequest;
import com.remap.recommendation.dto.RecommendationResponse;
import com.remap.recommendation.service.RecommendationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * AI 맞춤 맛집 추천 API.
 *
 * <p>AI API 호출에 비용이 들기 때문에 로그인한 사용자만 쓸 수 있게 했다. (/api/** 기본 규칙)
 */
@RestController
@RequestMapping("/api/recommendations")
@Tag(name = "Recommendation", description = "AI 맞춤 맛집 추천 API")
public class RecommendationController {

    private final RecommendationService recommendationService;

    public RecommendationController(RecommendationService recommendationService) {
        this.recommendationService = recommendationService;
    }

    @PostMapping
    @SecurityRequirement(name = "bearerAuth")
    @Operation(
            summary = "AI 맞춤 맛집 추천",
            description =
                    "자연어 요청에서 조건을 뽑아 RE:MAP 에 등록된 맛집 중 최대 5곳을 추천한다."
                            + " 추천 결과는 모두 DB 에 있는 맛집이다. AI 가 설정되지 않았으면 규칙 기반으로 처리한다.")
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "추천 성공"),
        @ApiResponse(
                responseCode = "400",
                description = "요청 문장이 비었거나 300자 초과",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class))),
        @ApiResponse(
                responseCode = "401",
                description = "토큰이 없거나 유효하지 않음",
                content = @Content(schema = @Schema(implementation = ErrorResponse.class)))
    })
    public ResponseEntity<RecommendationResponse> recommend(
            @Valid @RequestBody RecommendationRequest request) {

        return ResponseEntity.ok(recommendationService.recommend(request.prompt().trim()));
    }
}
