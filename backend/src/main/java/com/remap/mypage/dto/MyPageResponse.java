package com.remap.mypage.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.remap.user.dto.UserInfoResponse;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/**
 * 마이페이지 요약 응답.
 *
 * <p>화면 상단(프로필, 숫자, 최근 활동)을 요청 한 번으로 그린다. 작성한 리뷰, 저장한 맛집, 참여한 모임의 전체 목록은 양이 많을 수
 * 있어 이미 있는 페이지 단위 API 를 쓴다.
 *
 * <ul>
 *   <li>작성한 리뷰: GET /api/reviews/me
 *   <li>저장한 맛집: GET /api/maps/me/restaurants
 *   <li>참여한 모임: GET /api/meets/me
 *   <li>작성한 게시글: GET /api/boards/me
 * </ul>
 */
@Schema(description = "마이페이지 요약")
public record MyPageResponse(
        @Schema(description = "프로필 (본명이 닉네임 역할)") UserInfoResponse profile,
        @Schema(description = "숫자 모음") MyPageStats stats,
        @Schema(description = "최근 활동 (최신순, 최대 10건)") @JsonProperty("recent_activities")
                List<ActivityResponse> recentActivities) {}
