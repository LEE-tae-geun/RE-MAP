import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  formatRelativeTime,
  ServerNotification,
} from '../api/notification';

/**
 * 알림 상태.
 *
 * 서버(GET /api/notifications)의 실제 알림을 쓴다. 로그인한 동안 30초마다 새 알림을 확인하고,
 * 창이 다시 보이게 되면(다른 탭에서 돌아오면) 바로 한 번 더 확인한다.
 * 화면(헤더, 알림 페이지)이 쓰던 모양(type, message, sub, time, read)은 그대로 유지했다.
 */

export type Notification = {
  id: number;
  type: 'review' | 'meetup' | 'follow' | 'like';
  message: string;
  sub: string;
  time: string;
  read: boolean;
  /** 누르면 이동할 화면 주소 */
  link?: string | null;
};

// ------------------------------------------------------------------
// 아래는 서버 연동 전에 쓰던 목업 알림입니다. 실제 알림 API 로 바꾸면서 주석 처리했습니다.
// ------------------------------------------------------------------
// const INITIAL: Notification[] = [
//   {
//     id: 1,
//     type: 'review',
//     message: '김민준님이 회원님의 리뷰에 댓글을 남겼어요.',
//     sub: '"진짜 여기 맛있죠! 저도 자주 가요 😋"',
//     time: '방금 전',
//     read: false,
//   },
//   {
//     id: 2,
//     type: 'meetup',
//     message: '밥친구 모집 글에 새 신청자가 있어요.',
//     sub: '강남 스시 정모 · 신청자 3명',
//     time: '12분 전',
//     read: false,
//   },
//   {
//     id: 3,
//     type: 'like',
//     message: '이서연님이 회원님의 맛집을 저장했어요.',
//     sub: '을지로 노가리 골목 · 내 맛집',
//     time: '1시간 전',
//     read: false,
//   },
//   {
//     id: 4,
//     type: 'follow',
//     message: '박태현님이 회원님을 팔로우하기 시작했어요.',
//     sub: '팔로워 12명',
//     time: '3시간 전',
//     read: true,
//   },
//   {
//     id: 5,
//     type: 'review',
//     message: '회원님의 리뷰가 이번 주 인기 리뷰에 선정됐어요!',
//     sub: '홍대 라멘 골목 · 좋아요 84개',
//     time: '어제',
//     read: true,
//   },
// ];

/** 서버 알림 종류 -> 화면 아이콘 종류 (댓글은 말풍선, 모임은 핀, 팔로우는 사람) */
const TYPE_MAP: Record<ServerNotification['type'], Notification['type']> = {
  COMMENT: 'review',
  MEET_JOIN: 'meetup',
  FOLLOW: 'follow',
};

function toView(n: ServerNotification): Notification {
  return {
    id: n.id,
    type: TYPE_MAP[n.type] ?? 'review',
    message: n.message,
    sub: n.sub ?? '',
    time: formatRelativeTime(n.created_at),
    read: n.is_read,
    link: n.link,
  };
}

const POLL_MS = 30_000;

type NotificationsContextValue = {
  notifications: Notification[];
  unreadCount: number;
  markAllRead: () => void;
  dismiss: (id: number) => void;
  /** 알림 하나를 읽음으로 (눌러서 이동할 때) */
  markRead: (id: number) => void;
  /** 지금 바로 다시 불러오기 */
  refresh: () => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const refresh = useCallback(() => {
    if (!isAuthenticated) return;
    getNotifications()
      .then((page) => setNotifications(page.content.map(toView)))
      .catch(() => {
        // 잠깐 서버에 연결되지 않아도 이전 알림은 그대로 둔다.
      });
  }, [isAuthenticated]);

  // 로그인하면 불러오고 30초마다 확인한다. 로그아웃하면 비운다.
  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      return;
    }
    refresh();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [isAuthenticated, refresh]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // 화면을 먼저 바꾸고 서버에 알린다. 실패하면 다시 불러와 서버 상태로 맞춘다.
  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    markAllNotificationsRead().catch(refresh);
  };

  const markRead = (id: number) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    markNotificationRead(id).catch(refresh);
  };

  const dismiss = (id: number) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    deleteNotification(id).catch(refresh);
  };

  return (
    <NotificationsContext.Provider
      value={{ notifications, unreadCount, markAllRead, dismiss, markRead, refresh }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider');
  return ctx;
}
