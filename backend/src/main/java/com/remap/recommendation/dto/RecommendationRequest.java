package com.remap.recommendation.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** AI 맛집 추천 요청. */
@Schema(description = "AI 맛집 추천 요청")
public record RecommendationRequest(
        @Schema(description = "원하는 맛집을 자연어로", example = "비 오는 날 연인과 가기 좋은 분위기 있는 와인바 찾아줘")
                @NotBlank(message = "원하는 맛집을 입력해주세요.")
                @Size(max = 300, message = "300자 이하로 입력해주세요.")
                String prompt) {}
