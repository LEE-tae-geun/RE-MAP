package com.remap.map.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

/** 공개/비공개만 바꾸는 요청 DTO. */
@Schema(description = "지도 공개 여부 변경 요청")
public record MapVisibilityRequest(
        @Schema(description = "공개 여부", example = "true")
                @NotNull(message = "공개 여부를 입력해주세요.")
                @JsonProperty("is_public")
                Boolean isPublic) {}
