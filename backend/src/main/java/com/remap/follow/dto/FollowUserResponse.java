package com.remap.follow.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.user.entity.User;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDateTime;

/** 팔로워/팔로잉 목록의 한 사람. 이메일 등 개인정보는 내려주지 않는다. */
@Schema(description = "팔로우 목록 항목")
public record FollowUserResponse(
        @Schema(description = "회원 고유번호", example = "2") @JsonProperty("user_id") Long userId,
        @Schema(description = "회원 이름", example = "이서연") @JsonProperty("user_name") String userName,
        @Schema(description = "프로필 이미지 주소") @JsonProperty("profile_image") String profileImage,
        @Schema(description = "보는 사람이 이 사람을 팔로우 중인지. 로그인하지 않았으면 false")
                @JsonProperty("is_following")
                boolean isFollowing,
        @Schema(description = "팔로우한 시간") @JsonProperty("followed_at") LocalDateTime followedAt,
        @Schema(description = "이 사람이 보는 사람을 팔로우 중인지. is_following 과 둘 다 true 면 맞팔로우")
                @JsonProperty("follows_me")
                boolean followsMe) {

    public static FollowUserResponse of(
            User user, boolean isFollowing, boolean followsMe, LocalDateTime followedAt) {
        return new FollowUserResponse(
                user.getId(),
                user.getUserName(),
                user.getProfileImage(),
                isFollowing,
                followedAt,
                followsMe);
    }
}
