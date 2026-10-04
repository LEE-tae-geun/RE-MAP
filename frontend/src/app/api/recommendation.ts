/**
 * AI 맞춤 맛집 추천 API.
 *
 * 로그인이 필요하다. 추천 결과의 맛집은 모두 RE:MAP DB 에 있는 실제 맛집이다.
 * analyzed_by 가 RULE 이면 AI 없이(또는 AI 실패 시) 규칙 기반으로 고른 것이다.
 */

import { apiRequest } from './client';
import type { RestaurantSummary } from './restaurant';

export interface SearchCriteria {
  category: string | null;
  location: string | null;
  keywords: string[];
  mood: string | null;
  companion: string | null;
  price_level: string | null;
  extras: string[];
}

export interface RecommendedRestaurant {
  restaurant: RestaurantSummary;
  reason: string;
}

export interface RecommendationResult {
  criteria: SearchCriteria;
  recommendations: RecommendedRestaurant[];
  analyzed_by: 'AI' | 'RULE';
  message: string;
}

export function recommendRestaurants(prompt: string): Promise<RecommendationResult> {
  return apiRequest<RecommendationResult>('/recommendations', {
    method: 'POST',
    body: { prompt },
    auth: true,
  });
}

/** 화면에 보여줄 조건 칩. 값이 있는 것만 모은다. */
export function criteriaChips(c: SearchCriteria): string[] {
  return [
    c.category,
    c.location,
    ...c.keywords,
    c.mood,
    c.companion && `${c.companion}와(과)`,
    c.price_level && `가격 ${c.price_level}`,
    ...c.extras,
  ].filter((v): v is string => Boolean(v));
}
