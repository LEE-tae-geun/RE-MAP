import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import { MapPin, Globe, Lock, User, ArrowLeft, Bookmark } from 'lucide-react';
import { KakaoMap } from '../components/KakaoMap';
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

  const places = detail.restaurants.map((r) => ({
    id: r.id,
    name: r.name,
    latitude: r.latitude,
    longitude: r.longitude,
  }));

  return (
    <main className="max-w-5xl mx-auto px-6 py-8">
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

      <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100 dark:border-gray-700 mb-6 transition-colors">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                  detail.map.is_public
                    ? 'bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                }`}
              >
                {detail.map.is_public ? (
                  <Globe className="w-3 h-3" />
                ) : (
                  <Lock className="w-3 h-3" />
                )}
                {detail.map.is_public ? '공개' : '비공개'}
              </span>
              {isMine && (
                <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">
                  내 지도
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              {detail.map.title}
            </h1>

            <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400">
              <User className="w-4 h-4" />
              <span>{detail.map.owner_name}</span>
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

        <KakaoMap places={places} onPlaceClick={(id) => navigate(`/restaurants/${id}`)} />
      </div>

      <h2 className="font-bold text-gray-900 dark:text-white mb-4">담긴 맛집</h2>

      {detail.restaurants.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
          <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">이 지도에는 아직 맛집이 없습니다.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {detail.restaurants.map((restaurant) => (
            <li
              key={restaurant.id}
              className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 flex items-center gap-4 transition-colors"
            >
              {restaurant.image_url ? (
                <img
                  src={restaurant.image_url}
                  alt={restaurant.name}
                  className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-xl font-bold opacity-90">
                    {restaurant.name.charAt(0)}
                  </span>
                </div>
              )}

              <div className="flex-1 min-w-0">
                <button
                  onClick={() => navigate(`/restaurants/${restaurant.id}`)}
                  className="font-semibold text-gray-900 dark:text-white hover:text-orange-600 dark:hover:text-orange-400 transition-colors truncate block text-left"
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
                className={`w-10 h-10 flex items-center justify-center rounded-xl transition-colors flex-shrink-0 disabled:opacity-60 ${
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
          ))}
        </ul>
      )}
    </main>
  );
}
