import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router';
import { Search, Filter, List, X, Star, MapPin, Navigation, Check, Bookmark } from 'lucide-react';
import { Header } from '../components/Header';
import imgRectangle62 from "figma:asset/ffea420a7cf56fdb9c650d524a889249086affbf.png";
import { searchRestaurants } from '../api/restaurant';
import { useSavedRestaurants } from '../hooks/useSavedRestaurants';
import { KakaoMap } from '../components/KakaoMap';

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
}

export function MapPage() {
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [showList, setShowList] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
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

  // 검색어가 바뀌면 잠깐 기다렸다가 서버에 다시 요청한다.
  // (한 글자 칠 때마다 호출하지 않기 위해 300ms 기다린다)
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const timer = setTimeout(() => {
      searchRestaurants({ name: searchQuery.trim() || undefined, size: 100 })
        .then((result) => {
          if (cancelled) return;
          setRestaurants(
            result.content.map((item) => ({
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
            })),
          );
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
  }, [searchQuery]);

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
        </div>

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
          />
        </div>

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
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">맛집 목록 ({filteredRestaurants.length})</h3>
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
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 현재 위치 버튼 */}
        <button className="absolute bottom-6 right-6 w-14 h-14 bg-white dark:bg-gray-800 rounded-full shadow-lg flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors z-10">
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