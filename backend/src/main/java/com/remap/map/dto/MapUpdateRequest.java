package com.remap.map.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** 지도 수정 요청 DTO. 이름과 공개 여부를 함께 바꾼다. */
@Schema(description = "지도 수정 요청")
public record MapUpdateRequest(
        @Schema(description = "지도 이름", example = "다시 가고 싶은 곳")
                @NotBlank(message = "지도 이름을 입력해주세요.")
                @Size(max = 100, message = "지도 이름은 100자 이하로 입력해주세요.")
                String title,
        @Schema(description = "공개 여부", example = "true")
                @NotNull(message = "공개 여부를 입력해주세요.")
                @JsonProperty("is_public")
                Boolean isPublic) {}
