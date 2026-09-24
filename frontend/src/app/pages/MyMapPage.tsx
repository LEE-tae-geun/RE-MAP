import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Lock,
  Globe,
  X,
  Grid,
  List as ListIcon,
} from 'lucide-react';
import { SectionHeader } from '../components/SectionHeader';
import { RestaurantCard } from '../components/RestaurantCard';
import { KakaoMap } from '../components/KakaoMap';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../api/client';
import {
  getMyMaps,
  getMapDetail,
  createMap,
  updateMap,
  deleteMap,
  changeMapVisibility,
  removeRestaurantFromMap,
  MapSummary,
  MapDetail,
} from '../api/map';

/**
 * 나만의 맛집 지도.
 *
 * 왼쪽에서 지도를 고르고, 오른쪽에서 그 지도에 담긴 맛집을 지도와 목록으로 본다.
 * 지도 만들기/이름 변경/공개 설정/삭제와 맛집 빼기를 모두 여기서 한다.
 *
 * 목업이던 '가고싶어요 / 다녀왔어요 / 즐겨찾기' 분류는 DB 에 해당 컬럼이 없어
 * 실제 지도 목록으로 대체했다.
 */
export function MyMapPage() {
  const { isAuthenticated, initializing } = useAuth();
  const navigate = useNavigate();

  const [maps, setMaps] = useState<MapSummary[]>([]);
  const [selectedMapId, setSelectedMapId] = useState<number | null>(null);
  const [detail, setDetail] = useState<MapDetail | null>(null);

  const [loadingMaps, setLoadingMaps] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [message, setMessage] = useState('');

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // 지도 만들기 / 이름 바꾸기 폼
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [formTitle, setFormTitle] = useState('');
  const [formPublic, setFormPublic] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const toMessage = (error: unknown, fallback: string) =>
    error instanceof ApiError ? error.message : fallback;

  const loadMaps = useCallback(
    async (selectId?: number) => {
      setLoadingMaps(true);
      try {
        const result = await getMyMaps();
        setMaps(result);
        setSelectedMapId((prev) => selectId ?? prev ?? result[0]?.id ?? null);
      } catch {
        setMessage('지도 목록을 불러오지 못했습니다.');
      } finally {
        setLoadingMaps(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (initializing || !isAuthenticated) {
      setLoadingMaps(false);
      return;
    }
    loadMaps();
  }, [isAuthenticated, initializing, loadMaps]);

  // 고른 지도의 상세를 불러온다.
  useEffect(() => {
    if (selectedMapId === null) {
      setDetail(null);
      return;
    }

    let cancelled = false;
    setLoadingDetail(true);

    getMapDetail(selectedMapId)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((error) => {
        if (!cancelled) setMessage(toMessage(error, '지도를 불러오지 못했습니다.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedMapId]);

  const reloadDetail = async () => {
    if (selectedMapId === null) return;
    const data = await getMapDetail(selectedMapId);
    setDetail(data);
  };

  /* ----------------------------- 동작 ----------------------------- */

  const openCreateForm = () => {
    setFormMode('create');
    setFormTitle('');
    setFormPublic(false);
    setFormOpen(true);
    setMessage('');
  };

  const openEditForm = () => {
    if (!detail) return;
    setFormMode('edit');
    setFormTitle(detail.map.title);
    setFormPublic(detail.map.is_public);
    setFormOpen(true);
    setMessage('');
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');

    try {
      if (formMode === 'create') {
        const created = await createMap({ title: formTitle, is_public: formPublic });
        setFormOpen(false);
        await loadMaps(created.id);
        setSelectedMapId(created.id);
      } else if (selectedMapId !== null) {
        await updateMap(selectedMapId, { title: formTitle, is_public: formPublic });
        setFormOpen(false);
        await loadMaps(selectedMapId);
        await reloadDetail();
      }
    } catch (error) {
      setMessage(toMessage(error, '처리에 실패했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleVisibility = async () => {
    if (!detail) return;
    setSubmitting(true);
    setMessage('');

    try {
      await changeMapVisibility(detail.map.id, !detail.map.is_public);
      await loadMaps(detail.map.id);
      await reloadDetail();
    } catch (error) {
      setMessage(toMessage(error, '공개 설정을 바꾸지 못했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMap = async () => {
    if (!detail) return;
    if (!window.confirm(`'${detail.map.title}' 지도를 삭제할까요? 담긴 맛집 목록도 함께 지워집니다.`)) {
      return;
    }

    setSubmitting(true);
    setMessage('');

    try {
      await deleteMap(detail.map.id);
      setSelectedMapId(null);
      setDetail(null);
      await loadMaps();
    } catch (error) {
      setMessage(toMessage(error, '지도를 삭제하지 못했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveRestaurant = async (restaurantId: number) => {
    if (!detail) return;
    setSubmitting(true);
    setMessage('');

    try {
      await removeRestaurantFromMap(detail.map.id, restaurantId);
      await loadMaps(detail.map.id);
      await reloadDetail();
    } catch (error) {
      setMessage(toMessage(error, '맛집을 빼지 못했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  /* ----------------------------- 화면 ----------------------------- */

  if (!initializing && !isAuthenticated) {
    return (
      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 shadow-sm border border-gray-100 dark:border-gray-700 text-center transition-colors">
          <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
            로그인이 필요합니다
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            나의 맛집 지도는 로그인 후 이용할 수 있습니다.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 px-6 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all"
          >
            로그인하러 가기
          </Link>
        </div>
      </main>
    );
  }

  const places =
    detail?.restaurants.map((r) => ({
      id: r.id,
      name: r.name,
      latitude: r.latitude,
      longitude: r.longitude,
    })) ?? [];

  return (
    <main className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-8">
        <SectionHeader title="나의 맛집 지도" subtitle="내가 저장한 맛집들을 지도로 모아보세요" />
      </div>

      {message && (
        <div className="mb-6 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {message}
        </div>
      )}

      {/* 지도 목록 */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 mb-6 transition-colors">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-gray-900 dark:text-white">
            내 지도 <span className="text-gray-400 font-normal">{maps.length}</span>
          </h2>
          <button
            onClick={openCreateForm}
            className="flex items-center gap-1.5 bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2 px-4 text-sm font-semibold hover:shadow-lg hover:shadow-orange-500/40 transition-all"
          >
            <Plus className="w-4 h-4" />새 지도
          </button>
        </div>

        {loadingMaps ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">불러오는 중입니다...</p>
        ) : maps.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            아직 만든 지도가 없습니다. 새 지도를 만들어 맛집을 모아보세요.
          </p>
        ) : (
          <div className="flex gap-2 flex-wrap">
            {maps.map((map) => (
              <button
                key={map.id}
                onClick={() => setSelectedMapId(map.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  selectedMapId === map.id
                    ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-500/30'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {map.is_public ? <Globe className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                {map.title}
                <span className={selectedMapId === map.id ? 'text-white/80' : 'text-gray-400'}>
                  {map.restaurant_count}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 지도 만들기 / 이름 바꾸기 폼 */}
      {formOpen && (
        <form
          onSubmit={handleSubmitForm}
          className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 mb-6 transition-colors"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 dark:text-white">
              {formMode === 'create' ? '새 지도 만들기' : '지도 수정'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <input
            type="text"
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            maxLength={100}
            placeholder="지도 이름 (예: 주말에 가볼 곳)"
            className="block w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 px-4 py-3 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 dark:focus:ring-orange-900 outline-none transition-all"
          />

          <label className="flex items-center gap-2 mt-4 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={formPublic}
              onChange={(e) => setFormPublic(e.target.checked)}
              className="w-4 h-4 accent-orange-500"
            />
            다른 사람도 볼 수 있게 공개하기
          </label>

          <button
            type="submit"
            disabled={submitting || formTitle.trim().length === 0}
            className="mt-4 bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2.5 px-6 text-sm font-semibold hover:shadow-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? '처리 중...' : formMode === 'create' ? '만들기' : '저장'}
          </button>
        </form>
      )}

      {/* 고른 지도 */}
      {detail && (
        <>
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 mb-6 transition-colors">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  {detail.map.title}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  맛집 {detail.restaurants.length}곳 ·{' '}
                  {detail.map.is_public ? '공개 지도' : '비공개 지도'}
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleToggleVisibility}
                  disabled={submitting}
                  className={`flex items-center gap-1.5 rounded-xl py-2 px-4 text-sm font-semibold transition-all disabled:opacity-60 ${
                    detail.map.is_public
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {detail.map.is_public ? (
                    <Globe className="w-4 h-4" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  {detail.map.is_public ? '공개' : '비공개'}
                </button>
                <button
                  onClick={openEditForm}
                  title="이름 수정"
                  className="w-10 h-10 flex items-center justify-center rounded-xl border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-orange-300 transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={handleDeleteMap}
                  disabled={submitting}
                  title="지도 삭제"
                  className="w-10 h-10 flex items-center justify-center rounded-xl border border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-rose-300 hover:text-rose-600 transition-colors disabled:opacity-60"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 카카오 지도 */}
            <KakaoMap
              places={places}
              onPlaceClick={(id) => navigate(`/restaurants/${id}`)}
            />
          </div>

          {/* 담긴 맛집 */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 dark:text-white">담긴 맛집</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-xl transition-all ${
                  viewMode === 'grid'
                    ? 'bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                }`}
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-xl transition-all ${
                  viewMode === 'list'
                    ? 'bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                }`}
              >
                <ListIcon className="w-5 h-5" />
              </button>
            </div>
          </div>

          {loadingDetail ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">불러오는 중입니다...</p>
          ) : detail.restaurants.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
              <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400 mb-4">이 지도에 담은 맛집이 없습니다.</p>
              <Link
                to="/map"
                className="inline-block bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2 px-6 font-semibold hover:shadow-lg transition-all"
              >
                맛집 찾아보기
              </Link>
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid md:grid-cols-2 lg:grid-cols-3 gap-6'
                  : 'space-y-4'
              }
            >
              {detail.restaurants.map((restaurant) => (
                <div key={restaurant.id} className="relative">
                  <RestaurantCard
                    name={restaurant.name}
                    address={restaurant.address}
                    tags={[restaurant.category]}
                    description={restaurant.description ?? undefined}
                    image={restaurant.image_url ?? undefined}
                    rating={restaurant.avg_rating}
                    reviewCount={restaurant.review_count}
                    isSaved
                    saving={submitting}
                    onToggleSave={() => handleRemoveRestaurant(restaurant.id)}
                    onDetail={() => navigate(`/restaurants/${restaurant.id}`)}
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
