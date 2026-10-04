package com.remap.meet.dto;

/**
 * 화면에 보여줄 모집 상태.
 *
 * <p>DB 에는 is_recruiting 만 있고, 만날 시간이 지났는지와 합쳐서 계산한다.
 */
public enum MeetStatus {
    /** 진행 중. 주최자가 마감하지 않았고 만날 시간도 남아 있다. */
    RECRUITING,
    /** 모집 마감. 주최자가 마감했거나 만날 시간이 지났다. */
    CLOSED
}
