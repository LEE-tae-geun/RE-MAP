package com.remap.chat.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/**
 * 채팅용 Firebase 토큰 응답.
 *
 * <p>readable/writable 목록은 토큰 안에도 같은 값이 들어 있어, Firestore 보안 규칙이 이 값으로 읽기/쓰기를 막는다. 화면은
 * 이 목록으로 입력창을 켤지 끌지 정한다.
 */
@Schema(description = "채팅 토큰")
public record ChatTokenResponse(
        @Schema(description = "Firebase 커스텀 토큰. signInWithCustomToken 에 넣는다.") @JsonProperty("firebase_token")
                String firebaseToken,
        @Schema(description = "Firebase 사용자 식별자", example = "remap-6") String uid,
        @Schema(description = "채팅에 표시할 내 이름", example = "김민준") @JsonProperty("user_name") String userName,
        @Schema(description = "읽을 수 있는 모임 채팅방") @JsonProperty("readable_meet_ids") List<Long> readableMeetIds,
        @Schema(description = "메시지를 보낼 수 있는 모임 채팅방") @JsonProperty("writable_meet_ids")
                List<Long> writableMeetIds,
        @Schema(description = "토큰 유효시간(초)", example = "3600") @JsonProperty("expires_in") long expiresIn) {}
