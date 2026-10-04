/**
 * 밥친구 모임 API.
 *
 * 목록/상세/인원 확인은 로그인 없이 볼 수 있고,
 * 생성/참여/취소/수정/삭제/마감은 로그인이 필요하다.
 *
 * 정원은 주최자를 포함한 인원이다. 정원이 차도 자동으로 마감되지 않으며,
 * 주최자가 마감하거나 만날 시간이 지나면 status 가 CLOSED 가 된다.
 */

import { apiRequest } from './client';
import type { PageResult } from './restaurant';

/** RECRUITING: 진행 중, CLOSED: 모집 마감 */
export type MeetStatus = 'RECRUITING' | 'CLOSED';

export interface Meet {
  id: number;
  title: string;
  description: string;
  location: string;
  /** "2026-11-21T12:00:00" 형식. 시간대 없이 한국 시간이다. */
  meeting_at: string;
  max_participants: number;
  current_participants: number;
  remaining_seats: number;
  is_full: boolean;
  status: MeetStatus;
  /** 주최자가 정한 모집 여부. 만날 시간이 지났는지와는 별개다. */
  is_recruiting: boolean;
  is_past_deadline: boolean;
  host_id: number;
  host_name: string;
  /** 보는 사람이 참여 중인지. */
  joined: boolean;
  created_at: string;
}

export interface MeetParticipant {
  user_id: number;
  user_name: string;
  is_host: boolean;
  joined_at: string;
}

export interface MeetDetail {
  meet: Meet;
  participants: MeetParticipant[];
}

export interface MeetInput {
  title: string;
  description: string;
  location: string;
  meeting_at: string;
  max_participants: number;
}

export interface MeetSearchParams {
  status?: MeetStatus | 'ALL';
  keyword?: string;
  /** 시/도 (서울, 충남 ...). data/regions.ts 의 key */
  province?: string;
  /** 시/군/구 (천안시, 강남구 ...) */
  city?: string;
  page?: number;
  size?: number;
}

function toQueryString(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    search.append(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : '';
}

/** 모임 목록. 로그인했다면 토큰을 함께 보내 joined 값을 받는다. */
export function getMeets(params: MeetSearchParams = {}): Promise<PageResult<Meet>> {
  return apiRequest<PageResult<Meet>>(`/meets${toQueryString({ ...params })}`, { auth: true });
}

/** 내가 주최했거나 참여한 모임. */
export function getMyMeets(
  params: { page?: number; size?: number } = {},
): Promise<PageResult<Meet>> {
  return apiRequest<PageResult<Meet>>(`/meets/me${toQueryString(params)}`, { auth: true });
}

/** 모임 상세와 참여자 목록. */
export function getMeetDetail(meetId: number): Promise<MeetDetail> {
  return apiRequest<MeetDetail>(`/meets/${meetId}`, { auth: true });
}

export function createMeet(input: MeetInput): Promise<Meet> {
  return apiRequest<Meet>('/meets', { method: 'POST', body: input, auth: true });
}

export function updateMeet(meetId: number, input: MeetInput): Promise<Meet> {
  return apiRequest<Meet>(`/meets/${meetId}`, { method: 'PUT', body: input, auth: true });
}

export function deleteMeet(meetId: number): Promise<void> {
  return apiRequest<void>(`/meets/${meetId}`, { method: 'DELETE', auth: true });
}

export function joinMeet(meetId: number): Promise<Meet> {
  return apiRequest<Meet>(`/meets/${meetId}/participants`, { method: 'POST', auth: true });
}

export function leaveMeet(meetId: number): Promise<Meet> {
  return apiRequest<Meet>(`/meets/${meetId}/participants/me`, { method: 'DELETE', auth: true });
}

/** 주최자가 모집을 마감(false)하거나 다시 연다(true). */
export function changeMeetStatus(meetId: number, isRecruiting: boolean): Promise<Meet> {
  return apiRequest<Meet>(`/meets/${meetId}/status`, {
    method: 'PATCH',
    body: { is_recruiting: isRecruiting },
    auth: true,
  });
}

/* ------------------------------------------------------------------ */
/* 화면 표시용 도우미                                                     */
/* ------------------------------------------------------------------ */

/** "2026-11-21T12:00:00" -> "2026.11.21" */
export function formatMeetDate(meetingAt: string): string {
  return meetingAt.slice(0, 10).replace(/-/g, '.');
}

/** "2026-11-21T12:00:00" -> "12:00" */
export function formatMeetTime(meetingAt: string): string {
  return meetingAt.slice(11, 16);
}

/** 모임 카드에 쓸 상태 문구. */
export function meetStatusLabel(meet: Meet): string {
  if (meet.is_past_deadline) return '기한 종료';
  if (meet.status === 'CLOSED') return '모집 마감';
  if (meet.is_full) return '정원 마감';
  return '모집중';
}
