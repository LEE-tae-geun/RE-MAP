import { useState, useEffect, useRef, FormEvent } from 'react';
import { MessageCircle, Send, Lock } from 'lucide-react';
import { signInWithCustomToken } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  addDoc,
  query,
  orderBy,
  limitToLast,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { getFirebase, isFirebaseConfigured } from '../lib/firebase';
import { getChatToken } from '../api/chat';
import { ApiError } from '../api/client';

interface ChatMessage {
  id: string;
  text: string;
  senderUid: string;
  senderName: string;
  /** 서버 시간이 아직 안 붙은(전송 중) 메시지는 null */
  createdAt: Timestamp | null;
}

type Status = 'loading' | 'ready' | 'no-access' | 'not-configured' | 'error';

/** 같은 날이면 시:분, 아니면 월.일 시:분 */
function formatTime(ts: Timestamp | null): string {
  if (!ts) return '전송 중';
  const d = ts.toDate();
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const today = new Date();
  return d.toDateString() === today.toDateString() ? hm : `${d.getMonth() + 1}.${d.getDate()} ${hm}`;
}

/**
 * 모임 채팅방.
 *
 * - 모임 참여자에게만 보인다 (MeetDetailPage 에서 참여 중일 때만 그린다).
 * - 실제 접근 제어는 Firestore 보안 규칙이 한다. 이 화면의 판단은 안내용이다.
 * - 메시지는 Firestore 실시간 구독(onSnapshot)으로 받는다.
 */
export function MeetChat({ meetId }: { meetId: number }) {
  const [status, setStatus] = useState<Status>('loading');
  const [statusMessage, setStatusMessage] = useState('');
  const [canWrite, setCanWrite] = useState(false);
  const [myUid, setMyUid] = useState('');
  const [myName, setMyName] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const firebase = getFirebase();
    if (!isFirebaseConfigured || !firebase) {
      setStatus('not-configured');
      return;
    }

    let unsubscribe: (() => void) | null = null;
    let cancelled = false;
    const roomId = String(meetId);

    (async () => {
      try {
        // 1. 백엔드에서 Firebase 토큰을 받아 로그인 (토큰 안에 내가 들어갈 수 있는 방 목록이 있다)
        const token = await getChatToken();
        if (cancelled) return;

        if (!token.readable_meet_ids.includes(meetId)) {
          setStatus('no-access');
          setStatusMessage('이 모임 채팅방에 들어갈 수 없습니다. (모임이 끝난 지 7일이 지났거나 참여자가 아닙니다)');
          return;
        }

        const credential = await signInWithCustomToken(firebase.auth, token.firebase_token);
        if (cancelled) return;

        const writable = token.writable_meet_ids.includes(meetId);
        setCanWrite(writable);
        setMyUid(credential.user.uid);
        setMyName(token.user_name);

        // 2. 채팅방 문서가 없으면 만든다. (모임을 만든 뒤 처음 들어온 참여자가 만든다)
        if (writable) {
          const roomRef = doc(firebase.db, 'chatRooms', roomId);
          const room = await getDoc(roomRef);
          if (!room.exists()) {
            await setDoc(roomRef, {
              meetId: roomId,
              createdAt: serverTimestamp(),
              createdBy: credential.user.uid,
            }).catch(() => {
              // 다른 참여자가 거의 동시에 만든 경우. 메시지 주고받기에는 영향이 없다.
            });
          }
        }

        // 3. 최근 메시지 100개를 실시간으로 구독
        const q = query(
          collection(firebase.db, 'chatRooms', roomId, 'messages'),
          orderBy('createdAt'),
          limitToLast(100),
        );
        unsubscribe = onSnapshot(
          q,
          (snapshot) => {
            setMessages(
              snapshot.docs.map((d) => {
                const data = d.data({ serverTimestamps: 'none' });
                return {
                  id: d.id,
                  text: data.text,
                  senderUid: data.senderUid,
                  senderName: data.senderName,
                  createdAt: (data.createdAt as Timestamp | null) ?? null,
                };
              }),
            );
            setStatus('ready');
          },
          () => {
            setStatus('error');
            setStatusMessage('채팅을 불러오지 못했습니다. 권한이 없거나 연결이 끊겼습니다.');
          },
        );
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 503) {
          setStatus('not-configured');
          setStatusMessage(error.message);
        } else {
          setStatus('error');
          setStatusMessage(error instanceof ApiError ? error.message : '채팅에 연결하지 못했습니다.');
        }
      }
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [meetId]);

  // 새 메시지가 오면 맨 아래로
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const firebase = getFirebase();
    const value = text.trim();
    if (!firebase || !value || !canWrite) return;

    setSending(true);
    try {
      await addDoc(collection(firebase.db, 'chatRooms', String(meetId), 'messages'), {
        text: value,
        senderUid: myUid,
        senderName: myName,
        createdAt: serverTimestamp(),
      });
      setText('');
    } catch {
      setStatusMessage('메시지를 보내지 못했습니다. 모임이 끝나 읽기 전용이 되었을 수 있습니다.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="bg-white dark:bg-gray-800 rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 mt-6 transition-colors">
      <h2 className="font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
        <MessageCircle className="w-5 h-5 text-orange-500" />
        모임 채팅
        {status === 'ready' && !canWrite && (
          <span className="ml-2 flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
            <Lock className="w-3.5 h-3.5" />
            읽기 전용 (모임 종료)
          </span>
        )}
      </h2>

      {status === 'not-configured' && (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {statusMessage ||
            '채팅을 쓰려면 frontend/.env 에 Firebase 설정(VITE_FIREBASE_*)을 넣고 개발 서버를 다시 시작해주세요.'}
        </p>
      )}

      {(status === 'no-access' || status === 'error') && (
        <p className="text-sm text-rose-600 dark:text-rose-400">{statusMessage}</p>
      )}

      {status === 'loading' && <p className="text-sm text-gray-500 dark:text-gray-400">채팅방에 연결하는 중입니다...</p>}

      {status === 'ready' && (
        <>
          <div className="h-80 overflow-y-auto rounded-2xl bg-gray-50 dark:bg-gray-900 p-4 space-y-3">
            {messages.length === 0 && (
              <p className="text-sm text-center text-gray-400 py-10">첫 메시지를 남겨보세요.</p>
            )}
            {messages.map((m) => {
              const mine = m.senderUid === myUid;
              return (
                <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  {!mine && (
                    <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-0.5">{m.senderName}</span>
                  )}
                  <div className={`flex items-end gap-1.5 ${mine ? 'flex-row-reverse' : ''}`}>
                    <p
                      className={`max-w-xs md:max-w-md px-3.5 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words ${
                        mine
                          ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-br-sm'
                          : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 border border-gray-100 dark:border-gray-700 rounded-bl-sm'
                      }`}
                    >
                      {m.text}
                    </p>
                    <span className="text-[10px] text-gray-400 flex-shrink-0">{formatTime(m.createdAt)}</span>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {statusMessage && <p className="text-xs text-rose-600 mt-2">{statusMessage}</p>}

          <form onSubmit={handleSend} className="flex gap-2 mt-3">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={1000}
              disabled={!canWrite}
              placeholder={canWrite ? '메시지를 입력하세요' : '모임이 끝나 메시지를 보낼 수 없습니다'}
              className="flex-1 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white rounded-xl px-4 py-3 border border-gray-200 dark:border-gray-700 focus:border-orange-300 focus:ring-2 focus:ring-orange-100 outline-none transition-all disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!canWrite || sending || !text.trim()}
              className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl px-4 flex items-center gap-1.5 font-semibold disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              전송
            </button>
          </form>
        </>
      )}
    </section>
  );
}
