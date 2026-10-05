import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { Search, Filter, List, X, Star, MapPin, Navigation, Check, Bookmark, Plus } from 'lucide-react';
import { Header } from '../components/Header';
import imgRectangle62 from "figma:asset/ffea420a7cf56fdb9c650d524a889249086affbf.png";
import { searchRestaurants, getNearbyRestaurants, RestaurantSummary } from '../api/restaurant';
import { useSavedRestaurants } from '../hooks/useSavedRestaurants';
import { KakaoMap, LatLng } from '../components/KakaoMap';
import { PROVINCES, findProvince } from '../data/regions';

/**
 * 지도에 표시할 맛집.
 *
 * rating, image, price 는 등록할 때 비워 둘 수 있는 항목이라 선택으로 둔다.
 * 평점은 리뷰 기능이 생기기 전까지는 샘플 값이다.
 */
interface Restaurant {
  id: number;
  name: string;
  address: string;
  tags: string[];
  lat: number;
  lng: number;
  category: string;
  rating?: number;
  image?: string;
  price?: string;
  /** 주변 검색일 때만 있는 기준 위치로부터의 거리(km) */
  distance?: number;
}

/** 서버 응답을 지도 화면용 모양으로 바꾼다. */
function toMapRestaurant(item: RestaurantSummary, distance?: number): Restaurant {
  return {
    id: item.id,
    name: item.name,
    address: item.address,
    category: item.category,
    // 태그 컬럼이 없어 카테고리를 태그처럼 보여준다.
    tags: [item.category],
    lat: item.latitude,
    lng: item.longitude,
    rating: item.avg_rating,
    image: item.image_url ?? undefined,
    price: item.price_range ?? undefined,
    distance,
  };
}

// 지역 선택은 '내 주변'(현재 위치) 버튼과 시/도 -> 시/군/구 두 단계 선택으로 한다.
// 예전 지역 칩: ['내 주변', '서울 전체', '종로구', '중구', '강남구', '마포구', '용산구', '성동구', '영등포구']
const RADIUS_OPTIONS = [1, 3, 5, 10];

/** 1km 미만은 m, 이상은 km 로 보여준다. */
function formatDistance(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`;
}

export function MapPage() {
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [showList, setShowList] = useState(false);
  // 메인 화면 검색창(?q=)과 카테고리 카드(?category=)에서 넘어온 값으로 시작한다.
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');
  const [showFilter, setShowFilter] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    searchParams.get('category') ? [searchParams.get('category') as string] : [],
  );
  const navigate = useNavigate();

  const categories = [
    { name: '전체', image: '' },
    { name: '한식', image: 'https://images.unsplash.com/photo-1770143670427-875bd44fd9c7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxrb3JlYW4lMjBmb29kJTIwcmVzdGF1cmFudCUyMGludGVyaW9yfGVufDF8fHx8MTc3NTI0NDIwMHww&ixlib=rb-4.1.0&q=80&w=1080' },
    { name: '일식', image: 'https://images.unsplash.com/photo-1774635800472-41eaa93c1453?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdXNoaSUyMHBsYXR0ZXIlMjBqYXBhbmVzZXxlbnwxfHx8fDE3NzUyMzY4Nzl8MA&ixlib=rb-4.1.0&q=80&w=1080' },
    { name: '양식', image: 'https://images.unsplash.com/photo-1630443876697-e0d2faac7b51?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwaXp6YSUyMHdvb2QlMjBmaXJlJTIwb3ZlbnxlbnwxfHx8fDE3NzUyNDQzNTB8MA&ixlib=rb-4.1.0&q=80&w=1080' },
    { name: '카페', image: 'https://images.unsplash.com/photo-1687748025388-ce0e6e900805?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb2ZmZWUlMjBjYWZlJTIwYWVzdGhldGljfGVufDF8fHx8MTc3NTE4MzA3M3ww&ixlib=rb-4.1.0&q=80&w=1080' },
    { name: '아시안', image: 'https://images.unsplash.com/photo-1688845465690-e5ea24774fd5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtZXhpY2FuJTIwdGFjbyUyMGZvb2R8ZW58MXx8fHwxNzc1MjQ0MjAxfDA&ixlib=rb-4.1.0&q=80&w=1080' },
    { name: '디저트', image: 'https://images.unsplash.com/photo-1757961048258-00c5ece18c15?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkZXNzZXJ0JTIwY2FrZSUyMHBhc3RyeXxlbnwxfHx8fDE3NzUyMzg0OTd8MA&ixlib=rb-4.1.0&q=80&w=1080' },
    { name: '기타', image: '' }
  ];

  const toggleCategory = (category: string) => {
    if (category === '전체') {
      setSelectedCategories([]);
    } else {
      setSelectedCategories(prev => 
        prev.includes(category) 
          ? prev.filter(c => c !== category)
          : [...prev, category]
      );
    }
  };

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // 맛집 저장(북마크)
  const { savedIds, toggleSave, pendingId } = useSavedRestaurants();
  const [saveMessage, setSaveMessage] = useState('');

  // ------------------------------------------------------------------
  // 위치 기반 탐색
  //   - 현재 위치는 브라우저 Geolocation API 로 프론트엔드에서 구한다.
  //   - 서버에는 위도/경도만 넘기고, 서버가 주변 맛집을 가까운 순으로 돌려준다.
  //   - 위치 권한을 거부해도 지역 선택과 지도 이동 검색으로 계속 쓸 수 있다.
  // ------------------------------------------------------------------
  /** 'nearby' 면 searchCenter 주변, 'region' 이면 지역(시/도, 시/군/구) 검색 */
  const [mode, setMode] = useState<'nearby' | 'region'>('region');
  /** 시/도. '' 이면 전국 */
  const [province, setProvince] = useState('');
  /** 시/군/구. '' 이면 시/도 전체 */
  const [city, setCity] = useState('');
  const [searchCenter, setSearchCenter] = useState<LatLng | null>(null);
  const [myLocation, setMyLocation] = useState<LatLng | null>(null);
  const [radiusKm, setRadiusKm] = useState(3);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  /** 사용자가 지도를 끌어 옮긴 위치. 값이 있으면 '이 지역에서 검색' 버튼을 보여준다. */
  const [movedCenter, setMovedCenter] = useState<LatLng | null>(null);

  const locateMe = useCallback((silent = false) => {
    if (!('geolocation' in navigator)) {
      setLocationMessage('이 브라우저는 위치 정보를 지원하지 않습니다. 지역을 선택해 검색해주세요.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const here = { lat: position.coords.latitude, lng: position.coords.longitude };
        setMyLocation(here);
        setSearchCenter(here);
        setMode('nearby');
        setMovedCenter(null);
        setLocationMessage('');
        setLocating(false);
      },
      (error) => {
        setLocating(false);
        // 처음 들어올 때 자동으로 시도한 경우에는 거부해도 조용히 전국 목록을 보여준다.
        if (silent && error.code === error.PERMISSION_DENIED) return;
        setLocationMessage(
          error.code === error.PERMISSION_DENIED
            ? '위치 권한이 거부되어 현재 위치를 쓸 수 없습니다. 지역을 선택하거나 지도를 옮겨 검색해주세요.'
            : '현재 위치를 가져오지 못했습니다. 지역을 선택하거나 지도를 옮겨 검색해주세요.',
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  // 처음 들어오면 한 번 현재 위치를 시도한다. 실패하면 전국 목록을 그대로 쓴다.
  // 상단 검색창에서 검색어(?q=)를 갖고 들어온 경우에는 내 주변이 아니라 전국에서 찾아야 하므로 건너뛴다.
  const [startedWithQuery] = useState(() => Boolean(searchParams.get('q')));
  useEffect(() => {
    if (startedWithQuery) return;
    locateMe(true);
  }, [locateMe, startedWithQuery]);

  // 상단 검색창은 이미 맛집지도에 있을 때도 /map?q= 로 이동시킨다.
  // 같은 검색어를 다시 검색해도 반영되도록 location.key(이동할 때마다 바뀜)를 기준으로 맞춘다.
  const location = useLocation();
  const urlQuery = searchParams.get('q') ?? '';
  useEffect(() => {
    if (!urlQuery) return;
    setSearchQuery(urlQuery);
    setMode('region');
    setProvince('');
    setCity('');
    setSearchCenter(null);
    setMovedCenter(null);
    setSelectedRestaurant(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  /** 시/도를 바꾸면 시/군/구는 '전체'로 돌아간다. */
  const selectProvince = (key: string) => {
    setMovedCenter(null);
    setSelectedRestaurant(null);
    setMode('region');
    setProvince(key);
    setCity('');
    setSearchCenter(null);
  };

  const selectCity = (name: string) => {
    setMovedCenter(null);
    setSelectedRestaurant(null);
    setMode('region');
    setCity(name);
    setSearchCenter(null);
  };

  const currentProvince = findProvince(province);

  const searchHere = () => {
    if (!movedCenter) return;
    setSearchCenter(movedCenter);
    setMode('nearby');
    setMovedCenter(null);
    setSelectedRestaurant(null);
  };

  // 검색어나 검색 위치가 바뀌면 잠깐 기다렸다가 서버에 다시 요청한다.
  // (한 글자 칠 때마다 호출하지 않기 위해 300ms 기다린다)
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const timer = setTimeout(() => {
      const name = searchQuery.trim() || undefined;

      const request: Promise<Restaurant[]> =
        mode === 'nearby' && searchCenter
          ? getNearbyRestaurants({
              latitude: searchCenter.lat,
              longitude: searchCenter.lng,
              radiusKm,
              name,
              limit: 100,
            }).then((items) => items.map((n) => toMapRestaurant(n.restaurant, n.distance_km)))
          : searchRestaurants({
              name,
              province: province || undefined,
              city: city || undefined,
              size: 100,
            }).then(async (result) => {
              let content = result.content;
              // 상호명으로 하나도 못 찾으면 지역(주소)으로 다시 찾는다. 예: "천안", "신부동"
              if (content.length === 0 && name) {
                content = (
                  await searchRestaurants({
                    region: name,
                    province: province || undefined,
                    city: city || undefined,
                    size: 100,
                  })
                ).content;
              }
              return content.map((item) => toMapRestaurant(item));
            });

      request
        .then((items) => {
          if (cancelled) return;
          setRestaurants(items);
          setLoadError('');
        })
        .catch(() => {
          if (!cancelled) setLoadError('맛집 목록을 불러오지 못했습니다.');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, mode, searchCenter, radiusKm, province, city]);

  // ------------------------------------------------------------------
  // 아래는 백엔드 연결 전에 쓰던 목업 데이터입니다.
  // 지금은 GET /api/restaurants 결과를 사용하므로 주석 처리해 두었습니다.
  // (평점, 이미지, 가격대는 restaurant 테이블에 컬럼이 없습니다)
  // ------------------------------------------------------------------
  // const restaurants: Restaurant[] = [
  // {
  // id: 1,
  // name: "이태원 타코집",
  // address: "서울 용산구 이태원로 180",
  // rating: 4.8,
  // tags: ['타코', '멕시칸', '이태원'],
  // image: imgRectangle62,
  // lat: 37.5347,
  // lng: 126.9943,
  // price: '₩₩',
  // category: '아시안'
  // },
  // {
  // id: 2,
  // name: "성수동 버거하우스",
  // address: "서울 성동구 성수이로 123",
  // rating: 4.6,
  // tags: ['버거', '수제', '성수'],
  // image: 'https://images.unsplash.com/photo-1761315413256-e149b40f577b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnb3VybWV0JTIwYnVyZ2VyJTIwZm9vZCUyMHBob3RvZ3JhcGh5fGVufDF8fHx8MTc3NTE4ODkzM3ww&ixlib=rb-4.1.0&q=80&w=1080',
  // lat: 37.5447,
  // lng: 127.0543,
  // price: '₩₩₩',
  // category: '양식'
  // },
  // {
  // id: 3,
  // name: "강남 스시야",
  // address: "서울 강남구 테헤란로 456",
  // rating: 4.9,
  // tags: ['스시', '오마카세', '강남'],
  // image: 'https://images.unsplash.com/photo-1774635800472-41eaa93c1453?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdXNoaSUyMHBsYXR0ZXIlMjBqYXBhbmVzZXxlbnwxfHx8fDE3NzUyMzY4Nzl8MA&ixlib=rb-4.1.0&q=80&w=1080',
  // lat: 37.4979,
  // lng: 127.0276,
  // price: '₩₩₩₩',
  // category: '일식'
  // },
  // {
  // id: 4,
  // name: "홍대 라멘집",
  // address: "서울 마포구 홍익로 94",
  // rating: 4.7,
  // tags: ['라멘', '일식', '홍대'],
  // image: 'https://images.unsplash.com/photo-1648389353336-79fb2f53f86f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxqYXBhbmVzZSUyMHJhbWVuJTIwbm9vZGxlc3xlbnwxfHx8fDE3NzUyNDQyMDF8MA&ixlib=rb-4.1.0&q=80&w=1080',
  // lat: 37.5563,
  // lng: 126.9242,
  // price: '₩₩',
  // category: '일식'
  // },
  // {
  // id: 5,
  // name: "종로 한정식",
  // address: "서울 종로구 종로 123",
  // rating: 4.8,
  // tags: ['한식', '한정식', '종로'],
  // image: 'https://images.unsplash.com/photo-1770143670427-875bd44fd9c7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxrb3JlYW4lMjBmb29kJTIwcmVzdGF1cmFudCUyMGludGVyaW9yfGVufDF8fHx8MTc3NTI0NDIwMHww&ixlib=rb-4.1.0&q=80&w=1080',
  // lat: 37.5707,
  // lng: 126.9910,
  // price: '₩₩₩₩',
  // category: '한식'
  // }
  // ];

  const filteredRestaurants = selectedCategories.length > 0
    ? restaurants.filter(r => selectedCategories.includes(r.category))
    : restaurants;

  // 카카오 지도에 넘길 좌표 목록.
  // 매 렌더마다 새 배열을 만들면 마커를 계속 다시 그리게 되므로 값이 바뀔 때만 새로 만든다.
  const mapPlaces = useMemo(
    () =>
      filteredRestaurants.map((r) => ({
        id: r.id,
        name: r.name,
        latitude: r.lat,
        longitude: r.lng,
      })),
    [filteredRestaurants],
  );

  const handleMarkerClick = useCallback(
    (restaurantId: number) => {
      const found = filteredRestaurants.find((r) => r.id === restaurantId) ?? null;
      setSelectedRestaurant(found);
    },
    [filteredRestaurants],
  );

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-900 transition-colors">
      <Header />

      {/* 검색 바 */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 z-10 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center gap-4">
          <div className="flex-1 flex items-center gap-2 bg-gray-50 dark:bg-gray-900 rounded-xl px-4 py-3 transition-colors">
            <Search className="w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="맛집, 지역 검색..."
              className="flex-1 bg-transparent border-none outline-none text-sm text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500"
            />
          </div>
          <button
            onClick={() => {
              // 목록 패널과 겹치지 않도록, 하나를 열면 다른 하나는 닫는다.
              setShowFilter(!showFilter);
              setShowList(false);
            }}
            className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-xl px-4 py-3 transition-colors"
          >
            <Filter className="w-5 h-5" />
            <span className="text-sm font-medium">필터</span>
          </button>
          <button
            onClick={() => {
              setShowList(!showList);
              setShowFilter(false);
            }}
            className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-4 py-3 transition-colors"
          >
            <List className="w-5 h-5" />
            <span className="text-sm font-medium">목록</span>
          </button>
          {/* 찾는 맛집이 없으면 카카오맵에서 찾아 등록한다. */}
          <button
            onClick={() => navigate('/restaurants/new')}
            className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 rounded-xl px-4 py-3 transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span className="text-sm font-medium hidden sm:inline">맛집 등록</span>
          </button>
        </div>

        {/* 검색 지역 변경 */}
        <div className="max-w-7xl mx-auto mt-3 flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => {
              setMovedCenter(null);
              setSelectedRestaurant(null);
              locateMe();
            }}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-1 ${
              mode === 'nearby'
                ? 'bg-orange-500 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-orange-50 dark:hover:bg-gray-600'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            {locating ? '위치 확인 중...' : '내 주변'}
          </button>

          {/* 1단계: 시/도 */}
          <select
            value={mode === 'region' ? province : ''}
            onChange={(e) => selectProvince(e.target.value)}
            aria-label="시/도"
            className={`rounded-lg px-2 py-1.5 text-sm outline-none ${
              mode === 'region' && province
                ? 'bg-orange-500 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
            }`}
          >
            <option value="">전국</option>
            {PROVINCES.map((p) => (
              <option key={p.key} value={p.key}>
                {p.name}
              </option>
            ))}
          </select>

          {/* 2단계: 시/군/구 (시/도를 골라야 열린다. 세종시는 하위 구역이 없다) */}
          <select
            value={mode === 'region' ? city : ''}
            onChange={(e) => selectCity(e.target.value)}
            disabled={mode !== 'region' || !currentProvince || currentProvince.cities.length === 0}
            aria-label="시/군/구"
            className={`rounded-lg px-2 py-1.5 text-sm outline-none disabled:opacity-50 ${
              mode === 'region' && city
                ? 'bg-orange-500 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
            }`}
          >
            <option value="">{currentProvince ? `${currentProvince.key} 전체` : '시/군/구'}</option>
            {currentProvince?.cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {mode === 'nearby' && (
            <select
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="ml-auto bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg px-2 py-1.5 text-sm outline-none"
            >
              {RADIUS_OPTIONS.map((km) => (
                <option key={km} value={km}>
                  반경 {km}km
                </option>
              ))}
            </select>
          )}
        </div>

        {locationMessage && (
          <div className="max-w-7xl mx-auto mt-3 rounded-xl bg-sky-50 dark:bg-sky-900/30 border border-sky-200 dark:border-sky-800 px-4 py-2 text-sm text-sky-800 dark:text-sky-300 flex items-center justify-between gap-3">
            <span>{locationMessage}</span>
            <button onClick={() => setLocationMessage('')} className="flex-shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {saveMessage && (
          <div className="max-w-7xl mx-auto mt-3 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 px-4 py-2 text-sm text-amber-800 dark:text-amber-300">
            {saveMessage}
          </div>
        )}
      </div>

      {/* 메인 컨텐츠 */}
      <div className="flex-1 relative">
        {/* 카카오 지도 */}
        <div className="absolute inset-0">
          <KakaoMap
            places={mapPlaces}
            height="100%"
            className="w-full h-full bg-gray-100 dark:bg-gray-800"
            onPlaceClick={handleMarkerClick}
            center={
              mode === 'nearby'
                ? searchCenter
                : // 고른 지역에 맛집이 없으면 그 시/도 쪽으로 지도를 옮긴다.
                  currentProvince && mapPlaces.length === 0
                  ? currentProvince.center
                  : null
            }
            myLocation={myLocation}
            onUserMove={setMovedCenter}
          />
        </div>

        {/* 지도를 옮기면 그 위치 기준으로 다시 찾을 수 있다. */}
        {movedCenter && (
          <button
            onClick={searchHere}
            className="absolute top-4 left-1/2 -translate-x-1/2 z-10 bg-white dark:bg-gray-800 text-orange-600 dark:text-orange-400 rounded-full shadow-lg px-5 py-2.5 text-sm font-semibold flex items-center gap-1.5 hover:bg-orange-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Search className="w-4 h-4" />
            이 지역에서 검색
          </button>
        )}

        {/* 마커를 누르면 뜨는 맛집 카드 */}
        {selectedRestaurant && (
          <div className="absolute bottom-6 left-6 w-72 z-20">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl overflow-hidden border border-orange-100 dark:border-gray-700 transition-colors relative">
              <button
                onClick={() => setSelectedRestaurant(null)}
                className="absolute top-2.5 right-2.5 w-7 h-7 bg-white/90 rounded-full flex items-center justify-center shadow hover:bg-gray-100 transition-colors z-10"
              >
                <X className="w-3.5 h-3.5 text-gray-600" />
              </button>

              <div className="relative h-36">
                {selectedRestaurant.image ? (
                  <img
                    src={selectedRestaurant.image}
                    alt={selectedRestaurant.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center">
                    <span className="text-white text-3xl font-bold opacity-90">{selectedRestaurant.name.charAt(0)}</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5">
                  {selectedRestaurant.rating !== undefined && (
                    <div className="flex items-center gap-1 bg-white/95 rounded-full px-2 py-0.5">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span className="text-xs font-semibold">{selectedRestaurant.rating}</span>
                    </div>
                  )}
                  {selectedRestaurant.price && (
                    <div className="bg-white/95 rounded-full px-2 py-0.5">
                      <span className="text-xs font-medium">{selectedRestaurant.price}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="px-4 py-3">
                <h3 className="font-bold text-gray-900 dark:text-white text-base leading-tight mb-1">{selectedRestaurant.name}</h3>
                <div className="flex items-start gap-1 text-xs text-gray-500 dark:text-gray-400 mb-2.5">
                  <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0 text-orange-400" />
                  <span className="leading-tight">{selectedRestaurant.address}</span>
                  {selectedRestaurant.distance !== undefined && (
                    <span className="ml-auto flex-shrink-0 font-semibold text-orange-600 dark:text-orange-400">
                      {formatDistance(selectedRestaurant.distance)}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1 mb-3">
                  {selectedRestaurant.tags.map((tag) => (
                    <span key={tag} className="bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 px-2 py-0.5 rounded-full text-[11px] font-medium">
                      #{tag}
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => navigate(`/restaurants/${selectedRestaurant.id}`)}
                    className="flex-1 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-xl py-2 text-sm font-semibold hover:shadow-md hover:shadow-orange-400/40 transition-all"
                  >
                    상세보기
                  </button>
                  <button
                    onClick={async () => {
                      const message = await toggleSave(selectedRestaurant.id);
                      setSaveMessage(message ?? '');
                    }}
                    disabled={pendingId === selectedRestaurant.id}
                    title={savedIds.has(selectedRestaurant.id) ? '저장 취소' : '내 맛집에 저장'}
                    className={`w-10 h-10 flex items-center justify-center rounded-xl transition-colors flex-shrink-0 disabled:opacity-60 ${
                      savedIds.has(selectedRestaurant.id)
                        ? 'bg-orange-500 text-white'
                        : 'bg-orange-50 dark:bg-gray-700 hover:bg-orange-100 dark:hover:bg-gray-600 text-orange-600 dark:text-orange-400'
                    }`}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${savedIds.has(selectedRestaurant.id) ? 'fill-current' : ''}`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}


        {/* 목록 사이드바 */}
        {showList && (
          <div className="absolute top-0 right-0 w-full md:w-96 h-full bg-white dark:bg-gray-800 shadow-2xl overflow-y-auto z-20 transition-colors">
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between transition-colors">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                {mode === 'nearby'
                  ? `주변 ${radiusKm}km 맛집`
                  : currentProvince
                    ? `${currentProvince.key} ${city || '전체'} 맛집`
                    : '맛집 목록'}{' '}
                ({filteredRestaurants.length})
              </h3>
              <button
                onClick={() => setShowList(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              {loading && (
                <p className="text-sm text-gray-500 dark:text-gray-400">맛집을 불러오는 중입니다...</p>
              )}

              {!loading && loadError && (
                <p className="text-sm text-rose-600">{loadError}</p>
              )}

              {!loading && !loadError && filteredRestaurants.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400">조건에 맞는 맛집이 없습니다.</p>
              )}

              {filteredRestaurants.map((restaurant) => (
                <button
                  key={restaurant.id}
                  onClick={() => {
                    setSelectedRestaurant(restaurant);
                    setShowList(false);
                  }}
                  className={`w-full text-left bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl border transition-all ${
                    selectedRestaurant?.id === restaurant.id 
                      ? 'border-orange-500' 
                      : 'border-gray-200 dark:border-gray-700'
                  }`}
                >
                  <div className="flex gap-3 p-3">
                    {restaurant.image ? (
                      <img
                        src={restaurant.image}
                        alt={restaurant.name}
                        className="w-20 h-20 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-2xl font-bold opacity-90">{restaurant.name.charAt(0)}</span>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-gray-900 dark:text-white mb-1 truncate">{restaurant.name}</h4>
                      <div className="flex items-center gap-2 mb-2">
                        {restaurant.rating !== undefined && (
                          <div className="flex items-center gap-1">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <span className="text-xs font-medium">{restaurant.rating}</span>
                          </div>
                        )}
                        {/* 평점이 없어 대신 카테고리를 보여준다. */}
                        <span className="text-xs text-gray-500">{restaurant.price || restaurant.category}</span>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{restaurant.address}</p>
                      {restaurant.distance !== undefined && (
                        <p className="text-xs font-semibold text-orange-600 dark:text-orange-400 mt-0.5">
                          {formatDistance(restaurant.distance)}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 현재 위치 버튼 */}
        <button
          onClick={() => {
            setSelectedRestaurant(null);
            locateMe();
          }}
          disabled={locating}
          title="현재 위치 주변 맛집"
          className="absolute bottom-6 right-6 w-14 h-14 disabled:opacity-60 bg-white dark:bg-gray-800 rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors z-10">
          <Navigation className="w-6 h-6 text-orange-500" />
        </button>

        {/* 필터 사이드바 */}
        {showFilter && (
          <div className="absolute top-0 right-0 w-full md:w-96 h-full bg-white dark:bg-gray-800 shadow-2xl overflow-y-auto z-20 transition-colors">
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between transition-colors">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">카테고리</h3>
              <button
                onClick={() => setShowFilter(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="flex flex-wrap gap-2">
                {categories.map((category) => {
                  const isSelected = category.name === '전체' 
                    ? selectedCategories.length === 0 
                    : selectedCategories.includes(category.name);
                
                  return (
                    <button
                      key={category.name}
                      onClick={() => toggleCategory(category.name)}
                      className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                        isSelected
                          ? 'bg-orange-500 text-white shadow-md' 
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      {category.name}
                    </button>
                  );
                })}
              </div>
            
              {selectedCategories.length > 0 && (
                <button
                  onClick={() => setSelectedCategories([])}
                  className="mt-4 text-sm text-orange-600 hover:text-orange-700 font-medium"
                >
                  필터 초기화
                </button>
              )}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}