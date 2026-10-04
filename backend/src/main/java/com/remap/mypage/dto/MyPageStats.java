package com.remap.mypage.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import io.swagger.v3.oas.annotations.media.Schema;

/** 마이페이지 숫자 모음. */
@Schema(description = "마이페이지 통계")
public record MyPageStats(
        @Schema(description = "작성한 리뷰 수", example = "3") @JsonProperty("review_count") long reviewCount,
        @Schema(description = "저장한 맛집 수 (여러 지도에 담긴 같은 맛집은 1개)", example = "5")
                @JsonProperty("saved_restaurant_count")
                long savedRestaurantCount,
        @Schema(description = "참여한 모임 수 (주최한 모임 포함)", example = "2") @JsonProperty("meet_count")
                long meetCount,
        @Schema(description = "작성한 게시글 수", example = "1") @JsonProperty("board_count") long boardCount,
        @Schema(description = "팔로워 수", example = "4") @JsonProperty("follower_count") long followerCount,
        @Schema(description = "팔로잉 수", example = "2") @JsonProperty("following_count")
                long followingCount) {}
