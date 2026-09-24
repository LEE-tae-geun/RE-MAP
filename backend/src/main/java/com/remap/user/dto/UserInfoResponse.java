package com.remap.user.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.user.entity.User;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;

/**
 * 로그인한 본인 정보 응답 DTO.
 *
 * <p>회원 정보를 나타내는 응답이므로 SignupResponse 와 같은 표기(snake_case)를 사용한다.
 */
@Schema(description = "내 정보 응답")
public record UserInfoResponse(
        @Schema(description = "사용자 고유번호", example = "1") Long id,
        @Schema(description = "이메일", example = "kim.food@example.com") String email,
        @Schema(description = "본명", example = "김민준") @JsonProperty("user_name") String userName,
        @Schema(description = "프로필 이미지 경로/URL")
                @JsonProperty("profile_image")
                String profileImage,
        @Schema(description = "가입 시간") @JsonProperty("created_at") LocalDateTime createdAt) {

    public static UserInfoResponse from(User user) {
        return new UserInfoResponse(
                user.getId(),
                user.getEmail(),
                user.getUserName(),
                user.getProfileImage(),
                user.getCreatedAt());
    }
}
