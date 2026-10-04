package com.remap.notification.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.notification.entity.Notification;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;

/** 알림 한 건. */
@Schema(description = "알림")
public record NotificationResponse(
        @Schema(description = "알림 고유번호", example = "12") Long id,
        @Schema(description = "COMMENT / MEET_JOIN / FOLLOW", example = "COMMENT") String type,
        @Schema(description = "알림 문구", example = "김민준님이 회원님의 글에 댓글을 남겼어요.") String message,
        @Schema(description = "보조 문구", example = "\"저도 가보고 싶네요!\"") String sub,
        @Schema(description = "누르면 이동할 화면 주소", example = "/blog/3") String link,
        @Schema(description = "읽음 여부") @JsonProperty("is_read") boolean isRead,
        @Schema(description = "알림 시간") @JsonProperty("created_at") LocalDateTime createdAt) {

    public static NotificationResponse from(Notification n) {
        return new NotificationResponse(
                n.getId(),
                n.getType().name(),
                n.getMessage(),
                n.getSub(),
                n.getLink(),
                n.isRead(),
                n.getCreatedAt());
    }
}
