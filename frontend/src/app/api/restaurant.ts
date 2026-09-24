/**
 * 맛집 탐색 API.
 *
 * 백엔드 RestaurantResponse / PageResponse 와 필드명을 그대로 맞춘다.
 *
 * 주의: 현재 restaurant 테이블에는 상호명, 카테고리, 주소, 위경도만 있다.
 * 화면이 쓰던 평점, 리뷰수, 설명, 이미지, 가격대는 DB 에 컬럼이 없어 내려오지 않는다.
 */

import { apiRequest } from './client';

export interface RestaurantSummary {
  id: number;
  name: string;
  category: string;
  address: string;
  latitude: number;
  longitude: number;
  created_at: string;

  /* 상세 정보. 등록할 때 비워 둘 수 있어 값이 없을 수 있다. */
  description: string | null;
  phone: string | null;
  open_hours: string | null;
  price_range: string | null;
  image_url: string | null;
  /** 리뷰 기능이 없어 현재는 샘플 값이다. */
  avg_rating: number;
  review_count: number;
}

export interface PageResult<T> {
  content: T[];
  page: number;
  size: number;
  total_elements: number;
  total_pages: number;
  first: boolean;
  last: boolean;
}

export interface RestaurantSearchParams {
  /** 상호명 부분 일치 */
  name?: string;
  /** 지역 (주소 부분 일치) */
  region?: string;
  /** 카테고리 완전 일치 */
  category?: string;
  /** 위치 기반 검색. latitude 와 longitude 는 함께 보내야 한다. */
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  page?: number;
  size?: number;
  /** 예: 'name,asc' / 'createdAt,desc'. id, name, category, createdAt 만 가능하다. */
  sort?: string;
}

function toQueryString(params: RestaurantSearchParams): string {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    search.append(key, String(value));
  });

  const query = search.toString();
  return query ? `?${query}` : '';
}

/** 맛집 검색. 조건을 주지 않으면 전체 목록을 페이지 단위로 가져온다. */
export function searchRestaurants(
  params: RestaurantSearchParams = {},
): Promise<PageResult<RestaurantSummary>> {
  return apiRequest<PageResult<RestaurantSummary>>(`/restaurants${toQueryString(params)}`);
}

/** 맛집 상세 조회. */
export function getRestaurant(restaurantId: number): Promise<RestaurantSummary> {
  return apiRequest<RestaurantSummary>(`/restaurants/${restaurantId}`);
}

/**
 * 내 지도에 저장한 맛집 목록. 로그인이 필요하다.
 *
 * 저장한 날짜나 방문 여부는 map_restaurant 테이블에 컬럼이 없어 내려오지 않는다.
 */
export function getMySavedRestaurants(
  params: { page?: number; size?: number } = {},
): Promise<PageResult<RestaurantSummary>> {
  return apiRequest<PageResult<RestaurantSummary>>(
    `/maps/me/restaurants${toQueryString(params)}`,
    { auth: true },
  );
}

/** 내가 저장한 맛집 id 목록. 저장 버튼을 켜고 끄는 데 쓴다. */
export function getMySavedRestaurantIds(): Promise<number[]> {
  return apiRequest<number[]>('/maps/me/restaurants/ids', { auth: true });
}

/** 맛집을 내 지도에 저장한다. 이미 저장했으면 409 가 온다. */
export function saveRestaurant(restaurantId: number): Promise<void> {
  return apiRequest<void>(`/maps/me/restaurants/${restaurantId}`, {
    method: 'POST',
    auth: true,
  });
}

/** 내 지도에서 맛집을 뺀다. 저장한 적이 없으면 404 가 온다. */
export function unsaveRestaurant(restaurantId: number): Promise<void> {
  return apiRequest<void>(`/maps/me/restaurants/${restaurantId}`, {
    method: 'DELETE',
    auth: true,
  });
}
