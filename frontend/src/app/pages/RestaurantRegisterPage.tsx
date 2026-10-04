import { useState, FormEvent } from 'react';
import { useNavigate, Link } from 'react-router';
import { Search, MapPin, Phone, ArrowLeft, Check, ExternalLink, Store } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../api/client';
import { KakaoMap } from '../components/KakaoMap';
import {
  searchKakaoPlaces,
  registerRestaurant,
  saveRestaurant,
  KakaoPlace,
} from '../api/restaurant';

/**
 * 맛집 등록.
 *
 * 1. 상호명으로 카카오맵을 검색한다 (음식점/카페만 나온다)
 * 2. 결과에서 가게를 고른다. 이미 등록된 곳은 바로 상세로 갈 수 있다
 * 3. 소개, 영업시간, 가격대, 사진 주소를 적고(선택) 등록한다
 *
 * 상호명/주소/좌표/전화번호/카테고리는 사용자가 입력하지 않는다. 서버가 카카오에 다시 확인한 값으로 저장한다.
 * 그래서 카카오맵에 없는 가게는 등록할 수 없다.
 */
export function RestaurantRegisterPage() {
  const navigate = useNavigate();
  const { isAuthenticated, initializing } = useAuth();

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<KakaoPlace[] | null>(null);
  const [searchError, setSearchError] = useState('');

  const [selected, setSelected] = useState<KakaoPlace | null>(null);
  const [description, setDescription] = useState('');
  const [openHours, setOpenHours] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [alsoSave, setAlsoSave] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  if (!initializing && !isAuthenticated) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-12">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-100 dark:border-gray-700">
          <Store className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-300 mb-6">맛집 등록은 로그인 후 이용할 수 있습니다.</p>
          <Link to="/login" className="inline-block bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 px-6 font-semibold">
            로그인하러 가기
          </Link>
        </div>
      </main>
    );
  }

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;

    setSearching(true);
    setSearchError('');
    setSelected(null);
    try {
      setResults(await searchKakaoPlaces(q));
    } catch (error) {
      setResults(null);
      setSearchError(error instanceof ApiError ? error.message : '검색하지 못했습니다.');
    } finally {
      setSearching(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await registerRestaurant({
        kakao_place_id: selected.kakao_place_id,
        name: selected.name,
        latitude: selected.latitude,
        longitude: selected.longitude,
        description: description.trim() || undefined,
        open_hours: openHours.trim() || undefined,
        price_range: priceRange.trim() || undefined,
        image_url: imageUrl.trim() || undefined,
      });

      if (alsoSave) {
        // 이미 저장한 맛집이면 409 가 오지만 등록 자체는 성공이므로 무시한다.
        await saveRestaurant(result.restaurant.id).catch(() => undefined);
      }

      navigate(`/restaurants/${result.restaurant.id}`);
    } catch (error) {
      setSubmitError(error instanceof ApiError ? error.message : '등록하지 못했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white rounded-xl px-4 py-3 border border-gray-200 dark:border-gray-700 focus:border-orange-300 focus:ring-2 focus:ring-orange-100 dark:focus:ring-orange-900/40 outline-none transition-all';
  const card = 'bg-white dark:bg-gray-800 rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100 dark:border-gray-700 transition-colors';

  return (
    <main className="max-w-3xl mx-auto px-6 py-8 space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-orange-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        뒤로
      </button>

      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">맛집 등록</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          카카오맵에 있는 음식점·카페만 등록할 수 있어요. 가게 이름으로 검색해서 골라주세요.
        </p>
      </div>

      {/* 1. 카카오맵 검색 */}
      <section className={card}>
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={50}
              placeholder="가게 이름 (예: 토속촌삼계탕)"
              className={`${inputClass} pl-12`}
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl px-5 font-semibold disabled:opacity-60"
          >
            {searching ? '검색 중...' : '검색'}
          </button>
        </form>

        {searchError && <p className="mt-4 text-sm text-rose-600 dark:text-rose-400">{searchError}</p>}

        {results && results.length === 0 && (
          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
            카카오맵에서 찾은 음식점·카페가 없습니다. 가게 이름을 다시 확인해주세요.
          </p>
        )}

        {results && results.length > 0 && (
          <ul className="mt-4 space-y-2">
            {results.map((place) => {
              const isSelected = selected?.kakao_place_id === place.kakao_place_id;
              return (
                <li
                  key={place.kakao_place_id}
                  className={`rounded-2xl border p-4 flex items-start gap-3 transition-colors ${
                    isSelected
                      ? 'border-orange-400 bg-orange-50/60 dark:bg-orange-900/20'
                      : 'border-gray-100 dark:border-gray-700'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-900 dark:text-white truncate">{place.name}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex-shrink-0">
                        {place.category}
                      </span>
                    </div>
                    <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-1">
                      <MapPin className="w-3 h-3 flex-shrink-0" />
                      <span className="truncate">{place.address}</span>
                    </p>
                    {place.phone && (
                      <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        <Phone className="w-3 h-3" />
                        {place.phone}
                      </p>
                    )}
                  </div>

                  {place.registered_restaurant_id ? (
                    <Link
                      to={`/restaurants/${place.registered_restaurant_id}`}
                      className="flex-shrink-0 text-sm font-semibold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/30 rounded-xl px-3 py-2"
                    >
                      이미 등록됨 · 보기
                    </Link>
                  ) : (
                    <button
                      onClick={() => setSelected(place)}
                      className={`flex-shrink-0 flex items-center gap-1 text-sm font-semibold rounded-xl px-3 py-2 transition-colors ${
                        isSelected
                          ? 'bg-orange-500 text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-orange-50'
                      }`}
                    >
                      {isSelected && <Check className="w-4 h-4" />}
                      {isSelected ? '선택됨' : '선택'}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 2. 고른 가게 확인 + 추가 정보 */}
      {selected && (
        <form onSubmit={handleRegister} className={`${card} space-y-4`}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">{selected.name}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {selected.kakao_category ?? selected.category} · {selected.address}
              </p>
            </div>
            {selected.place_url && (
              <a
                href={selected.place_url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-orange-600 flex-shrink-0"
              >
                카카오맵
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          <KakaoMap
            height="200px"
            places={[
              {
                id: 0,
                name: selected.name,
                latitude: selected.latitude,
                longitude: selected.longitude,
              },
            ]}
          />

          <p className="text-xs text-gray-500 dark:text-gray-400">
            상호명, 주소, 위치, 전화번호, 카테고리는 카카오맵 정보로 저장됩니다. 아래 항목은 선택입니다.
          </p>

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={3}
            placeholder="가게 소개 (예: 국물이 진하고 인삼향이 좋아요)"
            className={`${inputClass} resize-none`}
          />
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              value={openHours}
              onChange={(e) => setOpenHours(e.target.value)}
              maxLength={255}
              placeholder="영업시간 (예: 매일 10:00 - 22:00)"
              className={inputClass}
            />
            <select value={priceRange} onChange={(e) => setPriceRange(e.target.value)} className={inputClass}>
              <option value="">가격대 (선택)</option>
              <option value="1만원 미만">1만원 미만</option>
              <option value="1만원대">1만원대</option>
              <option value="2만원대">2만원대</option>
              <option value="3~4만원대">3~4만원대</option>
              <option value="5만원 이상">5만원 이상</option>
            </select>
          </div>
          <input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            maxLength={500}
            placeholder="대표 사진 주소 (https://...)"
            className={inputClass}
          />

          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input type="checkbox" checked={alsoSave} onChange={(e) => setAlsoSave(e.target.checked)} />
            등록하고 내 맛집에도 저장하기
          </label>

          {submitError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3.5 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all disabled:opacity-60"
          >
            {submitting ? '카카오맵에서 확인 중...' : '등록하기'}
          </button>
        </form>
      )}
    </main>
  );
}
