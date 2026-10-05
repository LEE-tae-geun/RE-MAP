import { useEffect, useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router';
import { UserPlus, UserCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { follow, unfollow, getFollowStats } from '../api/follow';

/** 팔로우 버튼 문구. 상대가 나를 팔로우 중이면 맞팔로우로 안내한다. */
export function followLabel(isFollowing: boolean, followsMe: boolean): string {
  if (isFollowing) return followsMe ? '맞팔로우' : '팔로잉';
  return followsMe ? '맞팔로우하기' : '팔로우';
}

/**
 * 글 작성자, 지도 주인, 모임 주최자 이름 옆에 붙이는 작은 팔로우 버튼.
 *
 * 프로필에 들어가지 않고 바로 팔로우/언팔로우할 수 있다.
 * - 내 자신이면 보이지 않는다.
 * - 로그인하지 않았으면 누를 때 로그인 화면으로 보낸다.
 * - 처음 상태는 follow-stats 로 한 번 가져오고, 누른 뒤에는 서버 응답으로 바꾼다.
 */
export function FollowButton({ userId, className = '' }: { userId: number; className?: string }) {
  const { isAuthenticated, user, initializing } = useAuth();
  const navigate = useNavigate();

  const [isFollowing, setIsFollowing] = useState(false);
  const [followsMe, setFollowsMe] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [pending, setPending] = useState(false);

  const isMe = user?.id === userId;

  useEffect(() => {
    if (initializing || !isAuthenticated || isMe) return;
    let cancelled = false;
    getFollowStats(userId)
      .then((stats) => {
        if (cancelled) return;
        setIsFollowing(stats.is_following);
        setFollowsMe(stats.follows_me);
        setLoaded(true);
      })
      .catch(() => {
        // 상태를 못 가져오면 버튼을 숨긴다. (화면의 다른 부분에는 영향 없음)
        if (!cancelled) setLoaded(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, isAuthenticated, initializing, isMe]);

  if (initializing || isMe) return null;
  if (isAuthenticated && !loaded) return null;

  const handleClick = async (e: MouseEvent) => {
    // 카드 안에 있어도 카드 이동이 같이 일어나지 않게 한다.
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setPending(true);
    try {
      const stats = isFollowing ? await unfollow(userId) : await follow(userId);
      setIsFollowing(stats.is_following);
      setFollowsMe(stats.follows_me);
    } catch {
      // 이미 팔로우/언팔로우된 상태 등. 서버 기준으로 다시 맞춘다.
      try {
        const stats = await getFollowStats(userId);
        setIsFollowing(stats.is_following);
        setFollowsMe(stats.follows_me);
      } catch {
        /* 무시 */
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={pending}
      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-all disabled:opacity-60 ${
        isFollowing
          ? 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
          : 'bg-gradient-to-r from-orange-500 to-amber-600 text-white hover:shadow-md hover:shadow-orange-500/40'
      } ${className}`}
    >
      {isFollowing ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
      {followLabel(isFollowing, followsMe)}
    </button>
  );
}

/** 서로 팔로우 중일 때 붙이는 배지. 상대만 나를 팔로우 중이면 '나를 팔로우' 로 표시한다. */
export function MutualBadge({ isFollowing, followsMe }: { isFollowing: boolean; followsMe: boolean }) {
  if (!followsMe) return null;
  return (
    <span className="flex-shrink-0 rounded-full bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 px-2 py-0.5 text-[11px] font-semibold">
      {isFollowing ? '맞팔로우' : '나를 팔로우'}
    </span>
  );
}
