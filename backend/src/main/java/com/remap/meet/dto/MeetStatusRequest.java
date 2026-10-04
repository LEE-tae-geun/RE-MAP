package com.remap.meet.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

/** 모집 마감/재개 요청 DTO. */
@Schema(description = "모집 상태 변경 요청")
public record MeetStatusRequest(
        @Schema(description = "true 면 모집 재개, false 면 모집 마감", example = "false")
                @JsonProperty("is_recruiting")
                @NotNull(message = "모집 상태를 입력해주세요.")
                Boolean isRecruiting) {}
