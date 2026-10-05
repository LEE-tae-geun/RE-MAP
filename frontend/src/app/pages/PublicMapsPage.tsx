import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Globe, MapPin, User } from 'lucide-react';
import { SectionHeader } from '../components/SectionHeader';
import { useAuth } from '../contexts/AuthContext';
import { getPublicMaps, getFollowingMaps, MapSummary } from '../api/map';

type Scope = '전체' | '팔로잉';

/**
 * 공개 지도 둘러보기.
 *
 * 다른 사용자가 공개해 둔 지도 목록을 보여준다. 로그인 없이 볼 수 있다.
 * 비공개 지도는 서버 조회 단계에서 제외되므로 화면에서 걸러내는 처리가 필요 없다.
 * '팔로잉' 을 고르면 내가 팔로우하는 사람들의 공개 지도만 본다. (로그인 필요)
 */
export function PublicMapsPage() {
  const navigate = useNavigate();
  const { isAuthenticated, initializing } = useAuth();
  const [scope, setScope] = useState<Scope>('전체');
  const [maps, setMaps] = useState<MapSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (initializing) return;
    if (scope === '팔로잉' && !isAuthenticated) {
      setMaps([]);
      setTotal(0);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError('');

    (scope === '팔로잉' ? getFollowingMaps({ size: 50 }) : getPublicMaps({ size: 50 }))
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
  }, [scope, isAuthenticated, initializing]);

  return (
    <main className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-8">
        <SectionHeader
          title="공개 지도 둘러보기"
          subtitle="다른 사람들이 공개한 맛집 지도를 구경해보세요"
        />
        <div className="flex gap-2 mt-4">
          {(['전체', '팔로잉'] as Scope[]).map((item) => (
            <button
              key={item}
              onClick={() => setScope(item)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                scope === item
                  ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">불러오는 중입니다...</p>
      ) : loadError ? (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {loadError}
        </div>
      ) : scope === '팔로잉' && !isAuthenticated ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
          <p className="text-gray-500 dark:text-gray-400 mb-4">로그인하면 팔로우한 사람들의 지도를 모아 볼 수 있습니다.</p>
          <button
            onClick={() => navigate('/login')}
            className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2 px-6 font-semibold"
          >
            로그인
          </button>
        </div>
      ) : maps.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
          <Globe className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">
            {scope === '팔로잉'
              ? '팔로우한 사람들의 공개 지도가 아직 없습니다.'
              : '아직 공개된 지도가 없습니다.'}
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            {scope === '팔로잉' ? '팔로잉 공개 지도' : '공개 지도'} {total}개
          </p>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {maps.map((map) => (
              <div
                key={map.id}
                role="link"
                tabIndex={0}
                onClick={() => navigate(`/maps/${map.id}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/maps/${map.id}`);
                }}
                className="cursor-pointer bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-xl hover:border-orange-200 dark:hover:border-orange-500/50 transition-all group"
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

                {/* 주인 이름을 누르면 지도가 아니라 주인 프로필로 간다. */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/users/${map.owner_id}`);
                  }}
                  className="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 mb-3"
                >
                  <User className="w-4 h-4" />
                  <span>{map.owner_name}</span>
                </button>

                <p className="text-sm text-gray-600 dark:text-gray-300">
                  맛집 {map.restaurant_count}곳
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
