import { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Search } from 'lucide-react';

/**
 * 메인 화면 맛집 검색창.
 *
 * 상호명을 입력하면 맛집 지도 화면(/map?q=검색어)으로 이동해 결과를 지도와 목록으로 보여준다.
 * 지역(구 이름)이나 조건이 섞인 문장은 아래 AI 추천을 쓰도록 안내한다.
 */
export function SearchBar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/map?q=${encodeURIComponent(q)}` : '/map');
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto mb-8">
      <div className="flex items-center gap-2 bg-white dark:bg-gray-800 rounded-2xl px-4 py-2 shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
        <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="맛집 이름으로 검색 (예: 삼계탕, 라멘)"
          className="flex-1 bg-transparent py-2 text-gray-900 dark:text-white placeholder:text-gray-400 outline-none"
        />
        <button
          type="submit"
          className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2 px-5 text-sm font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all"
        >
          검색
        </button>
      </div>
    </form>
  );
}
