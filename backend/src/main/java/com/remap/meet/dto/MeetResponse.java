package com.remap.meet.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.meet.entity.Meet;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;

/** 모임 응답. 목록과 상세에서 함께 쓴다. */
@Schema(description = "모임 응답")
public record MeetResponse(
        @Schema(description = "모임 고유번호", example = "1") Long id,
        @Schema(description = "모임 제목", example = "종로 삼계탕 같이 드실 분") String title,
        @Schema(description = "모집 내용") String description,
        @Schema(description = "만나는 장소", example = "서울 종로구 삼계탕길 12") String location,
        @Schema(description = "만날 시간") @JsonProperty("meeting_at") LocalDateTime meetingAt,
        @Schema(description = "모집 정원 (주최자 포함)", example = "4") @JsonProperty("max_participants")
                int maxParticipants,
        @Schema(description = "현재 인원 (주최자 포함)", example = "2")
                @JsonProperty("current_participants")
                long currentParticipants,
        @Schema(description = "남은 자리", example = "2") @JsonProperty("remaining_seats")
                long remainingSeats,
        @Schema(description = "정원이 다 찼는지") @JsonProperty("is_full") boolean isFull,
        @Schema(description = "모집 상태. 주최자 마감 여부와 만날 시간을 합쳐 계산한다.") MeetStatus status,
        @Schema(description = "주최자가 정한 모집 여부 (DB 값 그대로)") @JsonProperty("is_recruiting")
                boolean isRecruiting,
        @Schema(description = "만날 시간이 지났는지") @JsonProperty("is_past_deadline")
                boolean isPastDeadline,
        @Schema(description = "주최자 고유번호", example = "4") @JsonProperty("host_id") Long hostId,
        @Schema(description = "주최자 이름", example = "최수아") @JsonProperty("host_name") String hostName,
        @Schema(description = "보는 사람이 참여 중인지. 로그인하지 않았으면 false") boolean joined,
        @Schema(description = "만든 시간") @JsonProperty("created_at") LocalDateTime createdAt) {

    public static MeetResponse of(
            Meet meet, long currentParticipants, boolean joined, LocalDateTime now) {

        long remaining = Math.max(meet.getMaxParticipants() - currentParticipants, 0);

        return new MeetResponse(
                meet.getId(),
                meet.getTitle(),
                meet.getDescription(),
                meet.getLocation(),
                meet.getMeetingAt(),
                meet.getMaxParticipants(),
                currentParticipants,
                remaining,
                remaining == 0,
                meet.isOpen(now) ? MeetStatus.RECRUITING : MeetStatus.CLOSED,
                meet.isRecruiting(),
                meet.isPastDeadline(now),
                meet.getHost().getId(),
                meet.getHost().getUserName(),
                joined,
                meet.getCreatedAt());
    }
}
