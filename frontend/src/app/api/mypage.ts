/**
 * 마이페이지 API.
 *
 * 프로필, 숫자, 최근 활동을 한 번에 받는다. 로그인한 본인 것만 조회된다.
 * 리뷰/저장 맛집/모임/게시글 전체 목록은 각 기능의 /me API 를 쓴다.
 */

import { apiRequest } from './client';
import type { MyInfo } from './auth';

export type ActivityType = 'REVIEW' | 'BOARD' | 'COMMENT' | 'MEET_HOST' | 'MEET_JOIN' | 'FOLLOW';

export interface Activity {
  type: ActivityType;
  /** REVIEW: 맛집, BOARD/COMMENT: 게시글, MEET_*: 모임, FOLLOW: 회원 */
  target_id: number;
  title: string;
  summary: string | null;
  created_at: string;
}

export interface MyPageStats {
  review_count: number;
  saved_restaurant_count: number;
  meet_count: number;
  board_count: number;
  follower_count: number;
  following_count: number;
}

export interface MyPageSummary {
  profile: MyInfo;
  stats: MyPageStats;
  recent_activities: Activity[];
}

export function getMyPage(): Promise<MyPageSummary> {
  return apiRequest<MyPageSummary>('/mypage', { auth: true });
}

/** 활동 종류별 문구와 이동할 주소. */
export function describeActivity(activity: Activity): { text: string; link: string } {
  switch (activity.type) {
    case 'REVIEW':
      return { text: '에 리뷰를 작성했습니다.', link: `/restaurants/${activity.target_id}` };
    case 'BOARD':
      return { text: ' 글을 작성했습니다.', link: `/blog/${activity.target_id}` };
    case 'COMMENT':
      return { text: ' 글에 댓글을 남겼습니다.', link: `/blog/${activity.target_id}` };
    case 'MEET_HOST':
      return { text: ' 모임을 만들었습니다.', link: `/meetups/${activity.target_id}` };
    case 'MEET_JOIN':
      return { text: ' 모임에 참여했습니다.', link: `/meetups/${activity.target_id}` };
    case 'FOLLOW':
      return { text: '님을 팔로우했습니다.', link: `/users/${activity.target_id}` };
  }
}
