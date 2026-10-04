// import imgRectangle62 from "figma:asset/ffea420a7cf56fdb9c650d524a889249086affbf.png";
import { HeroSection } from "../components/HeroSection";
import { SectionHeader } from "../components/SectionHeader";
import { MeetupCard } from "../components/MeetupCard";
import { CategoryList } from "../components/CategoryList";
import { PopularRestaurant } from "../components/PopularRestaurant";
import { AIRecommendation } from "../components/AIRecommendation";
import { useNavigate } from "react-router";
import { useState, useEffect } from "react";
import { getHomeSummary, HomeSummary } from "../api/home";
import {
  getMeets,
  formatMeetDate,
  formatMeetTime,
  meetStatusLabel,
  Meet,
} from "../api/meet";

export function HomePage() {
  const navigate = useNavigate();

  // 메인 화면 숫자 (히어로 통계, 카테고리별 맛집 수)
  const [summary, setSummary] = useState<HomeSummary | null>(null);

  useEffect(() => {
    let cancelled = false;

    getHomeSummary()
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch(() => {
        if (!cancelled) setSummary(null);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // 카테고리 목록(이미지, 개수)은 CategoryList 컴포넌트로 옮겼다.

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

  // ------------------------------------------------------------------
  // 아래는 목업 모임 데이터입니다. 실제 모임 목록(GET /api/meets)으로 바꾸면서
  // 주석 처리했습니다.
  // ------------------------------------------------------------------
  // const meetups = [
  //   {
  //     title: "홍대 라멘 맛집 투어",
  //     date: "2026.04.05",
  //     time: "18:30",
  //     location: "홍대입구역 3번출구",
  //     currentCount: 2,
  //     maxCount: 4,
  //     description:
  //       "홍대 숨은 라멘 맛집 3곳을 함께 돌아볼 사람들을 모집합니다. 라멘 좋아하시는 분들 환영!",
  //     tags: ["라멘", "홍대", "저녁"],
  //     hostName: "라멘러버",
  //   },
  //   {
  //     title: "강남 디저트 카페 탐방",
  //     date: "2026.04.06",
  //     time: "15:00",
  //     location: "강남역 11번출구",
  //     currentCount: 3,
  //     maxCount: 5,
  //     description:
  //       "인스타그램에서 핫한 디저트 카페들을 함께 방문해요. 사진 찍는 것 좋아하시는 분들 모여라!",
  //     tags: ["디저트", "카페", "강남"],
  //     hostName: "스윗투스",
  //   },
  // ];

  // 진행 중인 모임 중 최근에 만든 2개를 보여준다.
  const [meetups, setMeetups] = useState<Meet[]>([]);

  useEffect(() => {
    let cancelled = false;

    getMeets({ status: "RECRUITING", size: 2 })
      .then((result) => {
        if (!cancelled) setMeetups(result.content);
      })
      .catch(() => {
        if (!cancelled) setMeetups([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <HeroSection summary={summary} />

      <main className="max-w-7xl mx-auto px-6 py-12 space-y-16">
        {/* AI 추천 검색 섹션 (입력, 추천 결과 표시까지 컴포넌트가 담당) */}
        <AIRecommendation />

        {/* 카테고리 섹션 */}
        <CategoryList counts={summary?.category_counts ?? null} />

        {/* 추천 맛집 섹션 */}
        <PopularRestaurant />

        {/* 밥 친구 모집 섹션 */}
        <section>
          <SectionHeader
            title="진행중인 모임"
            subtitle="같이 밥 먹을 친구를 찾아보세요"
            action={{
              label: "전체모임",
              onClick: () => navigate("/meetups"),
            }}
          />
          {meetups.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 text-center border border-gray-100 dark:border-gray-700 text-gray-500 dark:text-gray-400 transition-colors">
              지금 모집 중인 모임이 없습니다.
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {meetups.map((meetup) => (
                <MeetupCard
                  key={meetup.id}
                  title={meetup.title}
                  date={formatMeetDate(meetup.meeting_at)}
                  time={formatMeetTime(meetup.meeting_at)}
                  location={meetup.location}
                  currentCount={meetup.current_participants}
                  maxCount={meetup.max_participants}
                  description={meetup.description}
                  hostName={meetup.host_name}
                  statusLabel={meetStatusLabel(meetup)}
                  joined={meetup.joined}
                  to={`/meetups/${meetup.id}`}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
