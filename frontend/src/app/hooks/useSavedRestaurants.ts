import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../api/client';
import {
  getMySavedRestaurantIds,
  saveRestaurant,
  unsaveRestaurant,
} from '../api/restaurant';

/**
 * 맛집 저장 상태를 관리한다.
 *
 * 여러 화면(홈, 맛집지도, 내 맛집)에서 같은 저장 버튼을 쓰기 때문에
 * 저장한 맛집 id 목록과 토글 동작을 한곳에 모아 둔다.
 */
export function useSavedRestaurants() {
  const { isAuthenticated, initializing } = useAuth();
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [pendingId, setPendingId] = useState<number | null>(null);

  useEffect(() => {
    if (initializing) return;

    if (!isAuthenticated) {
      setSavedIds(new Set());
      return;
    }

    let cancelled = false;

    getMySavedRestaurantIds()
      .then((ids) => {
        if (!cancelled) setSavedIds(new Set(ids));
      })
      .catch(() => {
        // 저장 목록을 못 불러와도 화면은 그대로 보여준다.
        if (!cancelled) setSavedIds(new Set());
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, initializing]);

  /**
   * 저장 버튼을 눌렀을 때의 처리.
   *
   * @returns 처리 결과 메시지. 로그인이 필요하면 안내 문구를 돌려준다.
   */
  const toggleSave = useCallback(
    async (restaurantId: number): Promise<string | null> => {
      if (!isAuthenticated) {
        return '맛집을 저장하려면 로그인이 필요합니다.';
      }

      const alreadySaved = savedIds.has(restaurantId);
      setPendingId(restaurantId);

      try {
        if (alreadySaved) {
          await unsaveRestaurant(restaurantId);
          setSavedIds((prev) => {
            const next = new Set(prev);
            next.delete(restaurantId);
            return next;
          });
        } else {
          await saveRestaurant(restaurantId);
          setSavedIds((prev) => new Set(prev).add(restaurantId));
        }
        return null;
      } catch (error) {
        // 다른 탭에서 먼저 저장/삭제한 경우처럼 화면 상태가 서버와 어긋났을 때는
        // 서버 쪽 상태에 맞춰 버튼만 정리하고 오류로 보지 않는다.
        if (error instanceof ApiError && error.status === 409) {
          setSavedIds((prev) => new Set(prev).add(restaurantId));
          return null;
        }
        if (error instanceof ApiError && error.status === 404 && alreadySaved) {
          setSavedIds((prev) => {
            const next = new Set(prev);
            next.delete(restaurantId);
            return next;
          });
          return null;
        }
        return error instanceof ApiError ? error.message : '처리 중 오류가 발생했습니다.';
      } finally {
        setPendingId(null);
      }
    },
    [isAuthenticated, savedIds],
  );

  return { savedIds, toggleSave, pendingId };
}
