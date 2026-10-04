/**
 * 밥친구 채팅 API.
 *
 * 메시지는 Firebase 에 있고, 백엔드는 Firebase 에 로그인할 커스텀 토큰만 발급한다.
 * 토큰 안에 읽을 수 있는 방 / 쓸 수 있는 방 목록이 들어 있어 Firestore 보안 규칙이 접근을 막는다.
 */

import { apiRequest } from './client';

export interface ChatToken {
  firebase_token: string;
  uid: string;
  user_name: string;
  readable_meet_ids: number[];
  writable_meet_ids: number[];
  expires_in: number;
}

export function getChatToken(): Promise<ChatToken> {
  return apiRequest<ChatToken>('/chat/token', { method: 'POST', auth: true });
}
