import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import { ArrowLeft, UserPlus, UserCheck, Users, FileText, MapPin, MessageCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../api/client';
import { followLabel, MutualBadge } from '../components/FollowButton';
import {
  getFollowStats,
  getFollowers,
  getFollowings,
  follow,
  unfollow,
  FollowStats,
  FollowUser,
} from '../api/follow';
import { getBoards, formatBoardDate, BoardSummary } from '../api/board';
import { getPublicMaps, MapSummary } from '../api/map';

type Tab = 'boards' | 'maps' | 'followers' | 'followings';

const TAB_LABELS: Record<Tab, string> = {
  boards: '글',
  maps: '공개 지도',
  followers: '팔로워',
  followings: '팔로잉',
};

/** 글/지도 탭에서 한 번에 가져오는 개수 */
const CONTENT_SIZE = 50;

/**
 * 다른 회원의 프로필과 팔로우.
 *
 * 게시글 작성자, 댓글 작성자, 모임 참여자 이름을 누르면 이 화면으로 온다.
 * 이메일 같은 개인정보는 보여주지 않고 이름, 팔로우 현황, 이 회원이 쓴 글과 공개 지도를 보여준다.
 * (비공개 지도는 본인 프로필이어도 여기 나오지 않는다. 내 지도는 '내 맛집' 에서 본다)
 */
export function UserProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, initializing } = useAuth();
  const id = Number(userId);

  const [stats, setStats] = useState<FollowStats | null>(null);
  const [loadError, setLoadError] = useState('');
  // 팔로우한 사람의 프로필에 들어오면 그 사람이 쓴 글부터 보여준다.
  const [tab, setTab] = useState<Tab>('boards');
  const [people, setPeople] = useState<FollowUser[]>([]);
  const [boards, setBoards] = useState<BoardSummary[]>([]);
  const [maps, setMaps] = useState<MapSummary[]>([]);
  /** 글 수, 공개 지도 수. 탭에 숫자로 보여준다. */
  const [contentCounts, setContentCounts] = useState<{ boards: number | null; maps: number | null }>({
    boards: null,
    maps: null,
  });
  const [contentLoading, setContentLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  const loadStats = useCallback(async () => {
    try {
      setStats(await getFollowStats(id));
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : '회원 정보를 불러오지 못했습니다.');
    }
  }, [id]);

  const loadPeople = useCallback(async () => {
    if (tab !== 'followers' && tab !== 'followings') return;
    try {
      const result = tab === 'followers' ? await getFollowers(id) : await getFollowings(id);
      setPeople(result.content);
    } catch {
      setPeople([]);
    }
  }, [id, tab]);

  // 글 수와 공개 지도 수는 탭과 관계없이 처음에 한 번 가져온다. 글/지도 목록도 이때 같이 받아 둔다.
  useEffect(() => {
    if (!Number.isFinite(id)) return;
    let cancelled = false;
    setContentLoading(true);
    setContentCounts({ boards: null, maps: null });
    Promise.allSettled([
      getBoards({ userId: id, size: CONTENT_SIZE }),
      getPublicMaps({ ownerId: id, size: CONTENT_SIZE }),
    ]).then(([boardResult, mapResult]) => {
      if (cancelled) return;
      if (boardResult.status === 'fulfilled') setBoards(boardResult.value.content);
      if (mapResult.status === 'fulfilled') setMaps(mapResult.value.content);
      setContentCounts({
        boards: boardResult.status === 'fulfilled' ? boardResult.value.total_elements : null,
        maps: mapResult.status === 'fulfilled' ? mapResult.value.total_elements : null,
      });
      setContentLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (initializing) return;
    if (!Number.isFinite(id)) {
      setLoadError('잘못된 주소입니다.');
      return;
    }
    loadStats();
  }, [id, initializing, loadStats]);

  useEffect(() => {
    if (initializing || !Number.isFinite(id)) return;
    loadPeople();
  }, [id, initializing, loadPeople]);

  /** 팔로우 / 언팔로우. 끝나면 수와 목록을 다시 불러온다. */
  const toggleFollow = async (targetId: number, following: boolean) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setPending(true);
    setMessage('');
    try {
      if (following) {
        await unfollow(targetId);
      } else {
        await follow(targetId);
      }
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : '요청을 처리하지 못했습니다.');
    } finally {
      await Promise.all([loadStats(), loadPeople()]);
      setPending(false);
    }
  };

  if (loadError) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-12">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-100 dark:border-gray-700">
          <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-300">{loadError}</p>
        </div>
      </main>
    );
  }

  if (!stats) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-12">
        <p className="text-gray-500 dark:text-gray-400">불러오는 중입니다...</p>
      </main>
    );
  }

  const followButtonClass = (following: boolean) =>
    `flex items-center gap-1.5 rounded-xl py-2 px-4 text-sm font-semibold transition-all disabled:opacity-60 ${
      following
        ? 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
        : 'bg-gradient-to-r from-orange-500 to-amber-600 text-white hover:shadow-lg hover:shadow-orange-500/50'
    }`;

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-orange-600 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        뒤로
      </button>

      {message && (
        <div className="mb-6 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {message}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100 dark:border-gray-700 mb-6 flex flex-wrap items-center gap-6 transition-colors">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white text-3xl font-bold overflow-hidden">
          {stats.profile_image ? (
            <img src={stats.profile_image} alt={stats.user_name} className="w-full h-full object-cover" />
          ) : (
            stats.user_name.charAt(0)
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
            {stats.user_name}
            <MutualBadge isFollowing={stats.is_following} followsMe={stats.follows_me} />
          </h1>
          <div className="flex gap-5 text-sm">
            <button onClick={() => setTab('followers')} className="text-gray-600 dark:text-gray-300">
              팔로워 <span className="font-bold text-gray-900 dark:text-white">{stats.follower_count}</span>
            </button>
            <button onClick={() => setTab('followings')} className="text-gray-600 dark:text-gray-300">
              팔로잉 <span className="font-bold text-gray-900 dark:text-white">{stats.following_count}</span>
            </button>
          </div>
        </div>

        {stats.is_me ? (
          <Link
            to="/mypage"
            className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl py-2 px-4 text-sm font-semibold"
          >
            마이페이지
          </Link>
        ) : (
          <button
            onClick={() => toggleFollow(stats.user_id, stats.is_following)}
            disabled={pending}
            className={followButtonClass(stats.is_following)}
          >
            {stats.is_following ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            {followLabel(stats.is_following, stats.follows_me)}
          </button>
        )}
      </div>

      <div className="flex gap-2 mb-4">
        {(['boards', 'maps', 'followers', 'followings'] as Tab[]).map((t) => {
          const count =
            t === 'boards'
              ? contentCounts.boards
              : t === 'maps'
                ? contentCounts.maps
                : t === 'followers'
                  ? stats.follower_count
                  : stats.following_count;
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                tab === t
                  ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
              }`}
            >
              {TAB_LABELS[t]}
              {count !== null && <span className="ml-1 opacity-80">{count}</span>}
            </button>
          );
        })}
      </div>

      {tab === 'boards' ? (
        contentLoading ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 py-8 text-center">불러오는 중입니다...</p>
        ) : boards.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 py-8 text-center">아직 쓴 글이 없습니다.</p>
        ) : (
          <ul className="space-y-2">
            {boards.map((post) => (
              <li key={post.id}>
                <Link
                  to={`/blog/${post.id}`}
                  className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 flex gap-4 hover:border-orange-200 dark:hover:border-orange-500/50 transition-colors"
                >
                  <div className="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center">
                    {post.thumbnail_url ? (
                      <img src={post.thumbnail_url} alt={post.title} loading="lazy" className="w-full h-full object-cover" />
                    ) : (
                      <FileText className="w-6 h-6 text-white" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 text-xs">
                      <span className="bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 px-2 py-0.5 rounded-full font-semibold">
                        {post.category_name}
                      </span>
                      <span className="text-gray-500 dark:text-gray-400">{formatBoardDate(post.created_at)}</span>
                    </div>
                    <p className="font-semibold text-gray-900 dark:text-white truncate">{post.title}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{post.excerpt}</p>
                  </div>
                  <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 self-center">
                    <MessageCircle className="w-3.5 h-3.5" />
                    {post.comment_count}
                  </span>
                </Link>
              </li>
            ))}
            {contentCounts.boards !== null && contentCounts.boards > boards.length && (
              <li className="text-xs text-gray-500 dark:text-gray-400 text-center pt-2">
                최근 글 {boards.length}개를 보여주고 있습니다.
              </li>
            )}
          </ul>
        )
      ) : tab === 'maps' ? (
        contentLoading ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 py-8 text-center">불러오는 중입니다...</p>
        ) : maps.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400 py-8 text-center">공개한 지도가 없습니다.</p>
        ) : (
          <ul className="grid sm:grid-cols-2 gap-3">
            {maps.map((map) => (
              <li key={map.id}>
                <Link
                  to={`/maps/${map.id}`}
                  className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 flex items-center gap-3 hover:border-orange-200 dark:hover:border-orange-500/50 transition-colors"
                >
                  <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white truncate">{map.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">맛집 {map.restaurant_count}곳</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : people.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400 py-8 text-center">
          {tab === 'followers' ? '아직 팔로워가 없습니다.' : '아직 팔로우한 사람이 없습니다.'}
        </p>
      ) : (
        <ul className="space-y-2">
          {people.map((person) => (
            <li
              key={person.user_id}
              className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 flex items-center gap-3 transition-colors"
            >
              <Link
                to={`/users/${person.user_id}`}
                className="flex items-center gap-3 flex-1 min-w-0"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center text-white font-semibold">
                  {person.user_name.charAt(0)}
                </div>
                <span className="font-semibold text-gray-900 dark:text-white truncate">{person.user_name}</span>
                <MutualBadge isFollowing={person.is_following} followsMe={person.follows_me} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
