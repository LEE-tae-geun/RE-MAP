// 댓글 페이징 검증 (최적화 ⑤ 용)
//
//   node perf/verify/comment-paging.mjs
//
// 게시글 상세가 댓글을 전부 담지 않고 처음 20개만 담도록 바꿨다. 나머지는 "더 보기" 가
// GET /api/boards/{id}/comments?after={마지막 id}&size=20 으로 이어 받는다.
// 기준은 예전과 같은 "전체 댓글 목록" (size 없이 호출) 이고, 아래가 모두 맞는지 확인한다.
//   - 상세의 comments 는 전체 목록의 앞 20개와 같다
//   - 상세의 comment_count 는 전체 댓글 수와 같다
//   - 상세 + 더 보기를 끝까지 이어 붙이면 전체 목록과 한 개도 다르지 않다 (빠짐/중복/순서)
//   - size/after 경계값, 없는 게시글
// 전제: 백엔드가 perf 프로파일로 http://localhost:8080 에 떠 있어야 한다. 읽기만 한다.

const BASE = process.env.BENCH_BASE_URL ?? 'http://localhost:8080';
const PAGE = 20;

let pass = 0;
let fail = 0;
function check(name, cond, detail = '') {
  if (cond) pass++;
  else {
    fail++;
    console.log(`  ✗ ${name} ${detail}`);
  }
}

async function get(path) {
  const res = await fetch(BASE + path);
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) : null };
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// 시드 데이터에서 댓글은 최신 글일수록 많다. 1번(498개)부터 앞쪽 글 위주 + 댓글이 적거나 없는 뒤쪽 글.
const BOARD_IDS = [1, 2, 3, 4, 5, 10, 20, 50, 100, 200, 500, 1000, 3000, 5000, 9999, 10000];

async function main() {
  let checkedComments = 0;
  const sizes = {};

  for (const id of BOARD_IDS) {
    const all = (await get(`/api/boards/${id}/comments`)).json;
    const detail = (await get(`/api/boards/${id}`)).json;

    check(`#${id} 상세 comment_count`, detail.comment_count === all.length, `${detail.comment_count} vs ${all.length}`);
    check(`#${id} 상세 처음 ${PAGE}개`, same(detail.comments, all.slice(0, PAGE)));

    // 화면과 같은 방식으로 끝까지 이어 받기
    let joined = [...detail.comments];
    let cursor = detail.comments.at(-1)?.id ?? 0;
    let requests = 0;
    while (joined.length < detail.comment_count) {
      const page = (await get(`/api/boards/${id}/comments?after=${cursor}&size=${PAGE}`)).json;
      requests++;
      if (page.length === 0) break;
      joined = joined.concat(page);
      cursor = page.at(-1).id;
      if (requests > 100) break;
    }
    check(`#${id} 이어 받기 = 전체 목록`, same(joined, all), `${joined.length} vs ${all.length}`);
    checkedComments += all.length;
    sizes[id] = `${all.length}개(더 보기 ${requests}번)`;
  }

  // 경계값 (1번 글: 댓글 498개)
  const all1 = (await get('/api/boards/1/comments')).json;
  const p = async (q) => (await get(`/api/boards/1/comments?${q}`)).json;
  check('size=0 → 1개', (await p('size=0')).length === 1);
  check('size=500 → 100개 (상한)', (await p('size=500')).length === 100);
  check('after 없이 size=5 → 처음 5개', same(await p('size=5'), all1.slice(0, 5)));
  check('after=-5 → 처음부터', same(await p('after=-5&size=5'), all1.slice(0, 5)));
  check('after=마지막 id → 빈 목록', (await p(`after=${all1.at(-1).id}&size=20`)).length === 0);
  const mid = all1[100].id;
  check('after=중간 id → 그 다음부터', same(await p(`after=${mid}&size=20`), all1.slice(101, 121)));
  check('없는 게시글 → 404', (await get('/api/boards/99999999/comments?size=20')).status === 404);
  check('size 없이 → 예전처럼 전부', all1.length === 498, String(all1.length));

  console.log(`게시글 ${BOARD_IDS.length}개, 댓글 ${checkedComments}개 확인`);
  console.log(`  ${Object.entries(sizes).map(([k, v]) => `#${k} ${v}`).join(', ')}`);
  console.log(`결과: ${pass}개 통과, ${fail}개 실패`);
  if (fail) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
