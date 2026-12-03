// Lighthouse 로 실제 페이지 로딩 성능 측정
//
//   1) 백엔드: perf 프로파일로 실행 (http://localhost:8080)
//   2) 프론트: cd frontend && npm run build && npx vite preview --port 5173 --strictPort
//   3) node perf/frontend/lighthouse.mjs <라벨>
//
// - Lighthouse 기본값(모바일, 느린 4G + CPU 4배 감속)으로 잰다. 저사양 환경에서 차이가 잘 드러난다.
// - 같은 페이지를 RUNS 번 재서 중앙값을 쓴다. (Lighthouse 는 한 번 잴 때마다 값이 흔들린다)
// - 카카오 지도(/map) 처럼 외부 서버에서 SDK 를 받는 페이지는 네트워크 상태에 따라 값이 흔들려 뺐다.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';

const LABEL = process.argv[2] ?? 'run';
const BASE = process.env.LH_BASE_URL ?? 'http://localhost:5173';
// 이 노트북에서는 TBT 가 회차마다 1~3초씩 흔들려서(3회로는 부족) 5회 중앙값을 쓴다.
const RUNS = Number(process.env.LH_RUNS ?? 5);
const LIGHTHOUSE = 'lighthouse@12.2.1';

const PAGES = [
  { name: '홈', path: '/' },
  { name: '블로그 목록', path: '/blog' },
  { name: '게시글 상세', path: '/blog/1' },
  { name: '맛집 상세', path: '/restaurants/1' },
  { name: '밥친구 모임', path: '/meetups' },
  // 채팅(firebase)을 쓰는 유일한 페이지. firebase 를 분리한 뒤 이 페이지가 느려지지 않았는지 본다.
  { name: '모임 상세(채팅)', path: '/meetups/7' },
  { name: '로그인', path: '/login' },
];

// 특정 페이지만 잴 때: LH_PAGES=/blog/1,/ node perf/frontend/lighthouse.mjs <라벨>
// (한 페이지에만 영향이 있는 최적화는 그 페이지만 재면 전/후를 연달아 빠르게 잴 수 있다)
// ⚠️ Git Bash 는 '/' 로 시작하는 값을 Windows 경로로 바꾼다 (/blog/1 → C:/Program Files/Git/blog/1).
//    MSYS_NO_PATHCONV=1 을 같이 주거나, 아래처럼 끝부분으로 맞춘다.
const ONLY = process.env.LH_PAGES?.split(',').map((s) => s.trim()).filter(Boolean);
if (ONLY?.length) {
  const picked = PAGES.filter((p) => ONLY.some((o) => o === p.path || o.endsWith(`/Git${p.path}`)));
  if (!picked.length) throw new Error(`LH_PAGES 와 일치하는 페이지가 없습니다: ${ONLY.join(', ')}`);
  PAGES.splice(0, PAGES.length, ...picked);
}

const METRICS = {
  score: (r) => Math.round(r.categories.performance.score * 100),
  fcp: (r) => r.audits['first-contentful-paint'].numericValue,
  lcp: (r) => r.audits['largest-contentful-paint'].numericValue,
  tbt: (r) => r.audits['total-blocking-time'].numericValue,
  si: (r) => r.audits['speed-index'].numericValue,
  tti: (r) => r.audits['interactive'].numericValue,
  bytes: (r) => r.audits['total-byte-weight'].numericValue,
  jsBytes: (r) =>
    (r.audits['resource-summary']?.details?.items ?? []).find((i) => i.resourceType === 'script')?.transferSize ?? 0,
};

const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
};

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'results', LABEL);
const tmp = join(os.tmpdir(), `remap-lh-${process.pid}.json`);
mkdirSync(outDir, { recursive: true });

const results = [];
for (const page of PAGES) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    process.stdout.write(`- ${page.name} (${i + 1}/${RUNS}) ... `);
    execFileSync(
      'npx',
      [
        '--yes',
        LIGHTHOUSE,
        BASE + page.path,
        '--only-categories=performance',
        '--output=json',
        `--output-path=${tmp}`,
        '--chrome-flags="--headless=new --no-first-run"',
        '--quiet',
      ],
      { stdio: ['ignore', 'ignore', 'inherit'], shell: true },
    );
    const report = JSON.parse(readFileSync(tmp, 'utf8'));
    const m = Object.fromEntries(Object.entries(METRICS).map(([k, f]) => [k, f(report)]));
    runs.push(m);
    console.log(`점수 ${m.score} | LCP ${Math.round(m.lcp)}ms`);
  }
  const med = Object.fromEntries(Object.keys(METRICS).map((k) => [k, median(runs.map((r) => r[k]))]));
  results.push({ ...page, median: med, runs });
}
rmSync(tmp, { force: true });

writeFileSync(
  join(outDir, 'lighthouse.json'),
  JSON.stringify({ date: new Date().toISOString(), lighthouse: LIGHTHOUSE, runs: RUNS, results }, null, 2),
);

const s = (ms) => (ms / 1000).toFixed(2);
const md = [
  `# Lighthouse 측정 결과 (${LABEL})`,
  '',
  `- ${LIGHTHOUSE}, 모바일 기본 프리셋(느린 4G, CPU 4배 감속), 페이지당 ${RUNS}회 중앙값`,
  '',
  '| 페이지 | 성능 점수 | FCP (s) | LCP (s) | TBT (ms) | Speed Index (s) | TTI (s) | 전송량 (KB) | JS 전송량 (KB) |',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  ...results.map(
    ({ name, median: m }) =>
      `| ${name} | ${m.score} | ${s(m.fcp)} | ${s(m.lcp)} | ${Math.round(m.tbt)} | ${s(m.si)} | ${s(m.tti)} | ${(m.bytes / 1024).toFixed(0)} | ${(m.jsBytes / 1024).toFixed(0)} |`,
  ),
  '',
].join('\n');
writeFileSync(join(outDir, 'lighthouse.md'), md);
console.log('\n' + md);
