package com.remap.user.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 비밀번호 변경 요청 DTO. 새 비밀번호 규칙은 회원가입과 같다. */
@Schema(description = "비밀번호 변경 요청")
public record PasswordChangeRequest(
        @Schema(description = "지금 비밀번호", example = "remap1234")
                @JsonProperty("current_password")
                @NotBlank(message = "지금 비밀번호를 입력해주세요.")
                String currentPassword,
        @Schema(description = "새 비밀번호 (영문+숫자 8~20자)", example = "remap5678")
                @JsonProperty("new_password")
                @NotBlank(message = "새 비밀번호를 입력해주세요.")
                @Size(min = 8, max = 20, message = "비밀번호는 8자 이상 20자 이하로 입력해주세요.")
                @Pattern(
                        regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$",
                        message = "비밀번호는 영문과 숫자를 모두 포함해야 합니다.")
                String newPassword,
        @Schema(description = "새 비밀번호 확인", example = "remap5678")
                @JsonProperty("new_password_confirm")
                @NotBlank(message = "새 비밀번호 확인을 입력해주세요.")
                String newPasswordConfirm) {}
