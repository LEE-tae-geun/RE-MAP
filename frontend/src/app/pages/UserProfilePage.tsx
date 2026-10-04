import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import { ArrowLeft, UserPlus, UserCheck, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../api/client';
import {
  getFollowStats,
  getFollowers,
  getFollowings,
  follow,
  unfollow,
  FollowStats,
  FollowUser,
} from '../api/follow';

type Tab = 'followers' | 'followings';

/**
 * 다른 회원의 프로필과 팔로우.
 *
 * 게시글 작성자, 댓글 작성자, 모임 참여자 이름을 누르면 이 화면으로 온다.
 * 이메일 같은 개인정보는 보여주지 않고 이름과 팔로우 현황만 보여준다.
 */
export function UserProfilePage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, initializing } = useAuth();
  const id = Number(userId);

  const [stats, setStats] = useState<FollowStats | null>(null);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState<Tab>('followers');
  const [people, setPeople] = useState<FollowUser[]>([]);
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
    try {
      const result = tab === 'followers' ? await getFollowers(id) : await getFollowings(id);
      setPeople(result.content);
    } catch {
      setPeople([]);
    }
  }, [id, tab]);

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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{stats.user_name}</h1>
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
            {stats.is_following ? '팔로잉' : '팔로우'}
          </button>
        )}
      </div>

      <div className="flex gap-2 mb-4">
        {(['followers', 'followings'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              tab === t
                ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
            }`}
          >
            {t === 'followers' ? '팔로워' : '팔로잉'}
          </button>
        ))}
      </div>

      {people.length === 0 ? (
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
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
