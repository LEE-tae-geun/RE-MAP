package com.remap.user.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 프로필 수정 요청 DTO.
 *
 * <p>프로필 사진은 POST /api/uploads 로 먼저 올리고 받은 주소를 넣는다. 비우면(null 또는 "") 사진을 지운다.
 */
@Schema(description = "프로필 수정 요청")
public record ProfileUpdateRequest(
        @Schema(description = "이름", example = "김민준")
                @JsonProperty("user_name")
                @NotBlank(message = "이름을 입력해주세요.")
                @Size(max = 50, message = "이름은 50자 이하로 입력해주세요.")
                String userName,
        @Schema(description = "프로필 사진 주소. 비우면 사진을 지운다.", example = "/uploads/2026/10/3f2a....jpg")
                @JsonProperty("profile_image")
                @Size(max = 500, message = "사진 주소가 너무 깁니다.")
                String profileImage) {}
