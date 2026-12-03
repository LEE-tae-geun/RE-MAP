import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import { ArrowLeft, Calendar, Clock, MapPin, Users, Crown, Pencil, Trash2, Lock, Unlock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { MeetFormModal } from '../components/MeetFormModal';
import { FollowButton } from '../components/FollowButton';
import { ApiError } from '../api/client';
import {
  getMeetDetail,
  joinMeet,
  leaveMeet,
  updateMeet,
  deleteMeet,
  changeMeetStatus,
  formatMeetDate,
  formatMeetTime,
  meetStatusLabel,
  MeetDetail,
  MeetInput,
} from '../api/meet';

// 채팅은 Firebase(약 650KB, 예전 번들의 58%)를 쓰고, 모임 참여자에게만 보인다.
// 지연 로딩해서 참여하지 않은 사람은 Firebase 를 아예 받지 않게 하고,
// 참여자도 모임 정보가 먼저 뜬 뒤 채팅이 따라 뜨게 한다.
const MeetChat = lazy(() => import('../components/MeetChat').then((m) => ({ default: m.MeetChat })));

/**
 * 모임 상세.
 *
 * 누구나 볼 수 있고, 참여/취소는 로그인한 사용자, 수정/삭제/마감은 주최자만 할 수 있다.
 * 버튼 노출은 편의를 위한 것이고 실제 권한과 정원 판단은 서버가 한다.
 * 서버가 거절하면 그 메시지를 그대로 보여주고 최신 상태로 다시 불러온다.
 */
export function MeetDetailPage() {
  const { meetId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, initializing } = useAuth();

  const [detail, setDetail] = useState<MeetDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [showEdit, setShowEdit] = useState(false);

  const id = Number(meetId);

  const load = useCallback(async () => {
    try {
      setDetail(await getMeetDetail(id));
      setLoadError('');
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : '모임을 불러오지 못했습니다.');
    }
  }, [id]);

  useEffect(() => {
    // 로그인 상태에 따라 '참여 중' 여부가 달라지므로 토큰 복구 후에 불러온다.
    if (initializing) return;

    if (!Number.isFinite(id)) {
      setLoadError('잘못된 주소입니다.');
      setLoading(false);
      return;
    }

    setLoading(true);
    load().finally(() => setLoading(false));
  }, [id, initializing, load]);

  /** 서버 작업을 실행하고, 성공이든 실패든 최신 상태로 다시 불러온다. */
  const run = async (action: () => Promise<unknown>, successMessage: string) => {
    setPending(true);
    setMessage('');
    try {
      await action();
      setMessage(successMessage);
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : '요청을 처리하지 못했습니다.');
    } finally {
      await load();
      setPending(false);
    }
  };

  const handleJoin = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    run(() => joinMeet(id), '모임에 참여했습니다.');
  };

  const handleLeave = () => {
    if (!window.confirm('참여를 취소할까요?')) return;
    run(() => leaveMeet(id), '참여를 취소했습니다.');
  };

  const handleToggleStatus = (isRecruiting: boolean) => {
    run(
      () => changeMeetStatus(id, isRecruiting),
      isRecruiting ? '모집을 다시 시작했습니다.' : '모집을 마감했습니다.',
    );
  };

  const handleDelete = async () => {
    if (!window.confirm('모임을 삭제할까요? 참여자 기록도 함께 지워집니다.')) return;
    setPending(true);
    try {
      await deleteMeet(id);
      navigate('/meetups');
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : '삭제하지 못했습니다.');
      setPending(false);
    }
  };

  const handleUpdate = async (input: MeetInput) => {
    await updateMeet(id, input);
    setShowEdit(false);
    setMessage('모임을 수정했습니다.');
    await load();
  };

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto px-6 py-12">
        <p className="text-gray-500 dark:text-gray-400">모임을 불러오는 중입니다...</p>
      </main>
    );
  }

  if (loadError || !detail) {
    return (
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
          <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-300 mb-6">{loadError || '모임을 찾을 수 없습니다.'}</p>
          <Link
            to="/meetups"
            className="inline-block bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 px-6 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all"
          >
            모임 목록으로
          </Link>
        </div>
      </main>
    );
  }

  const { meet, participants } = detail;
  const isHost = user?.id === meet.host_id;
  const isRecruiting = meet.status === 'RECRUITING';
  const statusLabel = meetStatusLabel(meet);
  const progress = Math.min(100, (meet.current_participants / meet.max_participants) * 100);

  // 참여 버튼 문구. 참여할 수 없는 이유를 버튼에 바로 보여준다.
  const joinBlockedReason = meet.is_past_deadline
    ? '모집 기한이 지났습니다'
    : !meet.is_recruiting
      ? '모집이 마감되었습니다'
      : meet.is_full
        ? '정원이 다 찼습니다'
        : '';

  const infoItem = 'flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300';
  const iconBox = 'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0';
  const subButton =
    'flex items-center gap-1.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl py-2 px-4 text-sm font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-60';

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-1 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        뒤로
      </button>

      {message && (
        <div className="mb-6 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {message}
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100 dark:border-gray-700 mb-6 transition-colors">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                statusLabel === '모집중'
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
              }`}
            >
              {statusLabel}
            </span>
            {meet.joined && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400">
                {isHost ? '내가 만든 모임' : '참여 중'}
              </span>
            )}
          </div>

          {isHost && (
            <div className="flex flex-wrap gap-2">
              {/* 기한이 지난 모임은 다시 열 수 없어 마감/재개 버튼을 숨긴다. */}
              {!meet.is_past_deadline &&
                (meet.is_recruiting ? (
                  <button onClick={() => handleToggleStatus(false)} disabled={pending} className={subButton}>
                    <Lock className="w-4 h-4" />
                    모집 마감
                  </button>
                ) : (
                  <button onClick={() => handleToggleStatus(true)} disabled={pending} className={subButton}>
                    <Unlock className="w-4 h-4" />
                    모집 재개
                  </button>
                ))}
              <button onClick={() => setShowEdit(true)} disabled={pending} className={subButton}>
                <Pencil className="w-4 h-4" />
                수정
              </button>
              <button
                onClick={handleDelete}
                disabled={pending}
                className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 rounded-xl py-2 px-4 text-sm font-semibold hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
                삭제
              </button>
            </div>
          )}
        </div>

        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-3">{meet.title}</h1>
        <p className="text-gray-600 dark:text-gray-300 whitespace-pre-line mb-6">{meet.description}</p>

        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          <div className={infoItem}>
            <div className={`${iconBox} bg-orange-50 dark:bg-orange-900/30`}>
              <Calendar className="w-5 h-5 text-orange-600 dark:text-orange-400" />
            </div>
            <span>{formatMeetDate(meet.meeting_at)}</span>
          </div>
          <div className={infoItem}>
            <div className={`${iconBox} bg-amber-50 dark:bg-amber-900/30`}>
              <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <span>{formatMeetTime(meet.meeting_at)}</span>
          </div>
          <div className={infoItem}>
            <div className={`${iconBox} bg-rose-50 dark:bg-rose-900/30`}>
              <MapPin className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            </div>
            <span>{meet.location}</span>
          </div>
          <div className={infoItem}>
            <div className={`${iconBox} bg-yellow-50 dark:bg-yellow-900/30`}>
              <Users className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
            </div>
            <span>
              {meet.current_participants}/{meet.max_participants}명 · 남은 자리 {meet.remaining_seats}
            </span>
          </div>
        </div>

        {/* 모집 인원 */}
        <div className="mb-6">
          <div className="h-2.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-orange-500 to-amber-600 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            정원은 주최자를 포함한 인원입니다.
            {isRecruiting && meet.is_full && ' 자리가 나면 다시 참여할 수 있습니다.'}
          </p>
        </div>

        {/* 참여 / 취소. 주최자는 참여 취소 대신 모임 삭제를 쓴다. */}
        {!isHost &&
          (meet.joined ? (
            <button
              onClick={handleLeave}
              disabled={pending || meet.is_past_deadline}
              className="w-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl py-3.5 font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-60"
            >
              {meet.is_past_deadline ? '지난 모임입니다' : '참여 취소'}
            </button>
          ) : (
            <button
              onClick={handleJoin}
              disabled={pending || joinBlockedReason !== ''}
              className="w-full bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3.5 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all disabled:opacity-50 disabled:hover:shadow-none"
            >
              {joinBlockedReason || (isAuthenticated ? '참여하기' : '로그인하고 참여하기')}
            </button>
          ))}
      </div>

      {/* 실시간 채팅 (Firebase). 참여자에게만 보인다. 실제 접근 제어는 Firestore 보안 규칙이 한다. */}
      {meet.joined && (
        <div className="mb-6">
          <Suspense
            fallback={
              <div className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-800 p-6 text-sm text-gray-500 dark:text-gray-400">
                채팅을 불러오는 중...
              </div>
            }
          >
            <MeetChat meetId={meet.id} />
          </Suspense>
        </div>
      )}

      <h2 className="font-bold text-gray-900 dark:text-white mb-4">
        참여자 {participants.length}명
      </h2>

      <ul className="grid sm:grid-cols-2 gap-3">
        {participants.map((p) => (
          <li key={p.user_id} className="relative">
            <Link
              to={`/users/${p.user_id}`}
              className={`bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 p-4 flex items-center gap-3 hover:border-orange-200 transition-colors ${
                p.is_host ? 'pr-32' : ''
              }`}
            >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-amber-600 text-white flex items-center justify-center font-semibold">
              {p.user_name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900 dark:text-white truncate flex items-center gap-1.5">
                {p.user_name}
                {p.is_host && <Crown className="w-4 h-4 text-amber-500" />}
                {p.user_id === user?.id && (
                  <span className="text-xs font-medium text-orange-600 dark:text-orange-400">(나)</span>
                )}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {p.is_host ? '주최자' : `${formatMeetDate(p.joined_at)} 참여`}
              </p>
            </div>
            </Link>
            {/* 주최자는 프로필에 들어가지 않고 바로 팔로우할 수 있다. (링크 밖에 둔다) */}
            {p.is_host && (
              <FollowButton userId={p.user_id} className="absolute right-4 top-1/2 -translate-y-1/2" />
            )}
          </li>
        ))}
      </ul>

      {showEdit && (
        <MeetFormModal initial={meet} onClose={() => setShowEdit(false)} onSubmit={handleUpdate} />
      )}
    </main>
  );
}
