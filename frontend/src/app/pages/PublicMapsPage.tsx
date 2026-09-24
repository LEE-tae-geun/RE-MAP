import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { Globe, MapPin, User } from 'lucide-react';
import { SectionHeader } from '../components/SectionHeader';
import { getPublicMaps, MapSummary } from '../api/map';

/**
 * 공개 지도 둘러보기.
 *
 * 다른 사용자가 공개해 둔 지도 목록을 보여준다. 로그인 없이 볼 수 있다.
 * 비공개 지도는 서버 조회 단계에서 제외되므로 화면에서 걸러내는 처리가 필요 없다.
 */
export function PublicMapsPage() {
  const [maps, setMaps] = useState<MapSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;

    getPublicMaps({ size: 50 })
      .then((result) => {
        if (cancelled) return;
        setMaps(result.content);
        setTotal(result.total_elements);
      })
      .catch(() => {
        if (!cancelled) setLoadError('공개 지도를 불러오지 못했습니다.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-8">
        <SectionHeader
          title="공개 지도 둘러보기"
          subtitle="다른 사람들이 공개한 맛집 지도를 구경해보세요"
        />
      </div>

      {loading ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">불러오는 중입니다...</p>
      ) : loadError ? (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {loadError}
        </div>
      ) : maps.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
          <Globe className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">아직 공개된 지도가 없습니다.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">공개 지도 {total}개</p>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {maps.map((map) => (
              <Link
                key={map.id}
                to={`/maps/${map.id}`}
                className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-xl hover:border-orange-200 dark:hover:border-orange-500/50 transition-all group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-6 h-6 text-white" />
                  </div>
                  <span className="flex items-center gap-1 bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 px-2.5 py-1 rounded-full text-xs font-semibold">
                    <Globe className="w-3 h-3" />
                    공개
                  </span>
                </div>

                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors line-clamp-1">
                  {map.title}
                </h3>

                <div className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 mb-3">
                  <User className="w-4 h-4" />
                  <span>{map.owner_name}</span>
                </div>

                <p className="text-sm text-gray-600 dark:text-gray-300">
                  맛집 {map.restaurant_count}곳
                </p>
              </Link>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
