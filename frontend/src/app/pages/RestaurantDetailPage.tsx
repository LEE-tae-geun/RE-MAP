import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import {
  MapPin,
  Phone,
  Clock,
  Wallet,
  Star,
  Bookmark,
  ArrowLeft,
  Share2,
} from 'lucide-react';
import { getRestaurant, RestaurantSummary } from '../api/restaurant';
import { useSavedRestaurants } from '../hooks/useSavedRestaurants';
import { ApiError } from '../api/client';
import { ReviewSection } from '../components/ReviewSection';

/**
 * 맛집 상세보기.
 *
 * 목록/지도의 상세보기 버튼에서 /restaurants/{id} 로 들어온다.
 * 소개, 전화번호, 영업시간, 가격대는 값이 없으면 해당 줄을 그리지 않는다.
 */
export function RestaurantDetailPage() {
  const { restaurantId } = useParams();
  const navigate = useNavigate();

  const [restaurant, setRestaurant] = useState<RestaurantSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const { savedIds, toggleSave, pendingId } = useSavedRestaurants();
  const [saveMessage, setSaveMessage] = useState('');

  const numericId = Number(restaurantId);

  /** 맛집 정보를 불러온다. 리뷰가 바뀌면 평점이 달라지므로 다시 호출한다. */
  const loadRestaurant = useCallback(
    (withSpinner = true) => {
      if (!Number.isFinite(numericId)) {
        setLoadError('잘못된 주소입니다.');
        setLoading(false);
        return Promise.resolve();
      }

      if (withSpinner) setLoading(true);

      return getRestaurant(numericId)
        .then((data) => setRestaurant(data))
        .catch((error) => {
          setLoadError(
            error instanceof ApiError ? error.message : '맛집 정보를 불러오지 못했습니다.',
          );
        })
        .finally(() => setLoading(false));
    },
    [numericId],
  );

  useEffect(() => {
    loadRestaurant();
  }, [loadRestaurant]);

  if (loading) {
    return (
      <main className="max-w-5xl mx-auto px-6 py-12">
        <p className="text-gray-500 dark:text-gray-400">맛집 정보를 불러오는 중입니다...</p>
      </main>
    );
  }

  if (loadError || !restaurant) {
    return (
      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center shadow-sm border border-gray-100 dark:border-gray-700">
          <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            {loadError || '맛집 정보를 찾을 수 없습니다.'}
          </p>
          <Link
            to="/map"
            className="inline-block bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 px-6 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all"
          >
            맛집 둘러보기
          </Link>
        </div>
      </main>
    );
  }

  const saved = savedIds.has(restaurant.id);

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

      <div className="bg-white dark:bg-gray-800 rounded-3xl overflow-hidden shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
        {/* 대표 이미지 */}
        <div className="relative h-64 md:h-80">
          {restaurant.image_url ? (
            <img
              src={restaurant.image_url}
              alt={restaurant.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center">
              <span className="text-white text-6xl font-bold opacity-90">
                {restaurant.name.charAt(0)}
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />

          <div className="absolute bottom-6 left-6 right-6">
            <span className="inline-block bg-white/95 dark:bg-gray-900/90 text-orange-700 dark:text-orange-400 px-3 py-1 rounded-full text-xs font-semibold mb-2">
              {restaurant.category}
            </span>
            <h1 className="text-3xl font-bold text-white">{restaurant.name}</h1>
          </div>
        </div>

        <div className="p-6 md:p-8">
          {/* 평점 + 동작 버튼 */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2">
              <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
              <span className="text-xl font-bold text-gray-900 dark:text-white">
                {restaurant.avg_rating.toFixed(1)}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                리뷰 {restaurant.review_count}개
              </span>
            </div>

            <div className="flex gap-2">
              <button
                onClick={async () => {
                  const message = await toggleSave(restaurant.id);
                  setSaveMessage(message ?? '');
                }}
                disabled={pendingId === restaurant.id}
                className={`flex items-center gap-2 rounded-xl py-2.5 px-5 text-sm font-semibold transition-all disabled:opacity-60 ${
                  saved
                    ? 'bg-orange-500 text-white'
                    : 'bg-orange-50 dark:bg-gray-700 text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-gray-600'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                {saved ? '저장됨' : '내 맛집에 저장'}
              </button>
              <button className="w-10 h-10 flex items-center justify-center rounded-xl border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-500 transition-colors">
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 소개 */}
          {restaurant.description && (
            <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-8">
              {restaurant.description}
            </p>
          )}

          {/* 기본 정보 */}
          <div className="border-t border-gray-100 dark:border-gray-700 pt-6 space-y-4">
            <h2 className="font-bold text-gray-900 dark:text-white mb-2">기본 정보</h2>

            <InfoRow icon={<MapPin className="w-5 h-5 text-orange-500" />} label="주소">
              {restaurant.address}
            </InfoRow>

            {restaurant.phone && (
              <InfoRow icon={<Phone className="w-5 h-5 text-orange-500" />} label="전화번호">
                <a href={`tel:${restaurant.phone}`} className="hover:text-orange-600">
                  {restaurant.phone}
                </a>
              </InfoRow>
            )}

            {restaurant.open_hours && (
              <InfoRow icon={<Clock className="w-5 h-5 text-orange-500" />} label="영업시간">
                {restaurant.open_hours}
              </InfoRow>
            )}

            {restaurant.price_range && (
              <InfoRow icon={<Wallet className="w-5 h-5 text-orange-500" />} label="가격대">
                {restaurant.price_range}
              </InfoRow>
            )}

            {/* 카카오맵에서 확인된 맛집만 링크가 있다. (샘플 데이터는 없음) */}
            {restaurant.kakao_place_url && (
              <a
                href={restaurant.kakao_place_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-sm font-medium text-orange-600 dark:text-orange-400 hover:underline"
              >
                카카오맵에서 보기 ↗
              </a>
            )}
          </div>

          {/* 위치 */}
          <div className="border-t border-gray-100 dark:border-gray-700 mt-6 pt-6">
            <h2 className="font-bold text-gray-900 dark:text-white mb-3">위치</h2>
            <div className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
              <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0 text-orange-500" />
              <span>{restaurant.address}</span>
            </div>
            <Link
              to="/map"
              className="inline-block mt-3 text-sm font-medium text-orange-600 dark:text-orange-400 hover:text-orange-700"
            >
              지도에서 보기 →
            </Link>
          </div>

          {/* 리뷰 */}
          <ReviewSection
            restaurantId={restaurant.id}
            onReviewChanged={() => loadRestaurant(false)}
          />
        </div>
      </div>
    </main>
  );
}

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-9 h-9 bg-orange-50 dark:bg-orange-900/30 rounded-lg flex items-center justify-center flex-shrink-0">
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">{label}</p>
        <p className="text-sm text-gray-800 dark:text-gray-200">{children}</p>
      </div>
    </div>
  );
}
