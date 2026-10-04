package com.remap.mypage.dto;

/**
 * 최근 활동 종류.
 *
 * <p>생성 시간이 기록되는 테이블만 활동으로 모은다. 맛집 저장(map_restaurant)은 저장 시간 컬럼이 없어 포함하지 않는다.
 */
public enum ActivityType {
    /** 리뷰 작성 */
    REVIEW,
    /** 게시글 작성 */
    BOARD,
    /** 댓글 작성 */
    COMMENT,
    /** 모임 개설 */
    MEET_HOST,
    /** 모임 참여 */
    MEET_JOIN,
    /** 다른 회원 팔로우 */
    FOLLOW
}
