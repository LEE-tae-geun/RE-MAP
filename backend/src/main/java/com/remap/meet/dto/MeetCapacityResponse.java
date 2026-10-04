package com.remap.meet.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;

/** 모집 인원 확인 응답. 참여 버튼 상태를 갱신할 때 쓰는 가벼운 조회이다. */
@Schema(description = "모집 인원 현황")
public record MeetCapacityResponse(
        @Schema(description = "모임 고유번호", example = "1") @JsonProperty("meet_id") Long meetId,
        @Schema(description = "모집 정원 (주최자 포함)", example = "4") @JsonProperty("max_participants")
                int maxParticipants,
        @Schema(description = "현재 인원 (주최자 포함)", example = "2")
                @JsonProperty("current_participants")
                long currentParticipants,
        @Schema(description = "남은 자리", example = "2") @JsonProperty("remaining_seats")
                long remainingSeats,
        @Schema(description = "정원이 다 찼는지") @JsonProperty("is_full") boolean isFull,
        @Schema(description = "모집 상태") MeetStatus status) {

    public static MeetCapacityResponse from(MeetResponse meet) {
        return new MeetCapacityResponse(
                meet.id(),
                meet.maxParticipants(),
                meet.currentParticipants(),
                meet.remainingSeats(),
                meet.isFull(),
                meet.status());
    }
}
