package com.remap.meet.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/** 모임 상세 응답. 모임 정보와 참여자 목록을 함께 내려준다. */
@Schema(description = "모임 상세 응답")
public record MeetDetailResponse(
        @Schema(description = "모임 정보") MeetResponse meet,
        @Schema(description = "참여자 목록 (주최자 포함, 참여 순)") List<ParticipantResponse> participants) {

    public static MeetDetailResponse of(MeetResponse meet, List<ParticipantResponse> participants) {
        return new MeetDetailResponse(meet, participants);
    }
}
