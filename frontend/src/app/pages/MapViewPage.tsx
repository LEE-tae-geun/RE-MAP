import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import { MapPin, Globe, Lock, User, ArrowLeft, Bookmark } from 'lucide-react';
import { KakaoMap } from '../components/KakaoMap';
import { FollowButton } from '../components/FollowButton';
import { useAuth } from '../contexts/AuthContext';
import { useSavedRestaurants } from '../hooks/useSavedRestaurants';
import { ApiError } from '../api/client';
import { getMapDetail, MapDetail } from '../api/map';

/**
 * 지도 보기.
 *
 * 공개 지도라면 누구나, 비공개 지도라면 소유자만 볼 수 있다.
 * 권한 판단은 서버가 하며, 화면은 서버가 돌려준 결과(403/404)를 그대로 안내한다.
 *
 * 내 지도를 편집하려면 '내 맛집' 화면을 쓴다. 여기서는 읽기 전용이다.
 *
 * 넓은 화면에서는 왼쪽에 큰 지도(스크롤해도 고정), 오른쪽에 담긴 맛집 목록을 둔다.
 * 마커를 누르면 목록에서 그 맛집이 강조되고 그 위치로 스크롤된다. 좁은 화면에서는 지도 아래에 목록이 온다.
 */
export function MapViewPage() {
  const { mapId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [detail, setDetail] = useState<MapDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const { savedIds, toggleSave, pendingId } = useSavedRestaurants();
  const [saveMessage, setSaveMessage] = useState('');

  /** 마커를 눌러 강조 중인 맛집 */
  const [activeId, setActiveId] = useState<number | null>(null);
  const itemRefs = useRef(new Map<number, HTMLLIElement>());

  // 지도에 넘길 좌표 목록. 매 렌더마다 새로 만들면 지도가 범위를 다시 맞춰 확대/이동이 풀리므로
  // 맛집 목록이 바뀔 때만 새로 만든다.
  const places = useMemo(
    () =>
      detail?.restaurants.map((r) => ({
        id: r.id,
        name: r.name,
        latitude: r.latitude,
        longitude: r.longitude,
      })) ?? [],
    [detail],
  );

  // 마커를 누르면 목록에서 그 맛집을 강조하고 보이는 곳으로 스크롤한다.
  const handleMarkerClick = useCallback((id: number) => {
    setActiveId(id);
    itemRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  useEffect(() => {
    const id = Number(mapId);

    if (!Number.isFinite(id)) {
      setLoadError('잘못된 주소입니다.');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    getMapDetail(id)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((error) => {
        if (cancelled) return;
        // 비공개 지도는 403, 없는 지도는 404 가 오며 메시지를 그대로 보여준다.
        setLoadError(
          error instanceof ApiError ? error.message : '지도를 불러오지 못했습니다.',
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [mapId]);

  if (loading) {
    return (
      <main className="max-w-5xl mx-auto px-6 py-12">
        <p className="text-gray-500 dark:text-gray-400">지도를 불러오는 중입니다...</p>
      </main>
    );
  }

  if (loadError || !detail) {
    return (
      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
          <Lock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            {loadError || '지도를 찾을 수 없습니다.'}
          </p>
          <Link
            to="/maps"
            className="inline-block bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 px-6 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all"
          >
            공개 지도 둘러보기
          </Link>
        </div>
      </main>
    );
  }

  const isMine = user?.id === detail.map.owner_id;

  // 지도를 넓게 보여주려고 이 화면만 페이지 폭 제한(max-w-7xl)을 두지 않는다.
  return (
    <main className="w-full px-6 py-8">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        뒤로
      </button>

      {saveMessage && (
        <div className="mb-6 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {saveMessage}
        </div>
      )}

      {/* 지도 정보 */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                detail.map.is_public
                  ? 'bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
              }`}
            >
              {detail.map.is_public ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              {detail.map.is_public ? '공개' : '비공개'}
            </span>
            {isMine && (
              <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">내 지도</span>
            )}
          </div>

          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {detail.map.title}
          </h1>

          <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
            <User className="w-4 h-4" />
            <Link to={`/users/${detail.map.owner_id}`} className="hover:text-orange-600">
              {detail.map.owner_name}
            </Link>
            <FollowButton userId={detail.map.owner_id} className="ml-1" />
            <span className="mx-1">·</span>
            <span>맛집 {detail.restaurants.length}곳</span>
          </div>
        </div>

        {isMine && (
          <Link
            to="/my-map"
            className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl py-2 px-4 text-sm font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            내 맛집에서 편집
          </Link>
        )}
      </div>

      {/* 왼쪽: 큰 지도 (스크롤해도 고정) / 오른쪽: 담긴 맛집 목록 */}
      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
        <div className="lg:sticky lg:top-24">
          <KakaoMap
            places={places}
            height="min(72vh, 760px)"
            onPlaceClick={handleMarkerClick}
          />
          <p className="text-xs text-gray-400 mt-2">마커를 누르면 오른쪽 목록에서 해당 맛집을 찾아 보여줍니다.</p>
        </div>

        <section className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 transition-colors">
          <h2 className="font-bold text-gray-900 dark:text-white px-5 pt-5 pb-3">
            담긴 맛집 <span className="text-gray-400 font-normal">{detail.restaurants.length}</span>
          </h2>

          {detail.restaurants.length === 0 ? (
            <div className="px-5 pb-10 pt-4 text-center">
              <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500 dark:text-gray-400">이 지도에는 아직 맛집이 없습니다.</p>
            </div>
          ) : (
            // 넓은 화면에서는 지도 높이에 맞춰 목록만 따로 스크롤된다.
            <ul className="px-3 pb-3 space-y-2 lg:max-h-[calc(min(72vh,760px)-3.5rem)] lg:overflow-y-auto">
              {detail.restaurants.map((restaurant) => {
                const active = activeId === restaurant.id;
                return (
                  <li
                    key={restaurant.id}
                    ref={(el) => {
                      if (el) itemRefs.current.set(restaurant.id, el);
                      else itemRefs.current.delete(restaurant.id);
                    }}
                    className={`rounded-xl border p-3 flex items-center gap-3 transition-colors ${
                      active
                        ? 'border-orange-400 bg-orange-50/70 dark:bg-orange-900/20'
                        : 'border-gray-100 dark:border-gray-700'
                    }`}
                  >
                    {restaurant.image_url ? (
                      <img
                        src={restaurant.image_url}
                        alt={restaurant.name}
                        className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-lg font-bold opacity-90">
                          {restaurant.name.charAt(0)}
                        </span>
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <button
                        onClick={() => navigate(`/restaurants/${restaurant.id}`)}
                        className="font-semibold text-gray-900 dark:text-white hover:text-orange-600 dark:hover:text-orange-400 transition-colors truncate block text-left max-w-full"
                      >
                        {restaurant.name}
                      </button>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {restaurant.category} · {restaurant.address}
                      </p>
                    </div>

                    {/* 남의 지도에서 마음에 드는 맛집을 내 지도로 담을 수 있다. */}
                    <button
                      onClick={async () => {
                        const message = await toggleSave(restaurant.id);
                        setSaveMessage(message ?? '');
                      }}
                      disabled={pendingId === restaurant.id}
                      title={savedIds.has(restaurant.id) ? '저장 취소' : '내 맛집에 저장'}
                      className={`w-9 h-9 flex items-center justify-center rounded-xl transition-colors flex-shrink-0 disabled:opacity-60 ${
                        savedIds.has(restaurant.id)
                          ? 'bg-orange-500 text-white'
                          : 'bg-orange-50 dark:bg-gray-700 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-gray-600'
                      }`}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${savedIds.has(restaurant.id) ? 'fill-current' : ''}`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
