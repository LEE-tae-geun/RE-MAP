// 게시글 검색 결과 동일성 검증 (최적화 ④ 용)
//
//   node perf/verify/search-equivalence.mjs <라벨>
//   SEARCH_BASE=<이전 라벨> node perf/verify/search-equivalence.mjs <라벨>
//
// 검색 쿼리를 LIKE 전체 스캔에서 FULLTEXT 인덱스 방식으로 바꾸면 "빨라졌지만 결과가 달라진" 상태가 생기기 쉽다.
// (한 글자 검색어, 띄어쓰기, 기호, 영어 불용어 등) 그래서 여러 검색어 x 카테고리 x 페이지 조합의 응답을 통째로 저장하고,
// SEARCH_BASE 를 주면 그때 저장한 응답과 한 글자도 다르지 않은지 비교한다.
//
// 결과: perf/results/<라벨>/search.json
// 전제: 백엔드가 perf 프로파일로 http://localhost:8080 에 떠 있고, remap_perf 는 setup.sh 직후 상태여야 한다.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.BENCH_BASE_URL ?? 'http://localhost:8080';
const LABEL = process.argv[2] ?? 'run';
const SEARCH_BASE = process.env.SEARCH_BASE;
const RES = join(dirname(fileURLToPath(import.meta.url)), '..', 'results');
const DATE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

// 시드 데이터: 제목 "맛집 후기 {n} - {삼계탕|파스타|초밥|떡볶이} 먹고 왔어요", 본문은 블록 JSON(고정 문장 + 유튜브), 작성자 "사용자{n}"
const KEYWORDS = [
  '삼계탕', '파스타', '초밥', '떡볶이', '맛집 후기', '후기 123', '123', '1234', '9999', '10000',
  '맛', '1', '곳', '다녀온 곳', '분위기도 좋고', '훌륭했어요.', '먹고 왔어요',
  '사용자12', '사용자1', '사용자 1', '용자', '없는검색어',
  'youtube', 'dQw4w9WgXcQ', 'format', '"blocks"', 'text',
  // 기호: LIKE 이스케이프(! % _), FULLTEXT 불리언 연산자(+ - * " ( ) ~ < > @)
  '100%', '_', '%', '!', 'a_b', '!!', 'C++', '+삼계탕', '-삼계탕', '삼계*', '"삼계탕"', '(초밥)', '~파스타', '<떡볶이>', '@사용자',
  // 영어 불용어 (MySQL 기본 불용어 목록)
  'is', 'the', 'to', 'a',
  // 앞뒤 공백, 여러 칸 공백
  '  삼계탕  ', '맛집   후기',
];

const VARIANTS = [
  '&page=0&size=10',
  '&page=1&size=10',
  '&category=RECIPE&page=0&size=10',
  '&userId=13&page=0&size=10',
];

function normalize(v) {
  if (Array.isArray(v)) return v.map(normalize);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, normalize(x)]));
  if (typeof v === 'string' && DATE_RE.test(v)) return '<date>';
  return v;
}

async function main() {
  const snap = {};
  for (const k of KEYWORDS) {
    for (const v of VARIANTS) {
      const path = `/api/boards?keyword=${encodeURIComponent(k)}${v}`;
      const res = await fetch(BASE + path);
      const text = await res.text();
      let body;
      try {
        body = normalize(JSON.parse(text));
      } catch {
        body = text;
      }
      snap[path] = { status: res.status, body };
    }
  }

  const outDir = join(RES, LABEL);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'search.json'), JSON.stringify(snap, null, 2));

  const total = Object.keys(snap).length;
  const errors = Object.entries(snap).filter(([, r]) => r.status !== 200);
  console.log(`저장: ${total}개 요청 (200 아님: ${errors.length}개)`);
  for (const [p, r] of errors) console.log(`  ${r.status} ${decodeURIComponent(p)}`);

  if (!SEARCH_BASE) return;
  const basePath = join(RES, SEARCH_BASE, 'search.json');
  if (!existsSync(basePath)) throw new Error(`비교 대상 없음: ${basePath}`);
  const base = JSON.parse(readFileSync(basePath, 'utf8'));

  let same = 0;
  const diffs = [];
  for (const [p, r] of Object.entries(snap)) {
    if (JSON.stringify(r) === JSON.stringify(base[p])) same++;
    else diffs.push(p);
  }
  console.log(`\n${SEARCH_BASE} 와 비교: ${same}/${total} 동일`);
  for (const p of diffs) {
    const a = base[p]?.body;
    const b = snap[p].body;
    console.log(`  다름: ${decodeURIComponent(p)}  (전체 건수 ${a?.totalElements} → ${b?.totalElements})`);
  }
  if (diffs.length) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
