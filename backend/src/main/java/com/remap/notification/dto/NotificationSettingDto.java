package com.remap.notification.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.notification.entity.NotificationSetting;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

/** 알림 설정. 조회 응답과 변경 요청에 함께 쓴다. */
@Schema(description = "알림 설정")
public record NotificationSettingDto(
        @Schema(description = "내 글에 댓글 알림") @JsonProperty("comment_enabled")
                @NotNull(message = "댓글 알림 설정을 보내주세요.")
                Boolean commentEnabled,
        @Schema(description = "내 모임 참여 알림") @JsonProperty("meet_enabled")
                @NotNull(message = "모임 알림 설정을 보내주세요.")
                Boolean meetEnabled,
        @Schema(description = "새 팔로워 알림") @JsonProperty("follow_enabled")
                @NotNull(message = "팔로우 알림 설정을 보내주세요.")
                Boolean followEnabled) {

    public static NotificationSettingDto from(NotificationSetting s) {
        return new NotificationSettingDto(s.isCommentEnabled(), s.isMeetEnabled(), s.isFollowEnabled());
    }
}
