import { SectionHeader } from '../components/SectionHeader';
import { Calendar, MessageCircle, Search, Pencil, FileText, PlayCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../api/client';
import {
  getBoards,
  getMyBoards,
  getFollowingBoards,
  formatBoardDate,
  BoardSummary,
  BoardCategoryCode,
  BOARD_CATEGORIES,
} from '../api/board';

/* 목업 시절 게시글 형태. board 테이블에 카테고리/이미지/조회수/좋아요가 없어 실제 데이터에서는 쓰지 않는다. */
// interface BlogPost {
//   id: number;
//   title: string;
//   excerpt: string;
//   content: string;
//   author: string;
//   authorAvatar?: string;
//   date: string;
//   views: number;
//   likes: number;
//   comments: number;
//   image: string;
//   tags: string[];
//   category: string;
// }

const PAGE_SIZE = 10;

type Scope = '전체 글' | '팔로잉' | '내가 쓴 글';

export function BlogPage() {
  const navigate = useNavigate();
  const { isAuthenticated, initializing } = useAuth();

  // 카테고리 (전체 / 맛집후기 / 레시피 / 음식 이야기 / 맛집 여행 / 추천)
  // 목업이던 카테고리: ['전체', '맛집 후기', '레시피', '음식 이야기', '여행', '추천']
  // 게시글 상세의 카테고리 배지를 누르면 /blog?category=RECIPE 처럼 들어온다.
  const [searchParams] = useSearchParams();
  const initialCategory = BOARD_CATEGORIES.find((c) => c.code === searchParams.get('category'))?.code ?? 'ALL';
  const [category, setCategory] = useState<BoardCategoryCode | 'ALL'>(initialCategory);
  // '전체 글 / 내가 쓴 글' 은 카테고리와 함께 걸 수 있다.
  const [scope, setScope] = useState<Scope>('전체 글');
  const scopes: Scope[] = ['전체 글', '팔로잉', '내가 쓴 글'];

  const [searchQuery, setSearchQuery] = useState('');
  // 입력할 때마다 요청하지 않도록 잠깐 멈췄을 때만 검색어로 반영한다.
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(0);

  const [posts, setPosts] = useState<BoardSummary[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // ------------------------------------------------------------------
  // 아래는 API 연동 전 목업 데이터입니다. 실제 게시글(GET /api/boards)로
  // 바꾸면서 주석 처리했습니다.
  // ------------------------------------------------------------------
  // const blogPosts: BlogPost[] = [
  //   {
  //     id: 1,
  //     title: "성수동 숨은 맛집 3곳 탐방기",
  //     excerpt: "핫플레이스 성수동에서 발견한 정말 맛있는 맛집 3곳을 소개합니다. SNS에는 잘 알려지지 않았지만 현지인들이 즐겨 찾는 곳들이에요.",
  //     content: "",
  //     author: "맛집헌터",
  //     date: "2026.04.10",
  //     views: 1247,
  //     likes: 89,
  //     comments: 24,
  //     image: "https://images.unsplash.com/photo-1761315413256-e149b40f577b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxnb3VybWV0JTIwYnVyZ2VyJTIwZm9vZCUyMHBob3RvZ3JhcGh5fGVufDF8fHx8MTc3NTE4ODkzM3ww&ixlib=rb-4.1.0&q=80&w=1080",
  //     tags: ['성수동', '맛집탐방', '현지맛집'],
  //     category: '맛집 후기'
  //   },
  //   {
  //     id: 2,
  //     title: "집에서 만드는 정통 이탈리안 파스타",
  //     excerpt: "레스토랑 부럽지 않은 파스타를 집에서 만드는 방법을 공유합니다. 생각보다 간단하고 재료도 구하기 쉬워요!",
  //     content: "",
  //     author: "쿠킹마스터",
  //     date: "2026.04.09",
  //     views: 2103,
  //     likes: 156,
  //     comments: 37,
  //     image: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwYXN0YSUyMGNhcmJvbmFyYXxlbnwxfHx8fDE3NzUyNDQzNTB8MA&ixlib=rb-4.1.0&q=80&w=1080",
  //     tags: ['레시피', '파스타', '이탈리안'],
  //     category: '레시피'
  //   },
  //   {
  //     id: 3,
  //     title: "강남 오마카세 코스 완벽 가이드",
  //     excerpt: "가격대별 강남 오마카세 맛집을 정리했습니다. 특별한 날 방문하기 좋은 곳부터 가성비 좋은 곳까지!",
  //     content: "",
  //     author: "스시러버",
  //     date: "2026.04.08",
  //     views: 3421,
  //     likes: 203,
  //     comments: 52,
  //     image: "https://images.unsplash.com/photo-1774635800472-41eaa93c1453?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdXNoaSUyMHBsYXR0ZXIlMjBqYXBhbmVzZXxlbnwxfHx8fDE3NzUyMzY4Nzl8MA&ixlib=rb-4.1.0&q=80&w=1080",
  //     tags: ['오마카세', '강남', '일식'],
  //     category: '맛집 후기'
  //   },
  //   {
  //     id: 4,
  //     title: "커피 한잔의 여유, 제주도 카페 투어",
  //     excerpt: "제주도 여행 중 들렀던 감성 넘치는 카페들을 소개합니다. 바다 뷰가 아름다운 곳들 위주로!",
  //     content: "",
  //     author: "제주댁",
  //     date: "2026.04.07",
  //     views: 1876,
  //     likes: 142,
  //     comments: 29,
  //     image: "https://images.unsplash.com/photo-1687748025388-ce0e6e900805?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb2ZmZWUlMjBjYWZlJTIwYWVzdGhldGljfGVufDF8fHx8MTc3NTE4MzA3M3ww&ixlib=rb-4.1.0&q=80&w=1080",
  //     tags: ['제주도', '카페', '여행'],
  //     category: '여행'
  //   },
  //   {
  //     id: 5,
  //     title: "한식의 재발견: 전통 한정식의 매력",
  //     excerpt: "요즘 뜨고 있는 모던 한식당에서 전통 한정식을 경험했습니다. 우리 음식의 아름다움을 다시 느낄 수 있었어요.",
  //     content: "",
  //     author: "푸드큐레이터",
  //     date: "2026.04.06",
  //     views: 1532,
  //     likes: 98,
  //     comments: 18,
  //     image: "https://images.unsplash.com/photo-1770143670427-875bd44fd9c7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxrb3JlYW4lMjBmb29kJTIwcmVzdGF1cmFudCUyMGludGVyaW9yfGVufDF8fHx8MTc3NTI0NDIwMHww&ixlib=rb-4.1.0&q=80&w=1080",
  //     tags: ['한식', '한정식', '전통'],
  //     category: '음식 이야기'
  //   },
  //   {
  //     id: 6,
  //     title: "브런치 카페 베스트 5 추천",
  //     excerpt: "주말 아침을 책임질 브런치 카페 5곳을 엄선했습니다. 모두 직접 다녀온 곳이니 믿고 가셔도 됩니다!",
  //     content: "",
  //     author: "브런치맨",
  //     date: "2026.04.05",
  //     views: 2654,
  //     likes: 178,
  //     comments: 41,
  //     image: "https://images.unsplash.com/photo-1533777857889-4be7c70b33f7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxicnVuY2glMjBmb29kfGVufDF8fHx8MTc3NTI0NDM1MHww&ixlib=rb-4.1.0&q=80&w=1080",
  //     tags: ['브런치', '카페', '추천'],
  //     category: '추천'
  //   }
  // ];
  //
  // const filteredPosts = selectedCategory === '전체'
  //   ? blogPosts
  //   : blogPosts.filter(post => post.category === selectedCategory);

  useEffect(() => {
    const timer = setTimeout(() => {
      setKeyword(searchQuery.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    if (initializing) return;

    // 팔로잉 글, 내가 쓴 글은 로그인이 필요하다.
    if (scope !== '전체 글' && !isAuthenticated) {
      setPosts([]);
      setTotalPages(0);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError('');

    const categoryParam = category === 'ALL' ? undefined : category;
    const request =
      scope === '내가 쓴 글'
        ? getMyBoards({ category: categoryParam, page, size: PAGE_SIZE })
        : scope === '팔로잉'
          ? getFollowingBoards({ keyword, category: categoryParam, page, size: PAGE_SIZE })
          : getBoards({ keyword, category: categoryParam, page, size: PAGE_SIZE });

    request
      .then((result) => {
        if (cancelled) return;
        // 내가 쓴 글은 서버 검색을 지원하지 않아 화면에서 거른다.
        const content =
          scope === '내가 쓴 글' && keyword
            ? result.content.filter(
                (p) => p.title.includes(keyword) || p.excerpt.includes(keyword),
              )
            : result.content;
        setPosts(content);
        setTotalPages(result.total_pages);
      })
      .catch((error) => {
        if (cancelled) return;
        setPosts([]);
        setLoadError(error instanceof ApiError ? error.message : '게시글을 불러오지 못했습니다.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [scope, category, keyword, page, isAuthenticated, initializing]);

  // 글쓰기는 사진/동영상을 넣을 수 있는 에디터 페이지에서 한다.
  const handleOpenWrite = () => {
    navigate(isAuthenticated ? '/blog/write' : '/login');
  };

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
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 sticky top-24 transition-colors">
            <button
              onClick={handleOpenWrite}
              className="w-full bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 px-4 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all duration-200 flex items-center justify-center gap-2 mb-6"
            >
              <Pencil className="w-4 h-4" />
              글쓰기
            </button>

            <div className="mb-6">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="제목, 내용, 작성자 검색..."
                  className="w-full bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white rounded-xl pl-10 pr-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 focus:border-orange-300 focus:ring-2 focus:ring-orange-100 dark:focus:ring-orange-900/40 outline-none transition-all"
                />
              </div>
            </div>

            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">카테고리</h3>
              <div className="space-y-1">
                {[{ code: 'ALL' as const, label: '전체' }, ...BOARD_CATEGORIES].map((item) => (
                  <button
                    key={item.code}
                    onClick={() => {
                      setCategory(item.code);
                      setPage(0);
                    }}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      category === item.code
                        ? 'bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">게시글</h3>
              <div className="space-y-1">
                {scopes.map((item) => (
                  <button
                    key={item}
                    onClick={() => {
                      setScope(item);
                      setPage(0);
                    }}
                    className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      scope === item
                        ? 'bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300'
                        : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* 인기 태그는 board 테이블에 태그가 없어 숨겼다. 누르면 같은 단어로 검색한다. */}
            <div className="mt-6 pt-6 border-t border-gray-100 dark:border-gray-700">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">추천 검색어</h3>
              <div className="flex flex-wrap gap-2">
                {['맛집', '후기', '카페', '오마카세', '라멘'].map((tag) => (
                  <span
                    key={tag}
                    onClick={() => setSearchQuery(tag)}
                    className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-3 py-1 rounded-full text-xs font-medium hover:bg-orange-50 hover:text-orange-700 transition-colors cursor-pointer"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </aside>

        <div className="flex-1">
          {loading ? (
            <p className="text-gray-500 dark:text-gray-400 py-12 text-center">게시글을 불러오는 중입니다...</p>
          ) : loadError ? (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 p-6 text-center text-rose-700 dark:text-rose-300">
              {loadError}
            </div>
          ) : scope !== '전체 글' && !isAuthenticated ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-100 dark:border-gray-700">
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                {scope === '팔로잉'
                  ? '로그인하면 팔로우한 사람들의 글을 모아 볼 수 있습니다.'
                  : '로그인하면 내가 쓴 글을 볼 수 있습니다.'}
              </p>
              <button
                onClick={() => navigate('/login')}
                className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2 px-6 font-semibold"
              >
                로그인
              </button>
            </div>
          ) : posts.length === 0 ? (
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-100 dark:border-gray-700">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400">
                {keyword || category !== 'ALL'
                  ? '조건에 맞는 글이 없습니다.'
                  : scope === '팔로잉'
                    ? '팔로우한 사람들의 글이 아직 없습니다. 글 작성자 이름 옆의 팔로우 버튼으로 관심 있는 사람을 팔로우해보세요.'
                    : '아직 게시글이 없습니다. 첫 글을 써보세요!'}
              </p>
            </div>
          ) : (
            <div className="grid gap-6">
              {posts.map((post) => (
                <article
                  key={post.id}
                  onClick={() => navigate(`/blog/${post.id}`)}
                  className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 dark:border-gray-700 group cursor-pointer"
                >
                  <div className="md:flex">
                    {/* 본문의 첫 사진을 대표 사진으로 쓴다. 사진이 없으면 제목 첫 글자로 대신한다. */}
                    <div className="relative md:w-56 h-40 md:h-auto flex-shrink-0 overflow-hidden bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center">
                      {post.thumbnail_url ? (
                        <img
                          src={post.thumbnail_url}
                          alt={post.title}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <span className="text-white text-5xl font-bold opacity-90 group-hover:scale-110 transition-transform duration-500">
                          {post.title.charAt(0)}
                        </span>
                      )}
                      {post.has_video && (
                        <span className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/60 text-white text-xs font-medium rounded-full px-2 py-0.5">
                          <PlayCircle className="w-3.5 h-3.5" />
                          동영상
                        </span>
                      )}
                    </div>

                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 px-3 py-1 rounded-full text-xs font-semibold">
                          {post.category_name}
                        </span>
                        <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>{formatBoardDate(post.created_at)}</span>
                        </div>
                      </div>

                      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3 group-hover:text-orange-600 transition-colors">
                        {post.title}
                      </h2>

                      <p className="text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
                        {post.excerpt}
                      </p>

                      <div className="mt-auto pt-4 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
                        {/* 작성자를 누르면 글이 아니라 작성자 프로필로 간다. */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/users/${post.user_id}`);
                          }}
                          className="flex items-center gap-3 group/author"
                        >
                          <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-amber-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
                            {post.user_name[0]}
                          </div>
                          <span className="text-sm font-medium text-gray-900 dark:text-white group-hover/author:text-orange-600">
                            {post.user_name}
                          </span>
                        </button>

                        {/* 조회수/좋아요는 DB 에 없어 댓글 수만 보여준다. */}
                        <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                          <div className="flex items-center gap-1">
                            <MessageCircle className="w-4 h-4" />
                            <span>{post.comment_count}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-10 h-10 rounded-xl font-semibold transition-all ${
                    p === page
                      ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-500/30'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:border-orange-300 hover:bg-orange-50'
                  }`}
                >
                  {p + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

    </main>
  );
}
