import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { SectionHeader } from './SectionHeader';
import { RestaurantCard } from './RestaurantCard';
import { searchRestaurants, RestaurantSummary } from '../api/restaurant';
import { useSavedRestaurants } from '../hooks/useSavedRestaurants';

/**
 * 인기 맛집.
 *
 * 평점이 높은 순으로 3곳을 보여준다. (리뷰가 쌓이면 서버가 평점을 다시 계산한다)
 * 처음에는 최근 등록 순이었는데, 인기 맛집이라는 제목에 맞게 평점순으로 바꿨다.
 */
export function PopularRestaurant() {
  const navigate = useNavigate();

  const [restaurants, setRestaurants] = useState<RestaurantSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 맛집 저장(북마크) 상태
  const { savedIds, toggleSave, pendingId } = useSavedRestaurants();
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    let cancelled = false;

    searchRestaurants({ size: 3, sort: 'avgRating,desc' })
      .then((result) => {
        if (!cancelled) setRestaurants(result.content);
      })
      .catch(() => {
        if (!cancelled) setError('맛집 목록을 불러오지 못했습니다.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section>
      <SectionHeader
        title="이번 주 인기 맛집"
        subtitle="평점이 높은 맛집"
        action={{
          label: '더보기',
          onClick: () => navigate('/map'),
        }}
      />
      {saveMessage && (
        <div className="mb-4 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {saveMessage}
        </div>
      )}

      {loading && <p className="text-sm text-gray-500 dark:text-gray-400">맛집을 불러오는 중입니다...</p>}

      {!loading && error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {!loading && !error && restaurants.length === 0 && (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          아직 등록된 맛집이 없습니다. 첫 번째 맛집을 등록해보세요.
        </p>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {restaurants.map((restaurant) => (
          <RestaurantCard
            key={restaurant.id}
            name={restaurant.name}
            address={restaurant.address}
            tags={[restaurant.category]}
            description={restaurant.description ?? undefined}
            image={restaurant.image_url ?? undefined}
            rating={restaurant.avg_rating}
            reviewCount={restaurant.review_count}
            price={restaurant.price_range ?? undefined}
            isSaved={savedIds.has(restaurant.id)}
            saving={pendingId === restaurant.id}
            onToggleSave={async () => {
              const message = await toggleSave(restaurant.id);
              setSaveMessage(message ?? '');
            }}
            onDetail={() => navigate(`/restaurants/${restaurant.id}`)}
          />
        ))}
      </div>
    </section>
  );
}
