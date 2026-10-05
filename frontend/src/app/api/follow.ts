/**
 * 팔로우 API.
 *
 * 팔로우/언팔로우는 로그인이 필요하고, 팔로워/팔로잉 목록과 수는 누구나 볼 수 있다.
 * 팔로우 하는 사람은 항상 로그인한 본인이다.
 */

import { apiRequest } from './client';
import type { PageResult } from './restaurant';

export interface FollowStats {
  user_id: number;
  user_name: string;
  profile_image: string | null;
  follower_count: number;
  following_count: number;
  /** 보는 사람이 이 회원을 팔로우 중인지 */
  is_following: boolean;
  /** 보는 사람 본인인지 */
  is_me: boolean;
  /** 이 회원이 보는 사람을 팔로우 중인지. is_following 과 둘 다 true 면 맞팔로우 */
  follows_me: boolean;
}

export interface FollowUser {
  user_id: number;
  user_name: string;
  profile_image: string | null;
  /** 보는 사람이 이 사람을 팔로우 중인지 */
  is_following: boolean;
  followed_at: string;
  /** 이 사람이 보는 사람을 팔로우 중인지. is_following 과 둘 다 true 면 맞팔로우 */
  follows_me: boolean;
}

export function getFollowStats(userId: number): Promise<FollowStats> {
  return apiRequest<FollowStats>(`/users/${userId}/follow-stats`, { auth: true });
}

export function follow(userId: number): Promise<FollowStats> {
  return apiRequest<FollowStats>(`/users/${userId}/follow`, { method: 'POST', auth: true });
}

export function unfollow(userId: number): Promise<FollowStats> {
  return apiRequest<FollowStats>(`/users/${userId}/follow`, { method: 'DELETE', auth: true });
}

export function getFollowers(
  userId: number,
  params: { page?: number; size?: number } = {},
): Promise<PageResult<FollowUser>> {
  const query = new URLSearchParams({
    page: String(params.page ?? 0),
    size: String(params.size ?? 20),
  });
  return apiRequest<PageResult<FollowUser>>(`/users/${userId}/followers?${query}`, { auth: true });
}

export function getFollowings(
  userId: number,
  params: { page?: number; size?: number } = {},
): Promise<PageResult<FollowUser>> {
  const query = new URLSearchParams({
    page: String(params.page ?? 0),
    size: String(params.size ?? 20),
  });
  return apiRequest<PageResult<FollowUser>>(`/users/${userId}/followings?${query}`, { auth: true });
}
