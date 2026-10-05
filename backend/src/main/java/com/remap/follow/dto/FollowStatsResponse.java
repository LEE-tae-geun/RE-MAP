package com.remap.follow.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;

/** 회원의 공개 프로필과 팔로우 현황. 다른 사람의 프로필 화면과 팔로우 버튼에 쓴다. */
@Schema(description = "팔로우 현황")
public record FollowStatsResponse(
        @Schema(description = "회원 고유번호", example = "2") @JsonProperty("user_id") Long userId,
        @Schema(description = "회원 이름", example = "이서연") @JsonProperty("user_name") String userName,
        @Schema(description = "프로필 이미지 주소") @JsonProperty("profile_image") String profileImage,
        @Schema(description = "팔로워 수", example = "3") @JsonProperty("follower_count") long followerCount,
        @Schema(description = "팔로잉 수", example = "1") @JsonProperty("following_count") long followingCount,
        @Schema(description = "보는 사람이 이 회원을 팔로우 중인지") @JsonProperty("is_following")
                boolean isFollowing,
        @Schema(description = "보는 사람 본인인지") @JsonProperty("is_me") boolean isMe,
        @Schema(description = "이 회원이 보는 사람을 팔로우 중인지. is_following 과 둘 다 true 면 맞팔로우")
                @JsonProperty("follows_me")
                boolean followsMe) {}
