/**
 * 메인 화면 API. 로그인 없이 호출할 수 있다.
 */

import { apiRequest } from './client';

export interface HomeSummary {
  restaurant_count: number;
  user_count: number;
  review_count: number;
  /** 카테고리 이름 -> 맛집 수 */
  category_counts: Record<string, number>;
}

export function getHomeSummary(): Promise<HomeSummary> {
  return apiRequest<HomeSummary>('/home/summary');
}
