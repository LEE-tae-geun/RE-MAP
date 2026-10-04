import { useState, useEffect } from 'react';
import { Search, Check, X, Bookmark } from 'lucide-react';
import { getMySavedRestaurants, searchRestaurants, RestaurantSummary } from '../api/restaurant';

type Tab = 'saved' | 'search';

/**
 * 지도에 담을 맛집 고르기 (여러 곳 선택).
 *
 * - '내가 저장한 맛집': 내 지도 어디에든 담아 둔 맛집 (가장 많이 쓰는 경우라 기본 탭)
 * - '전체 맛집 검색': RE:MAP 에 등록된 맛집을 상호명으로 검색
 *
 * 고른 상태는 부모가 들고 있고(selected), 이 컴포넌트는 보여주고 바꾸기만 한다.
 * excludeIds 에 있는 맛집(이미 이 지도에 담긴 곳)은 '담김'으로 표시하고 고를 수 없다.
 */
export function RestaurantPicker({
  selected,
  onChange,
  excludeIds = [],
}: {
  selected: RestaurantSummary[];
  onChange: (next: RestaurantSummary[]) => void;
  excludeIds?: number[];
}) {
  const [tab, setTab] = useState<Tab>('saved');
  const [saved, setSaved] = useState<RestaurantSummary[] | null>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<RestaurantSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 저장한 맛집은 한 번만 불러온다.
  useEffect(() => {
    if (tab !== 'saved' || saved !== null) return;
    setLoading(true);
    getMySavedRestaurants({ size: 100 })
      .then((r) => setSaved(r.content))
      .catch(() => {
        setSaved([]);
        setError('저장한 맛집을 불러오지 못했습니다.');
      })
      .finally(() => setLoading(false));
  }, [tab, saved]);

  // 전체 검색은 입력을 잠깐 멈췄을 때 요청한다.
  useEffect(() => {
    if (tab !== 'search') return;
    const q = query.trim();
    let cancelled = false;
    const timer = setTimeout(() => {
      setLoading(true);
      searchRestaurants({ name: q || undefined, size: 30, sort: 'avgRating,desc' })
        .then((r) => {
          if (!cancelled) setResults(r.content);
        })
        .catch(() => {
          if (!cancelled) setError('맛집을 검색하지 못했습니다.');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [tab, query]);

  const selectedIds = new Set(selected.map((r) => r.id));
  const excluded = new Set(excludeIds);

  const toggle = (restaurant: RestaurantSummary) => {
    if (excluded.has(restaurant.id)) return;
    onChange(
      selectedIds.has(restaurant.id)
        ? selected.filter((r) => r.id !== restaurant.id)
        : [...selected, restaurant],
    );
  };

  const list = tab === 'saved' ? saved ?? [] : results;

  const tabClass = (t: Tab) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      tab === t
        ? 'bg-orange-500 text-white'
        : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
    }`;

  return (
    <div className="rounded-2xl border border-gray-100 dark:border-gray-700 p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex gap-2">
          <button type="button" onClick={() => setTab('saved')} className={tabClass('saved')}>
            내가 저장한 맛집
          </button>
          <button type="button" onClick={() => setTab('search')} className={tabClass('search')}>
            전체 맛집 검색
          </button>
        </div>
        <span className="text-sm text-gray-500 dark:text-gray-400">
          <span className="font-semibold text-orange-600 dark:text-orange-400">{selected.length}</span>곳 선택
        </span>
      </div>

      {tab === 'search' && (
        <div className="relative mb-3">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="맛집 이름으로 검색"
            className="w-full bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white rounded-xl pl-9 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-700 outline-none focus:border-orange-300"
          />
        </div>
      )}

      {/* 고른 맛집 (다른 탭에서 고른 것도 함께 보인다) */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {selected.map((r) => (
            <span
              key={r.id}
              className="flex items-center gap-1 bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 rounded-full pl-2.5 pr-1.5 py-1 text-xs font-medium"
            >
              {r.name}
              <button type="button" onClick={() => toggle(r)} aria-label={`${r.name} 빼기`}>
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      {error && <p className="text-sm text-rose-600 mb-2">{error}</p>}

      <ul className="max-h-72 overflow-y-auto space-y-1.5">
        {loading && list.length === 0 && (
          <li className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">불러오는 중...</li>
        )}
        {!loading && list.length === 0 && (
          <li className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">
            {tab === 'saved' ? (
              <span className="flex items-center justify-center gap-1">
                <Bookmark className="w-4 h-4" />
                아직 저장한 맛집이 없습니다. '전체 맛집 검색'에서 골라보세요.
              </span>
            ) : (
              '검색 결과가 없습니다.'
            )}
          </li>
        )}
        {list.map((restaurant) => {
          const isExcluded = excluded.has(restaurant.id);
          const isSelected = selectedIds.has(restaurant.id);
          return (
            <li key={restaurant.id}>
              <button
                type="button"
                onClick={() => toggle(restaurant)}
                disabled={isExcluded}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors disabled:opacity-50 ${
                  isSelected
                    ? 'bg-orange-50 dark:bg-orange-900/20'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 ${
                    isSelected || isExcluded
                      ? 'bg-orange-500 border-orange-500 text-white'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                >
                  {(isSelected || isExcluded) && <Check className="w-3.5 h-3.5" />}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium text-gray-900 dark:text-white truncate">
                    {restaurant.name}
                    <span className="ml-1.5 text-xs font-normal text-gray-500 dark:text-gray-400">
                      {restaurant.category}
                    </span>
                  </span>
                  <span className="block text-xs text-gray-500 dark:text-gray-400 truncate">{restaurant.address}</span>
                </span>
                {isExcluded && <span className="text-xs text-gray-500 flex-shrink-0">이미 담김</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
