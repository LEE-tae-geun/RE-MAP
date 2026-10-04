import React from 'react';
import { Link, useNavigate } from 'react-router';
import { Settings } from 'lucide-react';
import { Bell, MapPin, MessageSquare, Star, UserPlus, X, CheckCheck } from 'lucide-react';
import { useNotifications, Notification } from '../contexts/NotificationsContext';

const ICON_MAP: Record<Notification['type'], React.ReactElement> = {
  review: <MessageSquare className="w-4 h-4" />,
  meetup: <MapPin className="w-4 h-4" />,
  like: <Star className="w-4 h-4" />,
  follow: <UserPlus className="w-4 h-4" />,
};

const COLOR_MAP: Record<Notification['type'], string> = {
  review: 'bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400',
  meetup: 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400',
  like: 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-600 dark:text-yellow-400',
  follow: 'bg-rose-100 dark:bg-rose-900/40 text-rose-500 dark:text-rose-400',
};

const TYPE_LABEL: Record<Notification['type'], string> = {
  review: '댓글',
  meetup: '밥친구',
  like: '저장',
  follow: '팔로우',
};

function NotifRow({
  n,
  onDismiss,
  onOpen,
}: {
  n: Notification;
  onDismiss: (id: number) => void;
  onOpen: (n: Notification) => void;
}) {
  return (
    <div
      onClick={() => onOpen(n)}
      className={`relative flex items-start gap-4 px-5 py-4 transition-colors hover:bg-orange-50/50 dark:hover:bg-orange-900/10 cursor-pointer ${
        !n.read ? 'bg-orange-50/30 dark:bg-orange-900/5' : ''
      }`}
    >
      {!n.read && (
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-orange-500 rounded-full" />
      )}
      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${COLOR_MAP[n.type]}`}>
        {ICON_MAP[n.type]}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded-full ${COLOR_MAP[n.type]} bg-opacity-60`}>
            {TYPE_LABEL[n.type]}
          </span>
          {!n.read && (
            <span className="text-[11px] font-bold text-orange-500">NEW</span>
          )}
        </div>
        <p className="text-sm text-gray-800 dark:text-gray-200 leading-snug">{n.message}</p>
        <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">{n.sub}</p>
        <p className="text-[11px] text-orange-400 dark:text-orange-500 mt-1">{n.time}</p>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDismiss(n.id);
        }}
        className="flex-shrink-0 mt-1 text-gray-300 hover:text-gray-500 dark:text-gray-600 dark:hover:text-gray-400 transition-colors"
        aria-label="알림 삭제"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function NotificationsPage() {
  const { notifications, unreadCount, markAllRead, dismiss, markRead } = useNotifications();
  const navigate = useNavigate();

  // 누르면 읽음으로 바꾸고 관련 화면으로 이동한다.
  const open = (n: Notification) => {
    markRead(n.id);
    if (n.link) navigate(n.link);
  };

  const unread = notifications.filter((n) => !n.read);
  const read = notifications.filter((n) => n.read);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors duration-200">
      <div className="max-w-2xl mx-auto px-4 py-10">
        {/* Page header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl flex items-center justify-center">
              <Bell className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">알림 전체 보기</h1>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                읽지 않은 알림 {unreadCount}개
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="flex items-center gap-1.5 text-sm font-medium text-orange-500 hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
              >
                <CheckCheck className="w-4 h-4" />
                모두 읽음
              </button>
            )}
            <Link
              to="/mypage?settings=notifications"
              className="flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-orange-600 dark:text-gray-400 transition-colors"
            >
              <Settings className="w-4 h-4" />
              알림 설정
            </Link>
          </div>
        </div>

        {/* Unread section */}
        {unread.length > 0 && (
          <section className="mb-6">
            <h2 className="text-xs font-semibold text-orange-500 uppercase tracking-widest mb-2 px-1">
              읽지 않은 알림
            </h2>
            <div className="rounded-2xl overflow-hidden border border-orange-100 dark:border-orange-900/30 bg-white dark:bg-gray-900 shadow-sm divide-y divide-gray-50 dark:divide-gray-800/60">
              {unread.map((n) => (
                <NotifRow key={n.id} n={n} onDismiss={dismiss} onOpen={open} />
              ))}
            </div>
          </section>
        )}

        {/* Read section */}
        {read.length > 0 && (
          <section>
            <h2 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2 px-1">
              이미 읽은 알림
            </h2>
            <div className="rounded-2xl overflow-hidden border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm divide-y divide-gray-50 dark:divide-gray-800/60">
              {read.map((n) => (
                <NotifRow key={n.id} n={n} onDismiss={dismiss} onOpen={open} />
              ))}
            </div>
          </section>
        )}

        {/* Empty state */}
        {notifications.length === 0 && (
          <div className="text-center py-24 text-gray-400 dark:text-gray-500">
            <Bell className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-base font-medium">알림이 없어요</p>
            <p className="text-sm mt-1">새로운 소식이 생기면 알려드릴게요 🍽️</p>
          </div>
        )}
      </div>
    </div>
  );
}
