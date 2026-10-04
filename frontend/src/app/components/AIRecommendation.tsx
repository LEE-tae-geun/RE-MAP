import { useState, FormEvent } from 'react';
import { useNavigate, Link } from 'react-router';
import { Sparkles, Search, ArrowRight, Star, MapPin } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../api/client';
import { recommendRestaurants, criteriaChips, RecommendationResult } from '../api/recommendation';

/**
 * AI 맞춤 맛집 추천 박스. 메인 페이지 상단에 들어간다.
 *
 * 자연어로 입력하면 POST /api/recommendations 로 보내고, 서버가 DB 에서 고른 맛집을 보여준다.
 * 추천 API 는 로그인이 필요해서, 로그인하지 않았으면 로그인 화면으로 보낸다.
 */
export function AIRecommendation() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [aiPrompt, setAiPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<RecommendationResult | null>(null);

  const suggestions = [
    '#비오는날_파전',
    '#소개팅_성공률_100%',
    '#스트레스_날리는_매운맛',
    '#조용한_혼밥',
  ];

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    const prompt = aiPrompt.trim();
    if (!prompt) return;

    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setLoading(true);
    setError('');
    try {
      setResult(await recommendRestaurants(prompt));
    } catch (err) {
      setResult(null);
      setError(err instanceof ApiError ? err.message : '추천을 받지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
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

        <form onSubmit={handleSubmit} className="relative">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            value={aiPrompt}
            maxLength={300}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="예) 비 오는 날 연인과 가기 좋은 분위기 있는 와인바 찾아줘"
            className="block w-full pl-12 pr-[120px] py-4 bg-gray-50/50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-2xl focus:bg-white dark:focus:bg-gray-800 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 dark:focus:ring-orange-900 transition-all text-base text-gray-900 dark:text-white placeholder:text-gray-400 outline-none"
          />
          <div className="absolute inset-y-2 right-2 flex items-center">
            <button
              type="submit"
              disabled={loading}
              className="bg-gradient-to-r from-orange-500 to-amber-600 text-white px-4 sm:px-6 py-2 rounded-xl text-sm font-semibold hover:shadow-lg hover:shadow-orange-500/30 transition-all flex items-center gap-2 h-full disabled:opacity-60"
            >
              <span className="hidden sm:inline">{loading ? '찾는 중...' : '추천받기'}</span>
              <span className="sm:hidden">{loading ? '...' : '검색'}</span>
              <ArrowRight className="w-4 h-4 hidden sm:block" />
            </button>
          </div>
        </form>

        <div className="flex flex-wrap gap-2 mt-4">
          {suggestions.map((tag) => (
            <button
              key={tag}
              onClick={() => setAiPrompt(tag.replace('#', '').replace(/_/g, ' '))}
              className="px-4 py-1.5 rounded-full text-xs font-medium bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-orange-300 dark:hover:border-orange-500 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
            >
              {tag}
            </button>
          ))}
        </div>

        {!isAuthenticated && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
            AI 추천은 로그인 후 이용할 수 있습니다.
          </p>
        )}

        {error && (
          <div className="mt-5 rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">이렇게 이해했어요</span>
              {criteriaChips(result.criteria).map((chip) => (
                <span
                  key={chip}
                  className="px-2.5 py-1 rounded-full text-xs font-medium bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300"
                >
                  {chip}
                </span>
              ))}
              <span className="ml-auto text-[11px] text-gray-400">
                {result.analyzed_by === 'AI' ? 'AI 분석' : '키워드 분석'}
              </span>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">{result.message}</p>

            <ul className="space-y-3">
              {result.recommendations.map(({ restaurant, reason }, idx) => (
                <li key={restaurant.id}>
                  <Link
                    to={`/restaurants/${restaurant.id}`}
                    className="flex gap-4 p-3 rounded-2xl border border-gray-100 dark:border-gray-700 hover:border-orange-200 dark:hover:border-orange-700 hover:bg-orange-50/40 dark:hover:bg-gray-700/40 transition-colors"
                  >
                    {restaurant.image_url ? (
                      <img
                        src={restaurant.image_url}
                        alt={restaurant.name}
                        className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center flex-shrink-0">
                        <span className="text-white text-xl font-bold">{restaurant.name.charAt(0)}</span>
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-orange-600 dark:text-orange-400">{idx + 1}</span>
                        <h3 className="font-semibold text-gray-900 dark:text-white truncate">{restaurant.name}</h3>
                        <span className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">{restaurant.category}</span>
                        {restaurant.avg_rating > 0 && (
                          <span className="flex items-center gap-0.5 text-xs text-gray-600 dark:text-gray-300 flex-shrink-0">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {restaurant.avg_rating}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">{reason}</p>
                      <p className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 mt-1 truncate">
                        <MapPin className="w-3 h-3 flex-shrink-0" />
                        {restaurant.address}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
