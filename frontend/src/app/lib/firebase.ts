/**
 * Firebase 초기화 (밥친구 실시간 채팅 전용).
 *
 * 설정값은 frontend/.env 에서 읽는다. (frontend/.env.example 참고)
 * 값이 없으면 isFirebaseConfigured 가 false 가 되고 채팅 영역에 설정 안내만 보여준다.
 *
 * Firebase 웹 설정값(apiKey 등)은 비밀값이 아니라 브라우저에 공개되는 식별자다.
 * 실제 보호는 Firestore 보안 규칙(firebase/firestore.rules)과 서버가 발급하는 커스텀 토큰이 맡는다.
 */

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, Firestore } from 'firebase/firestore';

// tsconfig 가 없는 프로젝트라 import.meta.env 타입이 없어 안전하게 접근한다.
const env = ((import.meta as any).env ?? {}) as Record<string, string | undefined>;

const config = {
  apiKey: env.VITE_FIREBASE_API_KEY ?? '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: env.VITE_FIREBASE_PROJECT_ID ?? '',
  appId: env.VITE_FIREBASE_APP_ID ?? '',
};

/** 로컬 Firebase 에뮬레이터로 시험할 때 true. (VITE_FIREBASE_USE_EMULATOR=true) */
const useEmulator = env.VITE_FIREBASE_USE_EMULATOR === 'true';

export const isFirebaseConfigured = Boolean(config.apiKey && config.projectId);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

/** 처음 쓸 때 한 번만 초기화한다. 설정이 없으면 null 을 돌려준다. */
export function getFirebase(): { auth: Auth; db: Firestore } | null {
  if (!isFirebaseConfigured) return null;

  if (!app) {
    app = getApps()[0] ?? initializeApp(config);
    auth = getAuth(app);
    db = getFirestore(app);

    if (useEmulator) {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(db, '127.0.0.1', 8085);
    }
  }

  return { auth: auth as Auth, db: db as Firestore };
}
