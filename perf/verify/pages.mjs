// 화면 검증: 모든 페이지를 실제 브라우저(헤드리스 Chrome)로 열어 본다.
//
//   (최초 1회) cd perf && npm install
//   node perf/verify/pages.mjs <라벨>
//
// 전제: 백엔드(perf 프로파일) + vite preview --port 5173 이 떠 있어야 한다.
//       (카카오 지도 SDK 는 등록된 도메인 localhost:5173 에서만 동작한다)
//
// 페이지마다 확인하는 것
//   - 화면에 내용이 그려졌는가 (#root 글자 수)
//   - 콘솔 에러 / 처리되지 않은 JS 예외가 없는가
//   - 실패한 요청(4xx/5xx, 네트워크 오류)이 없는가
// 코드 스플리팅처럼 "빌드는 되는데 특정 페이지만 안 뜨는" 회귀를 잡기 위한 것이다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const LABEL = process.argv[2] ?? 'run';
const BASE = process.env.FRONT_BASE_URL ?? 'http://localhost:5173';
const API = process.env.BENCH_BASE_URL ?? 'http://localhost:8080';
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const TOKEN_KEY = 'remap.accessToken';

// [경로, 로그인 필요 여부]
const PAGES = [
  ['/', false],
  ['/login', false],
  ['/signup', false],
  ['/map', false],
  ['/restaurants/1', false],
  ['/maps', false],
  ['/maps/1', false],
  ['/blog', false],
  ['/blog/1', false],
  ['/meetups', false],
  ['/meetups/7', false],
  ['/users/2', false],
  ['/blog/write', true],
  ['/my-map', true],
  ['/mypage', true],
  ['/notifications', true],
  ['/restaurants/new', true],
  ['/blog/1/edit', true],
  // perf1 은 7번 모임 참여자 → 채팅(지연 로딩되는 MeetChat)이 보이는 화면
  ['/meetups/7', true],
];

// 화면 안에서 링크를 눌러 이동 (주소창 이동과 달리, 지연 로딩된 페이지 청크를 이때 받는다)
// [출발 경로, 누를 링크의 href, 로그인 필요 여부, (선택) 링크가 보이도록 먼저 누를 버튼 selector]
const NAVIGATIONS = [
  ['/', '/blog', false],
  ['/blog', '/meetups', false],
  ['/meetups', '/maps', false],
  ['/', '/login', false],
  ['/', '/mypage', true],
  // '알림 전체 보기' 링크는 헤더의 알림 종 버튼을 눌러야 나타난다.
  ['/mypage', '/notifications', true, 'button[aria-label="알림"]'],
];

// 코드와 무관한 알려진 문제 (결과에는 표시하되 실패로 치지 않는다)
const IGNORE = [/\/favicon\.ico/];

const res = await fetch(`${API}/api/users/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email: 'perf1@remap.test', password: 'perf1234!' }),
});
const { accessToken } = await res.json();
if (!accessToken) throw new Error('로그인 실패. 백엔드/DB 상태를 확인하세요.');

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const results = [];

for (const [path, auth] of PAGES) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const problems = [];
  page.on('pageerror', (e) => problems.push(`JS 예외: ${e.message.slice(0, 160)}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`콘솔: ${m.text().slice(0, 160)}`));
  page.on('requestfailed', (r) => problems.push(`요청 실패: ${r.failure()?.errorText} ${r.url().slice(0, 120)}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`HTTP ${r.status()} ${r.url().replace(BASE, '')}`));

  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.evaluate((k, t, a) => (a ? localStorage.setItem(k, t) : localStorage.clear()), TOKEN_KEY, accessToken, auth);

  const t0 = Date.now();
  await page.goto(BASE + path, { waitUntil: 'networkidle0', timeout: 30000 }).catch((e) => problems.push(`이동 실패: ${e.message}`));
  const ms = Date.now() - t0;
  const { chars, finalPath } = await page.evaluate(() => ({
    chars: document.querySelector('#root')?.innerText.trim().length ?? 0,
    finalPath: location.pathname,
  }));
  await page.close();

  // "콘솔: Failed to load resource" 는 위의 HTTP 4xx 와 같은 사건이라, 무시 대상이면 같이 뺀다.
  const real = problems.filter((p) => !IGNORE.some((re) => re.test(p)));
  const ignoredHttp = problems.some((p) => p.startsWith('HTTP') && IGNORE.some((re) => re.test(p)));
  const errors = ignoredHttp ? real.filter((p) => !p.startsWith('콘솔: Failed to load resource')) : real;
  const ok = chars > 50 && errors.length === 0 && finalPath === path;

  results.push({ path, auth, ok, ms, chars, finalPath, errors, ignored: problems.length - errors.length });
  console.log(`${ok ? 'OK' : 'NG'}  ${path.padEnd(18)} ${auth ? '(로그인)' : '        '} ${String(ms).padStart(5)}ms  글자 ${chars}`);
  for (const e of errors) console.log(`      ${e}`);
}
console.log('\n[화면 안 링크 이동]');
for (const [from, href, auth, opener] of NAVIGATIONS) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });
  const problems = [];
  page.on('pageerror', (e) => problems.push(`JS 예외: ${e.message.slice(0, 160)}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`콘솔: ${m.text().slice(0, 160)}`));
  page.on('response', (r) => r.status() >= 400 && problems.push(`HTTP ${r.status()} ${r.url().replace(BASE, '')}`));

  await page.goto(BASE + '/login', { waitUntil: 'domcontentloaded' });
  await page.evaluate((k, t, a) => (a ? localStorage.setItem(k, t) : localStorage.clear()), TOKEN_KEY, accessToken, auth);
  await page.goto(BASE + from, { waitUntil: 'networkidle0', timeout: 30000 });

  const loadsBefore = new Set();
  page.on('request', (r) => r.url().endsWith('.js') && loadsBefore.add(r.url().split('/').pop()));
  if (opener) await page.click(opener).catch(() => problems.push(`버튼 없음: ${opener}`));
  const clicked = await page.evaluate((h) => {
    const a = [...document.querySelectorAll('a')].find((x) => x.getAttribute('href') === h);
    if (!a) return false;
    a.click();
    return true;
  }, href);
  if (!clicked) problems.push(`링크 없음: a[href="${href}"]`);
  await page.waitForFunction((h) => location.pathname === h, { timeout: 15000 }, href).catch(() => problems.push('주소가 안 바뀜'));
  await page.waitForNetworkIdle({ idleTime: 500, timeout: 20000 }).catch(() => {});
  const { chars, finalPath, fullReload } = await page.evaluate(() => ({
    chars: document.querySelector('#root')?.innerText.trim().length ?? 0,
    finalPath: location.pathname,
    // 링크 이동이 전체 새로고침이 아니라 SPA 이동이었는지 (새로고침이면 navigation 기록이 2개)
    fullReload: performance.getEntriesByType('navigation').length !== 1,
  }));
  await page.close();

  const errors = problems.filter((p) => !IGNORE.some((re) => re.test(p)) && !p.startsWith('콘솔: Failed to load resource'));
  const ok = chars > 50 && errors.length === 0 && finalPath === href && !fullReload;
  const chunks = [...loadsBefore].join(', ') || '(추가로 받은 JS 없음)';
  results.push({ path: `${from} → ${href}`, auth, ok, chars, finalPath, errors, chunks });
  console.log(`${ok ? 'OK' : 'NG'}  ${(from + ' → ' + href).padEnd(28)} ${auth ? '(로그인)' : '        '} 글자 ${chars}  받은 JS: ${chunks}`);
  for (const e of errors) console.log(`      ${e}`);
}

await browser.close();

const okCount = results.filter((r) => r.ok).length;
console.log(`\n결과: ${okCount}/${results.length} 정상`);

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'results', LABEL);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'pages.json'), JSON.stringify({ date: new Date().toISOString(), base: BASE, results }, null, 2));
if (okCount !== results.length) process.exit(1);
