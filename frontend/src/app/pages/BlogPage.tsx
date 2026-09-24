import { SectionHeader } from '../components/SectionHeader';
import { Calendar, Eye, Heart, MessageCircle, Search, Pencil } from 'lucide-react';
import { useState } from 'react';

interface BlogPost {
  id: number;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  authorAvatar?: string;
  date: string;
  views: number;
  likes: number;
  comments: number;
  image: string;
  tags: string[];
  category: string;
}

export function BlogPage() {
  const [selectedCategory, setSelectedCategory] = useState('전체');

  const categories = ['전체', '맛집 후기', '레시피', '음식 이야기', '여행', '추천'];

  const blogPosts: BlogPost[] = [
    {
      id: 1,
      title: "성수동 숨은 맛집 3곳 탐방기",
      excerpt: "핫플레이스 성수동에서 발견한 정말 맛있는 맛집 3곳을 소개합니다. SNS에는 잘 알려지지 않았지만 현지인들이 즐겨 찾는 곳들이에요.",
      content: "",
      author: "맛집헌터",
      date: "2026.04.10",
      views: 1247,
      likes: 89,
      comments: 24,
      image: "https://images.unsplash.com/photo-1761315413256-e149b40f577b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnb3VybWV0JTIwYnVyZ2VyJTIwZm9vZCUyMHBob3RvZ3JhcGh5fGVufDF8fHx8MTc3NTE4ODkzM3ww&ixlib=rb-4.1.0&q=80&w=1080",
      tags: ['성수동', '맛집탐방', '현지맛집'],
      category: '맛집 후기'
    },
    {
      id: 2,
      title: "집에서 만드는 정통 이탈리안 파스타",
      excerpt: "레스토랑 부럽지 않은 파스타를 집에서 만드는 방법을 공유합니다. 생각보다 간단하고 재료도 구하기 쉬워요!",
      content: "",
      author: "쿠킹마스터",
      date: "2026.04.09",
      views: 2103,
      likes: 156,
      comments: 37,
      image: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwYXN0YSUyMGNhcmJvbmFyYXxlbnwxfHx8fDE3NzUyNDQzNTB8MA&ixlib=rb-4.1.0&q=80&w=1080",
      tags: ['레시피', '파스타', '이탈리안'],
      category: '레시피'
    },
    {
      id: 3,
      title: "강남 오마카세 코스 완벽 가이드",
      excerpt: "가격대별 강남 오마카세 맛집을 정리했습니다. 특별한 날 방문하기 좋은 곳부터 가성비 좋은 곳까지!",
      content: "",
      author: "스시러버",
      date: "2026.04.08",
      views: 3421,
      likes: 203,
      comments: 52,
      image: "https://images.unsplash.com/photo-1774635800472-41eaa93c1453?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdXNoaSUyMHBsYXR0ZXIlMjBqYXBhbmVzZXxlbnwxfHx8fDE3NzUyMzY4Nzl8MA&ixlib=rb-4.1.0&q=80&w=1080",
      tags: ['오마카세', '강남', '일식'],
      category: '맛집 후기'
    },
    {
      id: 4,
      title: "커피 한잔의 여유, 제주도 카페 투어",
      excerpt: "제주도 여행 중 들렀던 감성 넘치는 카페들을 소개합니다. 바다 뷰가 아름다운 곳들 위주로!",
      content: "",
      author: "제주댁",
      date: "2026.04.07",
      views: 1876,
      likes: 142,
      comments: 29,
      image: "https://images.unsplash.com/photo-1687748025388-ce0e6e900805?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb2ZmZWUlMjBjYWZlJTIwYWVzdGhldGljfGVufDF8fHx8MTc3NTE4MzA3M3ww&ixlib=rb-4.1.0&q=80&w=1080",
      tags: ['제주도', '카페', '여행'],
      category: '여행'
    },
    {
      id: 5,
      title: "한식의 재발견: 전통 한정식의 매력",
      excerpt: "요즘 뜨고 있는 모던 한식당에서 전통 한정식을 경험했습니다. 우리 음식의 아름다움을 다시 느낄 수 있었어요.",
      content: "",
      author: "푸드큐레이터",
      date: "2026.04.06",
      views: 1532,
      likes: 98,
      comments: 18,
      image: "https://images.unsplash.com/photo-1770143670427-875bd44fd9c7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxrb3JlYW4lMjBmb29kJTIwcmVzdGF1cmFudCUyMGludGVyaW9yfGVufDF8fHx8MTc3NTI0NDIwMHww&ixlib=rb-4.1.0&q=80&w=1080",
      tags: ['한식', '한정식', '전통'],
      category: '음식 이야기'
    },
    {
      id: 6,
      title: "브런치 카페 베스트 5 추천",
      excerpt: "주말 아침을 책임질 브런치 카페 5곳을 엄선했습니다. 모두 직접 다녀온 곳이니 믿고 가셔도 됩니다!",
      content: "",
      author: "브런치맨",
      date: "2026.04.05",
      views: 2654,
      likes: 178,
      comments: 41,
      image: "https://images.unsplash.com/photo-1533777857889-4be7c70b33f7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxicnVuY2glMjBmb29kfGVufDF8fHx8MTc3NTI0NDM1MHww&ixlib=rb-4.1.0&q=80&w=1080",
      tags: ['브런치', '카페', '추천'],
      category: '추천'
    }
  ];

  const filteredPosts = selectedCategory === '전체'
    ? blogPosts
    : blogPosts.filter(post => post.category === selectedCategory);

  return (
    <main className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-8">
        <SectionHeader
          title="블로그"
          subtitle="맛집과 음식에 대한 다양한 이야기"
        />
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        <aside className="w-full md:w-64 flex-shrink-0">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 sticky top-24">
            <button className="w-full bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 px-4 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all duration-200 flex items-center justify-center gap-2 mb-6">
              <Pencil className="w-4 h-4" />
              글쓰기
            </button>

            <div className="mb-6">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="검색..."
                  className="w-full bg-gray-50 rounded-xl pl-10 pr-4 py-2.5 text-sm border border-gray-200 focus:border-orange-300 focus:ring-2 focus:ring-orange-100 outline-none transition-all"
                />
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-3">카테고리</h3>
              <div className="space-y-1">
                {categories.map((category) => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      selectedCategory === category
                        ? 'bg-orange-50 text-orange-700'
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">인기 태그</h3>
              <div className="flex flex-wrap gap-2">
                {['맛집', '레시피', '카페', '브런치', '여행'].map((tag) => (
                  <span
                    key={tag}
                    className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-xs font-medium hover:bg-orange-50 hover:text-orange-700 transition-colors cursor-pointer"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </aside>

        <div className="flex-1">
          <div className="grid gap-6">
            {filteredPosts.map((post) => (
              <article
                key={post.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 group cursor-pointer"
              >
                <div className="md:flex">
                  <div className="md:w-80 h-56 md:h-auto flex-shrink-0 overflow-hidden">
                    <img
                      src={post.image}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>

                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="bg-orange-50 text-orange-700 px-3 py-1 rounded-full text-xs font-semibold">
                        {post.category}
                      </span>
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{post.date}</span>
                      </div>
                    </div>

                    <h2 className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-orange-600 transition-colors">
                      {post.title}
                    </h2>

                    <p className="text-gray-600 mb-4 line-clamp-2">
                      {post.excerpt}
                    </p>

                    <div className="flex flex-wrap gap-2 mb-4">
                      {post.tags.map((tag) => (
                        <span
                          key={tag}
                          className="bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg text-xs font-medium"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto pt-4 border-t border-gray-100 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-amber-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                          {post.author[0]}
                        </div>
                        <span className="text-sm font-medium text-gray-900">{post.author}</span>
                      </div>

                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <Eye className="w-4 h-4" />
                          <span>{post.views.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Heart className="w-4 h-4" />
                          <span>{post.likes}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MessageCircle className="w-4 h-4" />
                          <span>{post.comments}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-8 flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((page) => (
              <button
                key={page}
                className={`w-10 h-10 rounded-xl font-semibold transition-all ${
                  page === 1
                    ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-500/30'
                    : 'bg-white text-gray-700 border border-gray-200 hover:border-orange-300 hover:bg-orange-50'
                }`}
              >
                {page}
              </button>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
