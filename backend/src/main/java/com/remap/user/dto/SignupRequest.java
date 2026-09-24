package com.remap.user.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * 회원가입 요청 DTO.
 *
 * <p>JSON 필드명은 회원가입 화면에서 입력받는 이름(user_name, password_confirm)에 맞춘다.
 */
@Schema(description = "회원가입 요청")
public record SignupRequest(

        @Schema(description = "본명", example = "김민준")
        @JsonProperty("user_name")
        @NotBlank(message = "이름을 입력해주세요.")
        @Size(max = 50, message = "이름은 50자 이하로 입력해주세요.")
        String userName,

        @Schema(description = "이메일", example = "test@example.com")
        @NotBlank(message = "이메일을 입력해주세요.")
        @Email(message = "올바른 이메일 형식이 아닙니다.")
        @Size(max = 255, message = "이메일은 255자 이하로 입력해주세요.")
        String email,

        @Schema(description = "비밀번호 (영문+숫자 8~20자)", example = "remap1234")
        @NotBlank(message = "비밀번호를 입력해주세요.")
        @Size(min = 8, max = 20, message = "비밀번호는 8자 이상 20자 이하로 입력해주세요.")
        @Pattern(
                regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$",
                message = "비밀번호는 영문과 숫자를 모두 포함해야 합니다.")
        String password,

        @Schema(description = "비밀번호 확인", example = "remap1234")
        @JsonProperty("password_confirm")
        @NotBlank(message = "비밀번호 확인을 입력해주세요.")
        String passwordConfirm) {

    /** 비밀번호와 비밀번호 확인이 일치하는지 검사한다. */
    public boolean isPasswordMatched() {
        return password != null && password.equals(passwordConfirm);
    }
}
