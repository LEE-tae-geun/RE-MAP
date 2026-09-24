package com.remap.user.dto;

import com.remap.user.entity.User;
import io.swagger.v3.oas.annotations.media.Schema;

/**
 * 로그인 응답 DTO.
 *
 * <p>비밀번호는 어떤 경우에도 응답에 포함하지 않는다.
 *
 * <p>필드명은 login_prompt.md 에 지정된 형식(accessToken, userId, userName)을 그대로 따른다. 회원가입 응답은 snake_case
 * (user_name) 를 쓰고 있어 표기 방식이 다르다는 점에 유의한다.
 */
@Schema(description = "로그인 응답")
public record LoginResponse(
        @Schema(description = "발급된 Access Token") String accessToken,
        @Schema(description = "사용자 고유번호", example = "1") Long userId,
        @Schema(description = "본명", example = "김민준") String userName) {

    public static LoginResponse of(String accessToken, User user) {
        return new LoginResponse(accessToken, user.getId(), user.getUserName());
    }
}
