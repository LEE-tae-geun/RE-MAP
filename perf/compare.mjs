// 두 측정 결과를 비교해 개선율(%)을 계산한다.
//
//   node perf/compare.mjs baseline after-01-code-splitting
//
// 결과는 perf/results/compare-<이전>-vs-<이후>.md 로 저장된다.
// 있는 결과(backend / bundle / lighthouse)만 비교한다.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [A, B] = process.argv.slice(2);
if (!A || !B) {
  console.error('사용법: node perf/compare.mjs <이전 라벨> <이후 라벨>');
  process.exit(1);
}
const RES = join(dirname(fileURLToPath(import.meta.url)), 'results');
const load = (label, f) => {
  const p = join(RES, label, f);
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
};

// 작을수록 좋은 값: (이전-이후)/이전 → 양수면 개선
const better = (before, after) => (before === 0 ? 0 : ((before - after) / before) * 100);
// 클수록 좋은 값(처리량, 점수)
const higher = (before, after) => (before === 0 ? 0 : ((after - before) / before) * 100);
const pct = (v) => `${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toFixed(1)}%`;
const kb = (b) => (b / 1024).toFixed(1);

const out = [`# 성능 비교: \`${A}\` → \`${B}\``, '', '▲ = 개선, ▼ = 악화', ''];

const bundleA = load(A, 'bundle.json');
const bundleB = load(B, 'bundle.json');
if (bundleA && bundleB) {
  const a = bundleA.summary;
  const b = bundleB.summary;
  out.push(
    '## 프론트엔드 번들 (gzip 기준)',
    '',
    '| 구분 | 이전 (KB) | 이후 (KB) | 변화 |',
    '|---|---:|---:|---:|',
    ...[
      ['첫 화면 JS', 'initialJs'],
      ['첫 화면 CSS', 'initialCss'],
      ['첫 화면 합계', 'initialTotal'],
      ['전체 JS', 'allJs'],
    ].map(([n, k]) => `| ${n} | ${kb(a[k].gzip)} | ${kb(b[k].gzip)} | ${pct(better(a[k].gzip, b[k].gzip))} |`),
    `| 가장 큰 JS 파일 | ${kb(a.largestJs.gzip)} | ${kb(b.largestJs.gzip)} | ${pct(better(a.largestJs.gzip, b.largestJs.gzip))} |`,
    `| JS 파일 수 | ${a.allJs.count} | ${b.allJs.count} | |`,
    '',
  );
  if (a.pageLoads && b.pageLoads) {
    out.push(
      '### 페이지별 첫 로딩 JS (gzip, 엔트리 + 페이지 청크 + 정적 의존 청크)',
      '',
      '| 페이지 | 이전 (KB) | 이후 (KB) | 변화 |',
      '|---|---:|---:|---:|',
      ...a.pageLoads.map((pa) => {
        const pb = b.pageLoads.find((x) => x.page === pa.page);
        return pb ? `| ${pa.page} | ${kb(pa.gzip)} | ${kb(pb.gzip)} | ${pct(better(pa.gzip, pb.gzip))} |` : null;
      }).filter(Boolean),
      '',
    );
  }
}

const lhA = load(A, 'lighthouse.json');
const lhB = load(B, 'lighthouse.json');
if (lhA && lhB) {
  out.push(
    '## Lighthouse (모바일, 중앙값)',
    '',
    '| 페이지 | 점수 | FCP (s) | LCP (s) | TBT (ms) | Speed Index (s) | JS 전송량 (KB) | 총 전송량 (KB) |',
    '|---|---|---|---|---|---|---|---|',
  );
  for (const pa of lhA.results) {
    const pb = lhB.results.find((r) => r.path === pa.path);
    if (!pb) continue;
    const a = pa.median;
    const b = pb.median;
    out.push(
      `| ${pa.name} | ${a.score} → ${b.score} | ${(a.fcp / 1000).toFixed(2)} → ${(b.fcp / 1000).toFixed(2)} (${pct(better(a.fcp, b.fcp))}) | ${(a.lcp / 1000).toFixed(2)} → ${(b.lcp / 1000).toFixed(2)} (${pct(better(a.lcp, b.lcp))}) | ${Math.round(a.tbt)} → ${Math.round(b.tbt)} | ${(a.si / 1000).toFixed(2)} → ${(b.si / 1000).toFixed(2)} (${pct(better(a.si, b.si))}) | ${kb(a.jsBytes)} → ${kb(b.jsBytes)} (${pct(better(a.jsBytes, b.jsBytes))}) | ${kb(a.bytes)} → ${kb(b.bytes)} (${pct(better(a.bytes, b.bytes))}) |`,
    );
  }
  out.push('');
}

const beA = load(A, 'backend.json');
const beB = load(B, 'backend.json');
if (beA && beB) {
  out.push(
    '## 백엔드 API',
    '',
    '| API | 쿼리 수 | p50 (ms) | p95 (ms) | 처리량 (req/s) |',
    '|---|---|---|---|---|',
  );
  for (const ra of beA.results) {
    const rb = beB.results.find((r) => r.path === ra.path);
    if (!rb) continue;
    out.push(
      `| ${ra.name} | ${ra.queries} → ${rb.queries} | ${ra.p50} → ${rb.p50} (${pct(better(ra.p50, rb.p50))}) | ${ra.p95} → ${rb.p95} (${pct(better(ra.p95, rb.p95))}) | ${ra.rps} → ${rb.rps} (${pct(higher(ra.rps, rb.rps))}) |`,
    );
  }
  out.push('');
}

const md = out.join('\n');
writeFileSync(join(RES, `compare-${A}-vs-${B}.md`), md);
console.log(md);
