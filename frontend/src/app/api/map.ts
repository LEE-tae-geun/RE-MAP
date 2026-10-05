/**
 * 나만의 맛집 지도 API.
 *
 * 지도 생성/수정/삭제와 맛집 추가/삭제는 소유자만 가능하고,
 * 지도 상세는 공개 지도라면 로그인 없이도 볼 수 있다.
 */

import { apiRequest } from './client';
import type { RestaurantSummary, PageResult } from './restaurant';

export interface MapSummary {
  id: number;
  title: string;
  is_public: boolean;
  owner_id: number;
  owner_name: string;
  restaurant_count: number;
  created_at: string;
}

export interface MapDetail {
  map: MapSummary;
  restaurants: RestaurantSummary[];
}

export interface MapInput {
  title: string;
  is_public: boolean;
}

/** 지도 생성. restaurant_ids 를 주면 만들면서 그 맛집들을 함께 담는다. (한 번에 처리) */
export function createMap(input: MapInput & { restaurant_ids?: number[] }): Promise<MapSummary> {
  return apiRequest<MapSummary>('/maps', { method: 'POST', body: input, auth: true });
}

/** 내 지도 목록. */
export function getMyMaps(): Promise<MapSummary[]> {
  return apiRequest<MapSummary[]>('/maps/me', { auth: true });
}

/**
 * 공개 지도 목록. 로그인 없이 볼 수 있다.
 *
 * 비공개 지도는 서버에서 조회 대상에서 제외되므로 목록에 섞이지 않는다.
 */
export function getPublicMaps(
  /** ownerId 를 주면 그 회원의 공개 지도만 (다른 사람 프로필 화면) */
  params: { ownerId?: number; page?: number; size?: number } = {},
): Promise<PageResult<MapSummary>> {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) search.append(key, String(value));
  });
  const query = search.toString();
  return apiRequest<PageResult<MapSummary>>(`/maps/public${query ? `?${query}` : ''}`);
}

/** 내가 팔로우하는 사람들의 공개 지도. 로그인이 필요하다. */
export function getFollowingMaps(
  params: { page?: number; size?: number } = {},
): Promise<PageResult<MapSummary>> {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) search.append(key, String(value));
  });
  const query = search.toString();
  return apiRequest<PageResult<MapSummary>>(`/maps/following${query ? `?${query}` : ''}`, { auth: true });
}

/** 지도 상세. 공개 지도는 로그인 없이도 볼 수 있다. */
export function getMapDetail(mapId: number): Promise<MapDetail> {
  return apiRequest<MapDetail>(`/maps/${mapId}`, { auth: true });
}

/** 지도 이름과 공개 여부 수정. */
export function updateMap(mapId: number, input: MapInput): Promise<MapSummary> {
  return apiRequest<MapSummary>(`/maps/${mapId}`, { method: 'PUT', body: input, auth: true });
}

/** 지도 삭제. 담긴 맛집 목록도 함께 지워진다. */
export function deleteMap(mapId: number): Promise<void> {
  return apiRequest<void>(`/maps/${mapId}`, { method: 'DELETE', auth: true });
}

/** 공개/비공개만 변경. */
export function changeMapVisibility(mapId: number, isPublic: boolean): Promise<MapSummary> {
  return apiRequest<MapSummary>(`/maps/${mapId}/visibility`, {
    method: 'PATCH',
    body: { is_public: isPublic },
    auth: true,
  });
}

/** 지도에 맛집 추가. 같은 맛집을 두 번 담으면 409 가 온다. */
export function addRestaurantToMap(mapId: number, restaurantId: number): Promise<void> {
  return apiRequest<void>(`/maps/${mapId}/restaurants/${restaurantId}`, {
    method: 'POST',
    auth: true,
  });
}

/** 지도에서 맛집 삭제. */
export function removeRestaurantFromMap(mapId: number, restaurantId: number): Promise<void> {
  return apiRequest<void>(`/maps/${mapId}/restaurants/${restaurantId}`, {
    method: 'DELETE',
    auth: true,
  });
}

export interface AddRestaurantsResult {
  map: MapSummary;
  /** 새로 담은 수 */
  added: number;
  /** 이미 담겨 있어 건너뛴 수 */
  already_included: number;
}

/** 지도에 맛집 여러 곳을 한 번에 담는다. 이미 담긴 곳은 건너뛴다. */
export function addRestaurantsToMap(mapId: number, restaurantIds: number[]): Promise<AddRestaurantsResult> {
  return apiRequest<AddRestaurantsResult>(`/maps/${mapId}/restaurants`, {
    method: 'POST',
    body: { restaurant_ids: restaurantIds },
    auth: true,
  });
}
