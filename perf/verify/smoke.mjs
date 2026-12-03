// 기능 검증 (최적화 전/후 회귀 테스트)
//
//   node perf/verify/smoke.mjs <라벨>         예) node perf/verify/smoke.mjs baseline
//
// 전제: 백엔드가 perf 프로파일(remap_perf)로 http://localhost:8080 에 떠 있어야 한다.
// 주의: 2단계에서 데이터를 쓰므로 끝나면 bash perf/db/setup.sh 로 DB 를 초기화한 뒤 성능을 잰다.
//
// 1) 스냅샷  : 조회 API 응답을 results/<라벨>/snapshots.json 에 저장한다.
//              이전 라벨(SNAPSHOT_BASE, 기본 baseline) 이 있으면 비교해서 달라진 응답을 알려 준다.
//              최적화(쿼리 변경, 캐시 등)가 결과를 바꾸지 않았는지 확인하는 용도다.
//              시드 시각(NOW())에 따라 바뀌는 날짜 값은 비교에서 뺀다.
// 2) 기능 흐름: 가입/로그인 → 글·댓글·리뷰·지도·모임·팔로우·알림 생성/수정/삭제
// 3) 권한/에러: 401 / 403 / 404 / 400 이 의도대로 나오는지
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BENCH_BASE_URL ?? 'http://localhost:8080';
const LABEL = process.argv[2] ?? 'run';
// ⑤ 댓글 페이징부터 게시글 상세(/api/boards/1)가 댓글을 처음 20개만 담도록 의도적으로 바뀌었다.
// 그래서 기본 비교 기준을 그 이후 스냅샷으로 둔다. (그 전 최적화를 다시 검증할 때는 SNAPSHOT_BASE=baseline)
const SNAPSHOT_BASE = process.env.SNAPSHOT_BASE ?? 'after-05-comment-paging';
const RES = join(dirname(fileURLToPath(import.meta.url)), '..', 'results');

let pass = 0;
const failures = [];

function check(name, cond, detail = '') {
  if (cond) {
    pass++;
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.log(`  ✗ ${name} ${detail}`);
  }
}

async function call(method, path, { token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }
  return { status: res.status, json };
}

async function expectStatus(name, expected, method, path, opts) {
  const r = await call(method, path, opts);
  check(`${name} → ${expected}`, r.status === expected, `실제 ${r.status} ${JSON.stringify(r.json)?.slice(0, 150)}`);
  return r;
}

async function login(email, password) {
  const r = await call('POST', '/api/users/login', { body: { email, password } });
  return r.json?.accessToken;
}

// ---------------------------------------------------------------------------
// 1) 스냅샷
// ---------------------------------------------------------------------------
const SNAPSHOT_PATHS = [
  '/api/home/summary',
  '/api/restaurants?page=0&size=20',
  `/api/restaurants?category=${encodeURIComponent('한식')}&page=0&size=20`,
  `/api/restaurants?name=${encodeURIComponent('스시')}&page=0&size=20`,
  '/api/restaurants/nearby?latitude=37.55&longitude=126.98&limit=50',
  '/api/restaurants/1',
  '/api/restaurants/1/reviews?page=0&size=20',
  '/api/boards?page=0&size=10',
  `/api/boards?keyword=${encodeURIComponent('삼계탕')}&page=0&size=10`,
  '/api/boards?category=RECIPE&page=2&size=10',
  '/api/boards/1',
  '/api/boards/1/comments',
  '/api/boards/following?page=0&size=10',
  '/api/maps/public?page=0&size=20',
  '/api/maps/following?page=0&size=20',
  '/api/maps/1',
  '/api/maps/me',
  '/api/maps/me/restaurants?page=0&size=20',
  '/api/maps/me/restaurants/ids',
  '/api/meets?page=0&size=20',
  '/api/meets/7',
  '/api/meets/7/capacity',
  '/api/meets/me?page=0&size=20',
  '/api/mypage',
  '/api/notifications?page=0&size=30',
  '/api/notifications/unread-count',
  '/api/notifications/settings',
  '/api/users/2/followers',
  '/api/users/1/followings',
  '/api/users/1/follow-stats',
  '/api/users/me',
  '/api/reviews/me?page=0&size=20',
  '/api/boards/me?page=0&size=10',
];

// 날짜/시각 문자열은 시드 시각에 따라 달라지므로 비교에서 지운다.
const DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
function normalize(v) {
  if (Array.isArray(v)) return v.map(normalize);
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, normalize(x)]));
  }
  if (typeof v === 'string' && DATE_RE.test(v)) return '<date>';
  return v;
}

function firstDiff(a, b, path = '') {
  if (JSON.stringify(a) === JSON.stringify(b)) return null;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) {
    return `${path || '(root)'}: ${JSON.stringify(a)?.slice(0, 80)} → ${JSON.stringify(b)?.slice(0, 80)}`;
  }
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const d = firstDiff(a[k], b[k], `${path}.${k}`);
    if (d) return d;
  }
  return null;
}

async function snapshots(token) {
  console.log('\n[1] 조회 API 스냅샷');
  const snap = {};
  for (const p of SNAPSHOT_PATHS) {
    const r = await call('GET', p, { token });
    check(`GET ${p} → 200`, r.status === 200, `실제 ${r.status}`);
    snap[p] = { status: r.status, body: normalize(r.json) };
  }
  const outDir = join(RES, LABEL);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'snapshots.json'), JSON.stringify(snap, null, 2));

  const basePath = join(RES, SNAPSHOT_BASE, 'snapshots.json');
  if (LABEL !== SNAPSHOT_BASE && existsSync(basePath)) {
    const base = JSON.parse(readFileSync(basePath, 'utf8'));
    let same = 0;
    for (const p of SNAPSHOT_PATHS) {
      if (!base[p]) continue;
      const d = firstDiff(base[p], snap[p]);
      check(`스냅샷 일치 ${p}`, !d, d ?? '');
      if (!d) same++;
    }
    console.log(`  ${SNAPSHOT_BASE} 대비 응답 일치: ${same}/${SNAPSHOT_PATHS.length}`);
  } else {
    console.log(`  저장만 함 (${SNAPSHOT_PATHS.length}개). 비교 기준 라벨: ${SNAPSHOT_BASE}`);
  }
}

// ---------------------------------------------------------------------------
// 2) 기능 흐름 + 3) 권한/에러
// ---------------------------------------------------------------------------
async function flows(mainToken) {
  console.log('\n[2] 기능 흐름 (생성/수정/삭제)');
  const email = `smoke${Date.now()}@remap.test`;
  const pw = 'smoke1234!';

  await expectStatus('회원가입', 201, 'POST', '/api/users/signup', {
    body: { user_name: '검증봇', email, password: pw, password_confirm: pw },
  });
  await expectStatus('중복 이메일 가입', 409, 'POST', '/api/users/signup', {
    body: { user_name: '검증봇', email, password: pw, password_confirm: pw },
  });
  const t = await login(email, pw);
  check('새 계정 로그인', !!t);
  await expectStatus('틀린 비밀번호 로그인', 401, 'POST', '/api/users/login', { body: { email, password: 'wrong-pass!' } });
  const me = (await expectStatus('내 정보', 200, 'GET', '/api/users/me', { token: t })).json;
  const myId = me?.id ?? me?.user_id ?? me?.userId;
  check('내 정보에 id 있음', !!myId, JSON.stringify(me));

  // 게시글
  const board = (
    await expectStatus('글 작성', 201, 'POST', '/api/boards', {
      token: t,
      body: { title: '검증 글', category: 'REVIEW', blocks: [{ type: 'text', text: '본문입니다' }] },
    })
  ).json;
  const boardId = board?.id;
  await expectStatus('글 상세', 200, 'GET', `/api/boards/${boardId}`);
  await expectStatus('글 수정', 200, 'PUT', `/api/boards/${boardId}`, {
    token: t,
    body: { title: '검증 글(수정)', category: 'STORY', blocks: [{ type: 'text', text: '수정본' }] },
  });
  const detail = (await call('GET', `/api/boards/${boardId}`)).json;
  check('글 수정 반영', (detail?.board ?? detail)?.title === '검증 글(수정)', JSON.stringify(detail)?.slice(0, 120));
  await expectStatus('남의 글 수정', 403, 'PUT', `/api/boards/${boardId}`, {
    token: mainToken,
    body: { title: 'x', category: 'REVIEW', blocks: [{ type: 'text', text: 'x' }] },
  });
  await expectStatus('제목 없이 글 작성', 400, 'POST', '/api/boards', {
    token: t,
    body: { title: '', category: 'REVIEW', blocks: [{ type: 'text', text: 'x' }] },
  });

  // 댓글 (메인 계정이 새 글에 댓글 → 새 계정에게 알림)
  const comment = (
    await expectStatus('댓글 작성', 201, 'POST', `/api/boards/${boardId}/comments`, {
      token: mainToken,
      body: { content: '검증 댓글' },
    })
  ).json;
  const comments = (await call('GET', `/api/boards/${boardId}/comments`)).json;
  const list = Array.isArray(comments) ? comments : comments?.content ?? comments?.comments ?? [];
  check('댓글 목록에 보임', list.length === 1, JSON.stringify(comments)?.slice(0, 120));
  await expectStatus('댓글 수정', 200, 'PUT', `/api/comments/${comment?.id}`, {
    token: mainToken,
    body: { content: '검증 댓글(수정)' },
  });
  await expectStatus('남의 댓글 삭제', 403, 'DELETE', `/api/comments/${comment?.id}`, { token: t });

  // 알림
  const unread = (await expectStatus('안 읽은 알림 수', 200, 'GET', '/api/notifications/unread-count', { token: t })).json;
  const unreadCount = typeof unread === 'number' ? unread : unread?.count ?? unread?.unread_count ?? unread?.unreadCount;
  check('댓글 알림 생성됨', unreadCount === 1, JSON.stringify(unread));
  const notis = (await call('GET', '/api/notifications?page=0&size=30', { token: t })).json;
  const notiList = Array.isArray(notis) ? notis : notis?.content ?? [];
  const notiId = notiList[0]?.id;
  await expectStatus('알림 읽음', 204, 'PATCH', `/api/notifications/${notiId}/read`, { token: t }).catch(() => {});
  await expectStatus('모두 읽음', 200, 'PATCH', '/api/notifications/read-all', { token: t }).catch(() => {});

  await expectStatus('댓글 삭제', 204, 'DELETE', `/api/comments/${comment?.id}`, { token: mainToken });

  // 리뷰
  const review = (
    await expectStatus('리뷰 작성', 201, 'POST', '/api/restaurants/2/reviews', {
      token: t,
      body: { rating: 5, content: '검증 리뷰' },
    })
  ).json;
  await expectStatus('별점 범위 밖 리뷰', 400, 'POST', '/api/restaurants/2/reviews', {
    token: t,
    body: { rating: 9, content: 'x' },
  });
  await expectStatus('리뷰 수정', 200, 'PUT', `/api/reviews/${review?.id}`, { token: t, body: { rating: 3, content: '수정' } });
  await expectStatus('리뷰 삭제', 204, 'DELETE', `/api/reviews/${review?.id}`, { token: t });

  // 지도
  const map = (
    await expectStatus('지도 생성', 201, 'POST', '/api/maps', {
      token: t,
      body: { title: '검증 지도', is_public: false, restaurant_ids: [1, 2, 3] },
    })
  ).json;
  const mapId = map?.id;
  await expectStatus('비공개 지도 남이 조회', 403, 'GET', `/api/maps/${mapId}`, { token: mainToken });
  await expectStatus('지도에 맛집 추가', 201, 'POST', `/api/maps/${mapId}/restaurants/4`, { token: t }).catch(() => {});
  await expectStatus('지도 공개 전환', 200, 'PATCH', `/api/maps/${mapId}/visibility`, { token: t, body: { is_public: true } });
  await expectStatus('공개 지도 남이 조회', 200, 'GET', `/api/maps/${mapId}`, { token: mainToken });
  await expectStatus('지도에서 맛집 빼기', 204, 'DELETE', `/api/maps/${mapId}/restaurants/1`, { token: t });
  await expectStatus('지도 삭제', 204, 'DELETE', `/api/maps/${mapId}`, { token: t });

  // 모임
  const meet = (
    await expectStatus('모임 생성', 201, 'POST', '/api/meets', {
      token: t,
      body: {
        title: '검증 모임',
        description: '같이 먹어요',
        location: '서울 종로구',
        meeting_at: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 19),
        max_participants: 2,
      },
    })
  ).json;
  const meetId = meet?.id;
  await expectStatus('모임 참여', 201, 'POST', `/api/meets/${meetId}/participants`, { token: mainToken }).catch(() => {});
  const cap = (await call('GET', `/api/meets/${meetId}/capacity`)).json;
  check('정원 2명 다 참', cap?.is_full === true || cap?.remaining_seats === 0, JSON.stringify(cap));
  const third = await login('perf2@remap.test', 'perf1234!');
  await expectStatus('정원 초과 참여', 409, 'POST', `/api/meets/${meetId}/participants`, { token: third });
  await expectStatus('모임 참여 취소', 200, 'DELETE', `/api/meets/${meetId}/participants/me`, { token: mainToken });
  await expectStatus('모집 마감', 200, 'PATCH', `/api/meets/${meetId}/status`, { token: t, body: { is_recruiting: false } });
  await expectStatus('모임 삭제', 204, 'DELETE', `/api/meets/${meetId}`, { token: t });

  // 팔로우
  await expectStatus('팔로우', 201, 'POST', '/api/users/1/follow', { token: t }).catch(() => {});
  const stats = (await call('GET', '/api/users/1/follow-stats', { token: t })).json;
  check('팔로우 통계 응답', stats && typeof stats === 'object', JSON.stringify(stats));
  await expectStatus('자기 자신 팔로우', 400, 'POST', `/api/users/${myId}/follow`, { token: t });
  await expectStatus('언팔로우', 200, 'DELETE', '/api/users/1/follow', { token: t });

  // 글 삭제
  await expectStatus('글 삭제', 204, 'DELETE', `/api/boards/${boardId}`, { token: t });
  await expectStatus('삭제된 글 조회', 404, 'GET', `/api/boards/${boardId}`);

  console.log('\n[3] 권한/에러');
  await expectStatus('토큰 없이 마이페이지', 401, 'GET', '/api/mypage');
  await expectStatus('위조 토큰', 401, 'GET', '/api/mypage', { token: 'abc.def.ghi' });
  await expectStatus('토큰 없이 글 작성', 401, 'POST', '/api/boards', {
    body: { title: 'x', category: 'REVIEW', blocks: [{ type: 'text', text: 'x' }] },
  });
  await expectStatus('없는 맛집', 404, 'GET', '/api/restaurants/99999999');
  await expectStatus('없는 게시글', 404, 'GET', '/api/boards/99999999');
  await expectStatus('없는 모임', 404, 'GET', '/api/meets/99999999');
  await expectStatus('페이지 크기 상한', 200, 'GET', '/api/restaurants?page=0&size=100000');
}

async function main() {
  const mainToken = await login('perf1@remap.test', 'perf1234!');
  if (!mainToken) throw new Error('perf1@remap.test 로그인 실패. perf/db/setup.sh 로 DB 를 만들었는지 확인하세요.');

  await snapshots(mainToken);
  await flows(mainToken);

  console.log(`\n결과: ${pass}개 통과, ${failures.length}개 실패`);
  const outDir = join(RES, LABEL);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, 'smoke.json'),
    JSON.stringify({ date: new Date().toISOString(), pass, fail: failures.length, failures }, null, 2),
  );
  if (failures.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
