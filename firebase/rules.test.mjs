// Firestore 보안 규칙 테스트 (Firebase 에뮬레이터에서 실행)
// 백엔드가 커스텀 토큰에 넣는 claims(rm_name, chat_read, chat_write)를 그대로 흉내 낸다.
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, getDocs, addDoc, updateDoc, deleteDoc, collection, serverTimestamp } from 'firebase/firestore';

const env = await initializeTestEnvironment({
  projectId: 'demo-remap',
  firestore: {
    rules: readFileSync(process.argv[2] ?? "firestore.rules", "utf8"),
    host: '127.0.0.1',
    port: 8085,
  },
});

// 사용자: 참여 중(쓰기 가능) / 모임 끝남(읽기만) / 참여 안 함 / 비로그인
const member = env.authenticatedContext('remap-1', { rm_name: '김민준', chat_read: ['10'], chat_write: ['10'] });
const ended = env.authenticatedContext('remap-2', { rm_name: '이서연', chat_read: ['10'], chat_write: [] });
const outsider = env.authenticatedContext('remap-3', { rm_name: '박지훈', chat_read: ['99'], chat_write: ['99'] });
const anon = env.unauthenticatedContext();

// ctx.firestore() 는 컨텍스트마다 한 번만 만든다.
// 이 라이브러리는 firestore() 를 부를 때마다 같은 앱에 useEmulator() 를 다시 걸어서,
// 두 번째 호출부터 "Firestore has already been started" 에러로 테스트가 중단된다.
for (const ctx of [member, ended, outsider, anon]) {
  const db = ctx.firestore();
  ctx.firestore = () => db;
}

const msgs = (ctx, room = '10') => collection(ctx.firestore(), 'chatRooms', room, 'messages');
const good = (uid, name) => ({ text: '안녕하세요', senderUid: uid, senderName: name, createdAt: serverTimestamp() });

let passed = 0;
async function check(name, promise) {
  await promise;
  passed++;
  console.log('PASS', name);
}

await check('참여자: 방 만들기', assertSucceeds(setDoc(doc(member.firestore(), 'chatRooms', '10'), { meetId: '10', createdAt: serverTimestamp(), createdBy: 'remap-1' })));
await check('참여자: 방 정보 수정 불가', assertFails(updateDoc(doc(member.firestore(), 'chatRooms', '10'), { meetId: '11' })));
await check('참여자: 메시지 보내기', assertSucceeds(addDoc(msgs(member), good('remap-1', '김민준'))));
await check('참여자: 메시지 읽기', assertSucceeds(getDocs(msgs(member))));
await check('참여자: 다른 사람 이름으로 보내기 불가', assertFails(addDoc(msgs(member), good('remap-1', '이서연'))));
await check('참여자: 다른 uid 로 보내기 불가', assertFails(addDoc(msgs(member), good('remap-2', '김민준'))));
await check('참여자: 빈 메시지 불가', assertFails(addDoc(msgs(member), { ...good('remap-1', '김민준'), text: '' })));
await check('참여자: 1001자 불가', assertFails(addDoc(msgs(member), { ...good('remap-1', '김민준'), text: 'a'.repeat(1001) })));
await check('참여자: 정해진 필드 외 추가 불가', assertFails(addDoc(msgs(member), { ...good('remap-1', '김민준'), admin: true })));
await check('참여자: 시간 조작 불가', assertFails(addDoc(msgs(member), { ...good('remap-1', '김민준'), createdAt: new Date('2020-01-01') })));

// 수정/삭제 시험용 메시지 (규칙을 우회해 미리 넣는다)
await env.withSecurityRulesDisabled(async (ctx) => {
  await setDoc(doc(ctx.firestore(), 'chatRooms', '10', 'messages', 'm1'), { text: 'x', senderUid: 'remap-1', senderName: '김민준', createdAt: new Date() });
});
await check('참여자: 내 메시지 수정 불가', assertFails(updateDoc(doc(member.firestore(), 'chatRooms', '10', 'messages', 'm1'), { text: 'y' })));
await check('참여자: 내 메시지 삭제 불가', assertFails(deleteDoc(doc(member.firestore(), 'chatRooms', '10', 'messages', 'm1'))));

await check('모임 끝남: 읽기 가능', assertSucceeds(getDocs(msgs(ended))));
await check('모임 끝남: 보내기 불가', assertFails(addDoc(msgs(ended), good('remap-2', '이서연'))));
await check('모임 끝남: 방 만들기 불가', assertFails(setDoc(doc(ended.firestore(), 'chatRooms', '12'), { meetId: '12', createdAt: serverTimestamp(), createdBy: 'remap-2' })));

await check('비참여자: 읽기 불가', assertFails(getDocs(msgs(outsider))));
await check('비참여자: 방 정보 읽기 불가', assertFails(getDoc(doc(outsider.firestore(), 'chatRooms', '10'))));
await check('비참여자: 보내기 불가', assertFails(addDoc(msgs(outsider), good('remap-3', '박지훈'))));

await check('비로그인: 읽기 불가', assertFails(getDocs(msgs(anon))));
await check('비로그인: 보내기 불가', assertFails(addDoc(msgs(anon), good('x', 'x'))));

await check('규칙 밖 경로 쓰기 불가', assertFails(setDoc(doc(member.firestore(), 'users', 'remap-1'), { a: 1 })));

await env.cleanup();
console.log(`\n${passed}개 통과`);
