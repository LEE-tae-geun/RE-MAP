import { MapPin, Users, Star } from 'lucide-react';
import { useNavigate } from 'react-router';
import { SearchBar } from './SearchBar';
import type { HomeSummary } from '../api/home';

/** 숫자를 1,247 처럼 보여준다. 아직 불러오지 못했으면 '-' */
function formatCount(value: number | undefined): string {
  return value === undefined ? '-' : value.toLocaleString('ko-KR');
}

/**
 * 메인 상단 영역.
 *
 * 통계 숫자는 GET /api/home/summary 의 실제 값이다. (목업이던 값: 맛집 1,247 / 회원 3,891 / 리뷰 8,234)
 */
export function HeroSection({ summary }: { summary?: HomeSummary | null }) {
  const navigate = useNavigate();

  return (
    <section className="relative bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 py-16 overflow-hidden transition-colors duration-200">
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-orange-200/30 to-amber-200/30 dark:from-orange-500/10 dark:to-amber-500/10 rounded-full blur-3xl transition-colors" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-gradient-to-br from-yellow-200/30 to-amber-200/30 dark:from-yellow-500/10 dark:to-amber-500/10 rounded-full blur-3xl transition-colors" />
      
      <div className="relative max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <h1 className="text-5xl md:text-6xl font-bold mb-4">
            <span className="bg-gradient-to-r from-orange-600 via-amber-600 to-yellow-600 dark:from-orange-500 dark:via-amber-500 dark:to-yellow-500 bg-clip-text text-transparent">
              나만의 맛집 지도
            </span>
            <br />
            <span className="text-gray-900 dark:text-white transition-colors">를 그려보세요</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto transition-colors">
            숨은 맛집을 발견하고 공유하며, 새로운 밥 친구를 만나보세요
          </p>
        </div>

        {/* 맛집 탐색 검색창 */}
        <SearchBar />

        <div className="flex flex-wrap justify-center gap-8 mb-8">
          <div className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-2xl px-6 py-4 shadow-sm border border-transparent dark:border-gray-700 transition-colors">
            <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-xl flex items-center justify-center transition-colors">
              <MapPin className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white transition-colors">{formatCount(summary?.restaurant_count)}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">등록된 맛집</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-2xl px-6 py-4 shadow-sm border border-transparent dark:border-gray-700 transition-colors">
            <div className="w-12 h-12 bg-amber-100 dark:bg-amber-900/30 rounded-xl flex items-center justify-center transition-colors">
              <Users className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white transition-colors">{formatCount(summary?.user_count)}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">활동 회원</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-2xl px-6 py-4 shadow-sm border border-transparent dark:border-gray-700 transition-colors">
            <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl flex items-center justify-center transition-colors">
              <Star className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white transition-colors">{formatCount(summary?.review_count)}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">작성된 리뷰</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <button onClick={() => navigate('/map')} className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 px-8 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all duration-200">
            맛집 탐색하기
          </button>
          <button onClick={() => navigate('/meetups')} className="bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-xl py-3 px-8 font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border border-gray-200 dark:border-gray-700">
            모임 찾아보기
          </button>
        </div>
      </div>
    </section>
  );
}
