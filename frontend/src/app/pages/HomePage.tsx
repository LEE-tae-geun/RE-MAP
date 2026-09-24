// import imgRectangle62 from "figma:asset/ffea420a7cf56fdb9c650d524a889249086affbf.png";
import { HeroSection } from "../components/HeroSection";
import { SectionHeader } from "../components/SectionHeader";
import { RestaurantCard } from "../components/RestaurantCard";
import { MeetupCard } from "../components/MeetupCard";
import { CategoryCard } from "../components/CategoryCard";
import { useNavigate } from "react-router";
import { useState, useEffect } from "react";
import { Sparkles, Search, ArrowRight } from "lucide-react";
import { searchRestaurants, RestaurantSummary } from "../api/restaurant";
import { useSavedRestaurants } from "../hooks/useSavedRestaurants";

export function HomePage() {
  const navigate = useNavigate();
  const [aiPrompt, setAiPrompt] = useState("");

  // 백엔드에서 최근 등록된 맛집을 가져온다.
  const [restaurants, setRestaurants] = useState<RestaurantSummary[]>([]);
  const [restaurantsLoading, setRestaurantsLoading] = useState(true);
  const [restaurantsError, setRestaurantsError] = useState("");

  // 맛집 저장(북마크) 상태
  const { savedIds, toggleSave, pendingId } = useSavedRestaurants();
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    searchRestaurants({ size: 3, sort: "createdAt,desc" })
      .then((result) => {
        if (!cancelled) setRestaurants(result.content);
      })
      .catch(() => {
        if (!cancelled) setRestaurantsError("맛집 목록을 불러오지 못했습니다.");
      })
      .finally(() => {
        if (!cancelled) setRestaurantsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const suggestions = [
    "#비오는날_파전",
    "#소개팅_성공률_100%",
    "#스트레스_날리는_매운맛",
    "#조용한_혼밥",
  ];

  const categories = [
    {
      image:
        "https://images.unsplash.com/photo-1770143670427-875bd44fd9c7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxrb3JlYW4lMjBmb29kJTIwcmVzdGF1cmFudCUyMGludGVyaW9yfGVufDF8fHx8MTc3NTI0NDIwMHww&ixlib=rb-4.1.0&q=80&w=1080",
      title: "한식",
      count: 324,
    },
    {
      image:
        "https://images.unsplash.com/photo-1774635800472-41eaa93c1453?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdXNoaSUyMHBsYXR0ZXIlMjBqYXBhbmVzZXxlbnwxfHx8fDE3NzUyMzY4Nzl8MA&ixlib=rb-4.1.0&q=80&w=1080",
      title: "일식",
      count: 187,
    },
    {
      image:
        "https://images.unsplash.com/photo-1630443876697-e0d2faac7b51?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwaXp6YSUyMHdvb2QlMjBmaXJlJTIwb3ZlbnxlbnwxfHx8fDE3NzUyNDQzNTB8MA&ixlib=rb-4.1.0&q=80&w=1080",
      title: "양식",
      count: 256,
    },
    {
      image:
        "https://images.unsplash.com/photo-1687748025388-ce0e6e900805?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb2ZmZWUlMjBjYWZlJTIwYWVzdGhldGljfGVufDF8fHx8MTc3NTE4MzA3M3ww&ixlib=rb-4.1.0&q=80&w=1080",
      title: "카페",
      count: 412,
    },
    {
      image:
        "https://images.unsplash.com/photo-1688845465690-e5ea24774fd5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtZXhpY2FuJTIwdGFjbyUyMGZvb2R8ZW58MXx8fHwxNzc1MjQ0MjAxfDA&ixlib=rb-4.1.0&q=80&w=1080",
      title: "아시안",
      count: 143,
    },
    {
      image:
        "https://images.unsplash.com/photo-1757961048258-00c5ece18c15?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkZXNzZXJ0JTIwY2FrZSUyMHBhc3RyeXxlbnwxfHx8fDE3NzUyMzg0OTd8MA&ixlib=rb-4.1.0&q=80&w=1080",
      title: "디저트",
      count: 298,
    },
  ];

  // ------------------------------------------------------------------
  // 아래는 백엔드 연결 전에 쓰던 목업 데이터입니다.
  // 지금은 GET /api/restaurants 결과를 사용하므로 주석 처리해 두었습니다.
  // (평점, 리뷰수, 설명, 이미지, 가격대는 restaurant 테이블에 컬럼이 없습니다)
  // ------------------------------------------------------------------
  // const restaurants = [
  // {
  // name: "이태원 타코집",
  // description: "정통 멕시칸 타코 전문점. 직접 만든 살사소스와 신선한 재료로 만든 타코가 일품입니다.",
  // address: "서울 용산구 이태원로 180",
  // rating: 4.8,
  // reviewCount: 127,
  // tags: ['타코', '멕시칸', '이태원'],
  // image: imgRectangle62,
  // price: '���₩'
  // },
  // {
  // name: "성수동 버거하우스",
  // description: "수제 패티와 특제 소스로 만드는 프리미엄 버거. 매일 아침 직접 만드는 번이 특징입니다.",
  // address: "서울 성동구 성수이로 123",
  // rating: 4.6,
  // reviewCount: 89,
  // tags: ['버거', '수제', '성수'],
  // image: 'https://images.unsplash.com/photo-1761315413256-e149b40f577b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnb3VybWV0JTIwYnVyZ2VyJTIwZm9vZCUyMHBob3RvZ3JhcGh5fGVufDF8fHx8MTc3NTE4ODkzM3ww&ixlib=rb-4.1.0&q=80&w=1080',
  // price: '₩₩₩'
  // },
  // {
  // name: "강남 스시야",
  // description: "신선한 해산물과 정통 일식의 맛을 느낄 수 있는 곳. 오마카세 코스가 인기입니다.",
  // address: "서울 강남구 테헤란로 456",
  // rating: 4.9,
  // reviewCount: 234,
  // tags: ['스시', '오마카세', '강남'],
  // image: 'https://images.unsplash.com/photo-1774635800472-41eaa93c1453?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdXNoaSUyMHBsYXR0ZXIlMjBqYXBhbmVzZXxlbnwxfHx8fDE3NzUyMzY4Nzl8MA&ixlib=rb-4.1.0&q=80&w=1080',
  // price: '₩₩₩₩'
  // }
  // ];

  const meetups = [
    {
      title: "홍대 라멘 맛집 투어",
      date: "2026.04.05",
      time: "18:30",
      location: "홍대입구역 3번출구",
      currentCount: 2,
      maxCount: 4,
      description:
        "홍대 숨은 라멘 맛집 3곳을 함께 돌아볼 사람들을 모집합니다. 라멘 좋아하시는 분들 환영!",
      tags: ["라멘", "홍대", "저녁"],
      hostName: "라멘러버",
    },
    {
      title: "강남 디저트 카페 탐방",
      date: "2026.04.06",
      time: "15:00",
      location: "강남역 11번출구",
      currentCount: 3,
      maxCount: 5,
      description:
        "인스타그램에서 핫한 디저트 카페들을 함께 방문해요. 사진 찍는 것 좋아하시는 분들 모여라!",
      tags: ["디저트", "카페", "강남"],
      hostName: "스윗투스",
    },
  ];

  return (
    <>
      <HeroSection />

      <main className="max-w-7xl mx-auto px-6 py-12 space-y-16">
        {/* AI 추천 검색 섹션 */}
        <section className="relative -mt-8 md:-mt-20 z-20 max-w-4xl mx-auto">
          <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl border border-white/50 dark:border-gray-700/50 p-6 md:p-8 rounded-3xl shadow-xl shadow-orange-500/5 dark:shadow-none transition-colors duration-200">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-gradient-to-br from-orange-100 to-amber-100 dark:from-orange-900/30 dark:to-amber-900/30 rounded-xl flex items-center justify-center transition-colors">
                <Sparkles className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white transition-colors">
                  AI 맞춤 맛집 추천
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">
                  상황, 기분, 누구와 함께인지 말해주세요
                </p>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="예) 비 오는 날 연인과 가기 좋은 분위기 있는 와인바 찾아줘"
                className="block w-full pl-12 pr-[120px] py-4 bg-gray-50/50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-2xl focus:bg-white dark:focus:bg-gray-800 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 dark:focus:ring-orange-900 transition-all text-base text-gray-900 dark:text-white placeholder:text-gray-400 outline-none"
              />
              <div className="absolute inset-y-2 right-2 flex items-center">
                <button className="bg-gradient-to-r from-orange-500 to-amber-600 text-white px-4 sm:px-6 py-2 rounded-xl text-sm font-semibold hover:shadow-lg hover:shadow-orange-500/30 transition-all flex items-center gap-2 h-full">
                  <span className="hidden sm:inline">추천받기</span>
                  <span className="sm:hidden">검색</span>
                  <ArrowRight className="w-4 h-4 hidden sm:block" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-4">
              {suggestions.map((tag) => (
                <button
                  key={tag}
                  onClick={() =>
                    setAiPrompt(tag.replace("#", "").replace(/_/g, " "))
                  }
                  className="px-4 py-1.5 rounded-full text-xs font-medium bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-orange-300 dark:hover:border-orange-500 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 카테고리 섹션 */}
        <section>
          <SectionHeader
            title="카테고리별 탐색"
            subtitle="원하는 음식 종류를 선택해보세요"
            action={{
              label: "전체보기",
              onClick: () => {},
            }}
          />
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((category) => (
              <CategoryCard
                key={category.title}
                image={category.image}
                title={category.title}
                count={category.count}
              />
            ))}
          </div>
        </section>

        {/* 추천 맛집 섹션 */}
        <section>
          <SectionHeader
            title="이번 주 인기 맛집"
            subtitle="가장 많은 사람들이 찾는 맛집"
            action={{
              label: "더보기",
              onClick: () => {},
            }}
          />
          {saveMessage && (
            <div className="mb-4 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
              {saveMessage}
            </div>
          )}

          {restaurantsLoading && (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              맛집을 불러오는 중입니다...
            </p>
          )}

          {!restaurantsLoading && restaurantsError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              {restaurantsError}
            </div>
          )}

          {!restaurantsLoading &&
            !restaurantsError &&
            restaurants.length === 0 && (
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
                isSaved={savedIds.has(restaurant.id)}
                saving={pendingId === restaurant.id}
                onToggleSave={async () => {
                  const message = await toggleSave(restaurant.id);
                  setSaveMessage(message ?? "");
                }}
                onDetail={() => navigate(`/restaurants/${restaurant.id}`)}
              />
            ))}
          </div>
        </section>

        {/* 밥 친구 모집 섹션 */}
        <section>
          <SectionHeader
            title="진행중인 모임"
            subtitle="같이 밥 먹을 친구를 찾아보세요"
            action={{
              label: "전체모임",
              onClick: () => {},
            }}
          />
          <div className="grid md:grid-cols-2 gap-6">
            {meetups.map((meetup, idx) => (
              <MeetupCard key={idx} {...meetup} />
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
