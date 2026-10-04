package com.remap.meet.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;

/** 모임 수정 요청 DTO. 정원은 현재 참여 인원보다 적게 줄일 수 없다(서비스에서 검증). */
@Schema(description = "모임 수정 요청")
public record MeetUpdateRequest(
        @Schema(description = "모임 제목", example = "종로 삼계탕 같이 드실 분")
                @NotBlank(message = "모임 제목을 입력해주세요.")
                @Size(max = 200, message = "모임 제목은 200자 이하로 입력해주세요.")
                String title,
        @Schema(description = "모집 내용", example = "보양식 같이 먹어요! 초면 환영합니다.")
                @NotBlank(message = "모집 내용을 입력해주세요.")
                @Size(max = 2000, message = "모집 내용은 2000자 이하로 입력해주세요.")
                String description,
        @Schema(description = "만나는 장소", example = "서울 종로구 삼계탕길 12")
                @NotBlank(message = "만나는 장소를 입력해주세요.")
                @Size(max = 255, message = "장소는 255자 이하로 입력해주세요.")
                String location,
        @Schema(description = "만날 시간. 이 시간이 지나면 모집이 끝난다.", example = "2026-11-20T12:00:00")
                @JsonProperty("meeting_at")
                @NotNull(message = "만날 시간을 입력해주세요.")
                @Future(message = "만날 시간은 지금 이후여야 합니다.")
                LocalDateTime meetingAt,
        @Schema(description = "모집 정원 (주최자 포함, 2~100명)", example = "4")
                @JsonProperty("max_participants")
                @NotNull(message = "모집 정원을 입력해주세요.")
                @Min(value = 2, message = "모집 정원은 주최자 포함 2명 이상이어야 합니다.")
                @Max(value = 100, message = "모집 정원은 100명 이하로 입력해주세요.")
                Integer maxParticipants) {}
