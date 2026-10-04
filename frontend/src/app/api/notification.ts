/**
 * 알림 API. 모두 로그인한 본인 알림만 다룬다.
 *
 * 알림은 내 글에 댓글이 달리거나, 내 모임에 누가 참여하거나, 누가 나를 팔로우하면 서버가 만든다.
 */

import { apiRequest } from './client';
import type { PageResult } from './restaurant';

export type ServerNotificationType = 'COMMENT' | 'MEET_JOIN' | 'FOLLOW';

export interface ServerNotification {
  id: number;
  type: ServerNotificationType;
  message: string;
  sub: string | null;
  /** 누르면 이동할 화면 주소 */
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationSettings {
  comment_enabled: boolean;
  meet_enabled: boolean;
  follow_enabled: boolean;
}

export function getNotifications(size = 50): Promise<PageResult<ServerNotification>> {
  return apiRequest<PageResult<ServerNotification>>(`/notifications?size=${size}`, { auth: true });
}

export function getUnreadCount(): Promise<{ unread_count: number }> {
  return apiRequest<{ unread_count: number }>('/notifications/unread-count', { auth: true });
}

export function markNotificationRead(id: number): Promise<void> {
  return apiRequest<void>(`/notifications/${id}/read`, { method: 'PATCH', auth: true });
}

export function markAllNotificationsRead(): Promise<{ updated: number }> {
  return apiRequest<{ updated: number }>('/notifications/read-all', { method: 'PATCH', auth: true });
}

export function deleteNotification(id: number): Promise<void> {
  return apiRequest<void>(`/notifications/${id}`, { method: 'DELETE', auth: true });
}

export function getNotificationSettings(): Promise<NotificationSettings> {
  return apiRequest<NotificationSettings>('/notifications/settings', { auth: true });
}

export function updateNotificationSettings(settings: NotificationSettings): Promise<NotificationSettings> {
  return apiRequest<NotificationSettings>('/notifications/settings', {
    method: 'PUT',
    body: settings,
    auth: true,
  });
}

/** "2026-10-04T15:20:00" -> "방금 전", "12분 전", "3시간 전", "어제", "10.2" */
export function formatRelativeTime(createdAt: string): string {
  const then = new Date(createdAt).getTime();
  const diffMin = Math.floor((Date.now() - then) / 60000);
  if (diffMin < 1) return '방금 전';
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}시간 전`;
  if (diffHour < 48) return '어제';
  const d = new Date(createdAt);
  return `${d.getMonth() + 1}.${d.getDate()}`;
}
