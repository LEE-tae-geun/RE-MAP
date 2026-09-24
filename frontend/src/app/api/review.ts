/**
 * 리뷰 API.
 *
 * 작성/수정/삭제는 로그인이 필요하고, 맛집별 리뷰 목록은 로그인 없이 볼 수 있다.
 * 리뷰가 바뀌면 서버가 맛집의 평점 평균을 다시 계산하므로,
 * 화면에서는 리뷰 작업 후 맛집 정보도 함께 새로 불러와야 한다.
 */

import { apiRequest } from './client';
import type { PageResult } from './restaurant';

export interface Review {
  id: number;
  user_id: number;
  user_name: string;
  restaurant_id: number;
  restaurant_name: string;
  rating: number;
  content: string;
  created_at: string;
}

export interface ReviewInput {
  rating: number;
  content: string;
}

interface PageParams {
  page?: number;
  size?: number;
}

function toQueryString(params: PageParams): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    search.append(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : '';
}

/** 특정 맛집의 리뷰 목록. 로그인 없이 호출할 수 있다. */
export function getRestaurantReviews(
  restaurantId: number,
  params: PageParams = {},
): Promise<PageResult<Review>> {
  return apiRequest<PageResult<Review>>(
    `/restaurants/${restaurantId}/reviews${toQueryString(params)}`,
  );
}

/** 내가 쓴 리뷰 목록. */
export function getMyReviews(params: PageParams = {}): Promise<PageResult<Review>> {
  return apiRequest<PageResult<Review>>(`/reviews/me${toQueryString(params)}`, { auth: true });
}

/** 리뷰 작성. */
export function createReview(restaurantId: number, input: ReviewInput): Promise<Review> {
  return apiRequest<Review>(`/restaurants/${restaurantId}/reviews`, {
    method: 'POST',
    body: input,
    auth: true,
  });
}

/** 리뷰 수정. 본인이 쓴 리뷰만 가능하다. */
export function updateReview(reviewId: number, input: ReviewInput): Promise<Review> {
  return apiRequest<Review>(`/reviews/${reviewId}`, {
    method: 'PUT',
    body: input,
    auth: true,
  });
}

/** 리뷰 삭제. 본인이 쓴 리뷰만 가능하다. */
export function deleteReview(reviewId: number): Promise<void> {
  return apiRequest<void>(`/reviews/${reviewId}`, {
    method: 'DELETE',
    auth: true,
  });
}
