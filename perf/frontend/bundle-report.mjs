// 프론트엔드 빌드 결과(번들) 크기 측정
//
//   (frontend 에서 npm run build 후)
//   node perf/frontend/bundle-report.mjs <라벨>
//
// "첫 화면 로딩" 에 실제로 내려받는 파일(index.html 이 직접 불러오는 JS/CSS + modulepreload)과
// 전체 번들을 나눠서 원본 / gzip / brotli 크기를 잰다.
// 사용자가 실제로 네트워크로 받는 크기는 gzip(또는 brotli) 기준이다.
import { readFileSync, readdirSync, statSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';

const LABEL = process.argv[2] ?? 'run';
const here = dirname(fileURLToPath(import.meta.url));
const DIST = join(here, '..', '..', 'frontend', 'dist');

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

function sizes(file) {
  const buf = readFileSync(file);
  return {
    raw: buf.length,
    gzip: gzipSync(buf, { level: 9 }).length,
    brotli: brotliCompressSync(buf, {
      params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
    }).length,
  };
}

const kb = (b) => (b / 1024).toFixed(1);

const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const initialRefs = new Set(
  [...html.matchAll(/(?:src|href)="\/?([^"]+\.(?:js|css))"/g)].map((m) => m[1].replace(/\\/g, '/')),
);

const files = walk(DIST)
  .filter((f) => ['.js', '.css'].includes(extname(f)))
  .map((f) => {
    const rel = relative(DIST, f).replace(/\\/g, '/');
    return { file: rel, type: extname(f).slice(1), initial: initialRefs.has(rel), ...sizes(f) };
  })
  .sort((a, b) => b.raw - a.raw);

const sum = (list, key) => list.reduce((a, f) => a + f[key], 0);
const group = (list) => ({
  count: list.length,
  raw: sum(list, 'raw'),
  gzip: sum(list, 'gzip'),
  brotli: sum(list, 'brotli'),
});

const initial = files.filter((f) => f.initial);
const summary = {
  initialJs: group(initial.filter((f) => f.type === 'js')),
  initialCss: group(initial.filter((f) => f.type === 'css')),
  initialTotal: group(initial),
  allJs: group(files.filter((f) => f.type === 'js')),
  allCss: group(files.filter((f) => f.type === 'css')),
  largestJs: files.find((f) => f.type === 'js'),
};

// ---------------------------------------------------------------------------
// 페이지별 "첫 로딩" JS
// 코드 스플리팅 후에는 index.html 이 부르는 엔트리만으로는 화면이 안 그려진다.
// 엔트리 실행 → 라우터가 해당 페이지 청크를 import() → 그 청크가 정적으로 import 하는 공용 청크.
// 그래서 (엔트리 + 페이지 청크)에서 정적 import 를 끝까지 따라간 파일 전체를 합친다.
// 동적 import (예: 모임 채팅의 Firebase) 는 그 화면에 바로 필요하지 않으므로 뺀다.
// 베이스라인처럼 파일이 1개면 모든 페이지의 첫 로딩 = 그 1개.
// ---------------------------------------------------------------------------
const byName = new Map(files.map((f) => [f.file, f]));
const staticImports = (file) => {
  const code = readFileSync(join(DIST, file), 'utf8');
  // minify 된 Vite 출력: import{a as b}from"./x.js" / import"./x.js"  (import("./x.js") 는 동적이라 제외)
  return [...code.matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)]
    .map((m) => join(dirname(file), m[1]).replace(/\\/g, '/'))
    .filter((f) => byName.has(f));
};
const closure = (start) => {
  const seen = new Set();
  const stack = [...start];
  while (stack.length) {
    const f = stack.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    stack.push(...staticImports(f));
  }
  return seen;
};
const entryJs = initial.filter((f) => f.type === 'js').map((f) => f.file);
const PAGES = ['HomePage', 'LoginPage', 'BlogPage', 'BoardDetailPage', 'RestaurantDetailPage', 'MeetupsPage', 'MeetDetailPage', 'MapPage', 'MyPage'];
const pageLoads = PAGES.map((page) => {
  const chunk = files.find((f) => f.type === 'js' && new RegExp(`(^|/)${page}-[\\w-]+\\.js$`).test(f.file));
  const set = closure(chunk ? [...entryJs, chunk.file] : entryJs);
  const list = [...set].map((f) => byName.get(f));
  return { page, split: !!chunk, files: list.length, ...group(list) };
});
summary.pageLoads = pageLoads;

const outDir = join(here, '..', 'results', LABEL);
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'bundle.json'), JSON.stringify({ date: new Date().toISOString(), summary, files }, null, 2));

const row = (name, g) => `| ${name} | ${g.count} | ${kb(g.raw)} | ${kb(g.gzip)} | ${kb(g.brotli)} |`;
const md = [
  `# 프론트엔드 번들 크기 (${LABEL})`,
  '',
  '| 구분 | 파일 수 | 원본 (KB) | gzip (KB) | brotli (KB) |',
  '|---|---:|---:|---:|---:|',
  row('**첫 화면 JS**', summary.initialJs),
  row('첫 화면 CSS', summary.initialCss),
  row('**첫 화면 합계**', summary.initialTotal),
  row('전체 JS', summary.allJs),
  row('전체 CSS', summary.allCss),
  '',
  '## 페이지별 첫 로딩 JS (엔트리 + 페이지 청크 + 정적 의존 청크)',
  '',
  '| 페이지 | 파일 수 | 원본 (KB) | gzip (KB) |',
  '|---|---:|---:|---:|',
  ...pageLoads.map((p) => `| ${p.page} | ${p.files} | ${kb(p.raw)} | ${kb(p.gzip)} |`),
  '',
  '## 파일별 (큰 순서, 상위 15개)',
  '',
  '| 파일 | 첫 화면 | 원본 (KB) | gzip (KB) |',
  '|---|:---:|---:|---:|',
  ...files.slice(0, 15).map((f) => `| ${f.file} | ${f.initial ? '✅' : ''} | ${kb(f.raw)} | ${kb(f.gzip)} |`),
  '',
].join('\n');
writeFileSync(join(outDir, 'bundle.md'), md);
console.log(md);
