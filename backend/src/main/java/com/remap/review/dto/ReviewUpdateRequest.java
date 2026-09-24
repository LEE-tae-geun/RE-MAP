package com.remap.review.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** 리뷰 수정 요청 DTO. 검증 규칙은 작성과 동일하다. */
@Schema(description = "리뷰 수정 요청")
public record ReviewUpdateRequest(
        @Schema(description = "별점 (1~5)", example = "4")
                @NotNull(message = "별점을 입력해주세요.")
                @Min(value = 1, message = "별점은 1점 이상이어야 합니다.")
                @Max(value = 5, message = "별점은 5점 이하여야 합니다.")
                Integer rating,
        @Schema(description = "리뷰 내용", example = "다시 가보니 예전만 못했어요.")
                @NotBlank(message = "리뷰 내용을 입력해주세요.")
                @Size(max = 1000, message = "리뷰 내용은 1000자 이하로 입력해주세요.")
                String content) {}
