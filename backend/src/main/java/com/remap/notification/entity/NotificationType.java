package com.remap.notification.entity;

/** 알림 종류. 알림 설정에서 종류별로 켜고 끈다. */
public enum NotificationType {
    /** 내 블로그 글에 댓글이 달림 */
    COMMENT,
    /** 내가 주최한 모임에 누가 참여함 */
    MEET_JOIN,
    /** 누가 나를 팔로우함 */
    FOLLOW
}
