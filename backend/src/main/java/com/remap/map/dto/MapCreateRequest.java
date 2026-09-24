package com.remap.map.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 지도 생성 요청 DTO. */
@Schema(description = "지도 생성 요청")
public record MapCreateRequest(
        @Schema(description = "지도 이름", example = "주말에 가볼 곳")
                @NotBlank(message = "지도 이름을 입력해주세요.")
                @Size(max = 100, message = "지도 이름은 100자 이하로 입력해주세요.")
                String title,
        @Schema(description = "공개 여부. 생략하면 비공개", example = "false")
                @JsonProperty("is_public")
                Boolean isPublic) {

    /** 공개 여부를 생략하면 비공개로 만든다. */
    public boolean isPublicOrDefault() {
        return Boolean.TRUE.equals(isPublic);
    }
}
