import { createContext, useContext, useState, ReactNode } from 'react';

export type Notification = {
  id: number;
  type: 'review' | 'meetup' | 'follow' | 'like';
  message: string;
  sub: string;
  time: string;
  read: boolean;
};

const INITIAL: Notification[] = [
  {
    id: 1,
    type: 'review',
    message: '김민준님이 회원님의 리뷰에 댓글을 남겼어요.',
    sub: '"진짜 여기 맛있죠! 저도 자주 가요 😋"',
    time: '방금 전',
    read: false,
  },
  {
    id: 2,
    type: 'meetup',
    message: '밥친구 모집 글에 새 신청자가 있어요.',
    sub: '강남 스시 정모 · 신청자 3명',
    time: '12분 전',
    read: false,
  },
  {
    id: 3,
    type: 'like',
    message: '이서연님이 회원님의 맛집을 저장했어요.',
    sub: '을지로 노가리 골목 · 내 맛집',
    time: '1시간 전',
    read: false,
  },
  {
    id: 4,
    type: 'follow',
    message: '박태현님이 회원님을 팔로우하기 시작했어요.',
    sub: '팔로워 12명',
    time: '3시간 전',
    read: true,
  },
  {
    id: 5,
    type: 'review',
    message: '회원님의 리뷰가 이번 주 인기 리뷰에 선정됐어요!',
    sub: '홍대 라멘 골목 · 좋아요 84개',
    time: '어제',
    read: true,
  },
];

type NotificationsContextValue = {
  notifications: Notification[];
  unreadCount: number;
  markAllRead: () => void;
  dismiss: (id: number) => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () =>
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

  const dismiss = (id: number) =>
    setNotifications((prev) => prev.filter((n) => n.id !== id));

  return (
    <NotificationsContext.Provider value={{ notifications, unreadCount, markAllRead, dismiss }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationsProvider');
  return ctx;
}
