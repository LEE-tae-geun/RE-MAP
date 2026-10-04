package com.remap.meet.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.meet.entity.MeetParticipant;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;

/** 모임 참여자 응답. 이메일 등 개인정보는 내려주지 않는다. */
@Schema(description = "모임 참여자")
public record ParticipantResponse(
        @Schema(description = "회원 고유번호", example = "4") @JsonProperty("user_id") Long userId,
        @Schema(description = "회원 이름", example = "최수아") @JsonProperty("user_name") String userName,
        @Schema(description = "주최자 여부") @JsonProperty("is_host") boolean isHost,
        @Schema(description = "참여한 시간") @JsonProperty("joined_at") LocalDateTime joinedAt) {

    public static ParticipantResponse of(MeetParticipant participant, Long hostId) {
        return new ParticipantResponse(
                participant.getUser().getId(),
                participant.getUser().getUserName(),
                participant.getUser().getId().equals(hostId),
                participant.getJoinedAt());
    }
}
