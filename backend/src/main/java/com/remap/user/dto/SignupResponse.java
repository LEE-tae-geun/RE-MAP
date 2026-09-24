package com.remap.user.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.user.entity.User;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;

/**
 * 회원가입 응답 DTO.
 *
 * <p>Entity 를 그대로 노출하지 않으며, 비밀번호는 어떤 경우에도 응답에 포함하지 않는다.
 */
@Schema(description = "회원가입 응답")
public record SignupResponse(

        @Schema(description = "사용자 고유번호", example = "1")
        Long id,

        @Schema(description = "이메일", example = "test@example.com")
        String email,

        @Schema(description = "본명", example = "김민준")
        @JsonProperty("user_name")
        String userName,

        @Schema(description = "가입 시간")
        @JsonProperty("created_at")
        LocalDateTime createdAt) {

    public static SignupResponse from(User user) {
        return new SignupResponse(
                user.getId(), user.getEmail(), user.getUserName(), user.getCreatedAt());
    }
}
