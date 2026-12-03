// 백엔드 API 성능 측정
//
//   node perf/backend/bench.mjs <라벨>        예) node perf/backend/bench.mjs baseline
//
// 전제: 백엔드가 perf 프로파일(remap_perf DB)로 http://localhost:8080 에 떠 있어야 한다.
//
// API 마다 세 가지를 잰다.
//   1) 쿼리 수   : 요청 1번에 DB 로 나가는 SELECT 수 (MySQL Com_select 증가량 / 요청 수)
//                  N+1 문제를 숫자로 보여 준다.
//   2) 응답 시간 : 혼자 순차로 요청할 때의 p50 / p95 / 평균 (ms)
//   3) 처리량    : 동시 사용자 CONCURRENCY 명이 DURATION 초 동안 계속 요청할 때의 초당 처리 수(RPS)
//
// 결과는 perf/results/<라벨>/backend.json 과 backend.md 에 저장된다.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const BASE = process.env.BENCH_BASE_URL ?? 'http://localhost:8080';
const LABEL = process.argv[2] ?? 'run';
// JIT 워밍업 + 커넥션 풀 채우기. 전체를 돌 때는 앞 시나리오들이 JVM 을 데워 주지만, BENCH_ONLY 로 막 띄운 서버에서
// 하나만 잴 때는 50번으로 부족하다 (⑥에서 회차마다 점점 빨라지는 걸로 확인). 그때는 BENCH_WARMUP=2000 처럼 늘린다.
const WARMUP = Number(process.env.BENCH_WARMUP ?? 50);
const SAMPLES = 200; // 응답 시간 표본 수
const QUERY_SAMPLES = 20;
const CONCURRENCY = 20;
const DURATION_SEC = 8;

const EMAIL = 'perf1@remap.test';
const PASSWORD = 'perf1234!';

// 실제 화면에서 자주 불리는 조회 API 들. (쓰기 API 는 데이터를 바꿔 다음 측정에 영향을 주므로 뺐다)
// auth: 로그인이 필요한 API
const SCENARIOS = [
  { name: '홈 요약', path: '/api/home/summary' },
  { name: '맛집 목록', path: '/api/restaurants?page=0&size=20' },
  { name: '맛집 목록(카테고리)', path: `/api/restaurants?category=${enc('한식')}&page=0&size=20` },
  { name: '맛집 검색(이름)', path: `/api/restaurants?name=${enc('스시')}&page=0&size=20` },
  { name: '주변 맛집', path: '/api/restaurants/nearby?latitude=37.55&longitude=126.98&limit=50' },
  { name: '맛집 상세(인기)', path: '/api/restaurants/1' },
  { name: '맛집 리뷰 목록', path: '/api/restaurants/1/reviews?page=0&size=20' },
  { name: '게시글 목록', path: '/api/boards?page=0&size=10' },
  { name: '게시글 검색', path: `/api/boards?keyword=${enc('삼계탕')}&page=0&size=10` }, // 글 25% 가 일치
  // ④ 에서 추가. 검색 비용은 "몇 개가 일치하느냐"에 따라 크게 달라서 일치 비율별로 나눠 잰다.
  { name: '게시글 검색(드문 단어)', path: `/api/boards?keyword=${enc('후기 123')}&page=0&size=10` }, // 11건
  { name: '게시글 검색(결과 없음)', path: `/api/boards?keyword=${enc('없는검색어')}&page=0&size=10` }, // 0건
  { name: '게시글 검색(작성자)', path: `/api/boards?keyword=${enc('사용자12')}&page=0&size=10` }, // 110건, 작성자 이름 일치
  { name: '게시글 검색(전체 일치)', path: `/api/boards?keyword=${enc('맛집 후기')}&page=0&size=10` }, // 1만 건 모두
  { name: '게시글 검색(한 글자)', path: `/api/boards?keyword=${enc('맛')}&page=0&size=10` }, // 1만 건, 한 글자
  { name: '게시글 상세(인기)', path: '/api/boards/1' },
  { name: '댓글 목록(인기글)', path: '/api/boards/1/comments' },
  { name: '팔로우 글 모아보기', path: '/api/boards/following?page=0&size=10', auth: true },
  { name: '공개 지도 목록', path: '/api/maps/public?page=0&size=20' },
  { name: '팔로우 지도 모아보기', path: '/api/maps/following?page=0&size=20', auth: true },
  { name: '지도 상세', path: '/api/maps/1' },
  { name: '내 지도 목록', path: '/api/maps/me', auth: true },
  { name: '내 저장 맛집', path: '/api/maps/me/restaurants?page=0&size=20', auth: true },
  { name: '모임 목록', path: '/api/meets?page=0&size=20' },
  { name: '모임 상세', path: '/api/meets/7' },
  { name: '마이페이지', path: '/api/mypage', auth: true },
  { name: '알림 목록', path: '/api/notifications?page=0&size=30', auth: true },
  { name: '안 읽은 알림 수', path: '/api/notifications/unread-count', auth: true },
  { name: '팔로워 목록', path: '/api/users/2/followers', auth: true },
  { name: '팔로우 통계', path: '/api/users/1/follow-stats' },
];

function enc(s) {
  return encodeURIComponent(s);
}

function mysqlStatus(name) {
  const out = execFileSync(
    'mysql',
    ['-u' + (process.env.DB_USERNAME ?? 'root'), '-N', '-e', `SHOW GLOBAL STATUS LIKE '${name}'`],
    { env: { ...process.env, MYSQL_PWD: process.env.DB_PASSWORD ?? '' } },
  ).toString();
  return Number(out.trim().split(/\s+/)[1]);
}

async function login() {
  const res = await fetch(`${BASE}/api/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  if (!res.ok) throw new Error(`로그인 실패: ${res.status} ${await res.text()}`);
  const body = await res.json();
  return body.accessToken ?? body.access_token;
}

async function hit(url, headers) {
  const t0 = performance.now();
  const res = await fetch(url, { headers });
  const buf = await res.arrayBuffer();
  const ms = performance.now() - t0;
  if (!res.ok) throw new Error(`${url} -> ${res.status} ${Buffer.from(buf).toString().slice(0, 200)}`);
  return { ms, bytes: buf.byteLength };
}

function percentile(sorted, p) {
  const i = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, i)];
}

const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

async function measure(s, token) {
  const url = BASE + s.path;
  const headers = s.auth ? { Authorization: `Bearer ${token}` } : {};

  for (let i = 0; i < WARMUP; i++) await hit(url, headers);

  // 1) 쿼리 수
  const before = mysqlStatus('Com_select');
  let bytes = 0;
  for (let i = 0; i < QUERY_SAMPLES; i++) bytes = (await hit(url, headers)).bytes;
  const after = mysqlStatus('Com_select');
  // mysql CLI 는 접속할 때 SELECT @@version_comment 를 1번 실행하므로 after 조회분 1개를 뺀다.
  const queries = (after - before - 1) / QUERY_SAMPLES;

  // 2) 순차 응답 시간
  const times = [];
  for (let i = 0; i < SAMPLES; i++) times.push((await hit(url, headers)).ms);
  times.sort((a, b) => a - b);

  // 3) 동시 처리량
  let done = 0;
  const end = performance.now() + DURATION_SEC * 1000;
  const loadTimes = [];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (performance.now() < end) {
        loadTimes.push((await hit(url, headers)).ms);
        done++;
      }
    }),
  );
  loadTimes.sort((a, b) => a - b);

  return {
    name: s.name,
    path: s.path,
    queries: round(queries, 2),
    responseBytes: bytes,
    p50: round(percentile(times, 50), 2),
    p95: round(percentile(times, 95), 2),
    avg: round(times.reduce((a, b) => a + b, 0) / times.length, 2),
    rps: round(done / DURATION_SEC, 1),
    loadP95: round(percentile(loadTimes, 95), 2),
  };
}

// BENCH_ONLY=마이페이지 처럼 주면 이름에 그 글자가 들어간 시나리오만 잰다. (작은 API 를 여러 번 반복 측정할 때)
const ONLY = process.env.BENCH_ONLY;

async function main() {
  const token = await login();
  const results = [];
  const targets = ONLY ? SCENARIOS.filter((s) => s.name.includes(ONLY)) : SCENARIOS;
  if (targets.length === 0) throw new Error(`BENCH_ONLY=${ONLY} 에 맞는 시나리오가 없음`);
  for (const s of targets) {
    process.stdout.write(`- ${s.name} ... `);
    const r = await measure(s, token);
    results.push(r);
    console.log(`쿼리 ${r.queries}개 | p50 ${r.p50}ms | p95 ${r.p95}ms | ${r.rps} req/s`);
  }

  const env = {
    date: new Date().toISOString(),
    node: process.version,
    cpu: os.cpus()[0]?.model,
    cores: os.cpus().length,
    memGB: round(os.totalmem() / 1024 ** 3, 0),
    settings: { WARMUP, SAMPLES, QUERY_SAMPLES, CONCURRENCY, DURATION_SEC },
  };

  const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'results', LABEL);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'backend.json'), JSON.stringify({ env, results }, null, 2));

  const md = [
    `# 백엔드 측정 결과 (${LABEL})`,
    '',
    `- 측정일: ${env.date}`,
    `- 환경: ${env.cpu} (${env.cores} threads), RAM ${env.memGB}GB, Node ${env.node}`,
    `- 방법: 워밍업 ${WARMUP}회 → 순차 ${SAMPLES}회(응답 시간) → 동시 ${CONCURRENCY}명 × ${DURATION_SEC}초(처리량)`,
    '',
    '| API | 쿼리 수 | p50 (ms) | p95 (ms) | 평균 (ms) | 처리량 (req/s) | 부하 p95 (ms) | 응답 크기 |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
    ...results.map(
      (r) =>
        `| ${r.name} | ${r.queries} | ${r.p50} | ${r.p95} | ${r.avg} | ${r.rps} | ${r.loadP95} | ${(r.responseBytes / 1024).toFixed(1)}KB |`,
    ),
    '',
  ].join('\n');
  writeFileSync(join(outDir, 'backend.md'), md);
  console.log(`\n저장: ${outDir}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
