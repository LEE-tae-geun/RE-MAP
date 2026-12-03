# 성능 측정 (perf)

최적화 전후를 **같은 데이터, 같은 방법**으로 재서 개선율을 숫자로 남기기 위한 폴더입니다.

## 측정 항목

| 구분 | 도구 | 무엇을 보나 |
|---|---|---|
| 백엔드 API | `backend/bench.mjs` | 요청당 쿼리 수(N+1), 응답 시간 p50/p95, 동시 20명 처리량(req/s) |
| 프론트 번들 | `frontend/bundle-report.mjs` | 첫 화면에 내려받는 JS/CSS 크기(원본/gzip/brotli), 전체 번들 크기 |
| 페이지 로딩 | `frontend/lighthouse.mjs` | Lighthouse 성능 점수, FCP, LCP, TBT, Speed Index, JS 전송량 |

## 회귀 검증 (최적화가 기능을 망가뜨리지 않았는지)

성능만 재면 "빨라졌지만 고장 난" 상태를 놓칠 수 있습니다. 최적화할 때마다 아래 두 개를 같이 돌립니다.

| 도구 | 무엇을 보나 |
|---|---|
| `verify/smoke.mjs` | 조회 API 33개 응답 스냅샷을 `baseline` 과 비교, 생성/수정/삭제 흐름, 401/403/404/400 (총 118개 검사. ⑤ 부터 기준은 `after-05-comment-paging`) |
| `verify/pages.mjs` | 18개 페이지를 헤드리스 Chrome 으로 열어 렌더링·콘솔 에러·실패 요청 확인 |
| `verify/search-equivalence.mjs` | 게시글 검색 192개 요청(검색어 48개 × 카테고리/페이지/작성자 조합) 응답을 저장하고 `SEARCH_BASE` 와 한 글자까지 비교 (④ FULLTEXT 전환용) |
| `verify/comment-paging.mjs` | 게시글 상세의 처음 댓글 20개 + '더 보기'(after/size) 를 끝까지 이어 붙인 결과가 전체 댓글 목록과 같은지, 경계값 (⑤ 댓글 페이징용, 56개 검사) |

```bash
cd perf && npm install && cd ..        # 최초 1회 (puppeteer-core, 설치된 Chrome 사용)
node perf/verify/smoke.mjs <라벨>       # 데이터를 쓰므로 끝나면 bash perf/db/setup.sh
node perf/verify/pages.mjs <라벨>       # vite preview --port 5173 필요
SEARCH_BASE=<이전 라벨> node perf/verify/search-equivalence.mjs <라벨>   # 읽기만 함
node perf/verify/comment-paging.mjs              # 읽기만 함
```

### 작은 API 를 따로 잴 때 / 원격 DB 흉내 (⑥ 에서 추가)

```bash
# 한 시나리오만, 워밍업을 늘려서 (막 띄운 서버는 JIT 가 덜 데워져 회차마다 빨라진다)
BENCH_WARMUP=2000 BENCH_ONLY=마이페이지 node perf/backend/bench.mjs <라벨>

# DB 가 다른 서버에 있는 것처럼: 앱 ↔ MySQL 사이에 방향마다 1ms 지연
node perf/tools/latency-proxy.mjs 1 3307 3306
java -jar backend/target/remap-backend-0.0.1-SNAPSHOT.jar --spring.profiles.active=perf   "--spring.datasource.url=jdbc:mysql://127.0.0.1:3307/remap_perf?serverTimezone=Asia/Seoul&characterEncoding=UTF-8"
```

노트북에서는 앱과 DB 가 같은 컴퓨터라 쿼리 왕복이 0.1ms 정도여서 "쿼리 수 줄이기" 효과가 응답 시간에 잘 안 보인다.

## 측정용 데이터 (`remap_perf` DB)

실제 개발 DB(`remap`)에는 데이터가 수십 건뿐이라 최적화 효과가 드러나지 않습니다.
그래서 별도 DB `remap_perf` 에 아래 규모의 데이터를 넣고 잽니다. (`db/seed.sql`, 매번 똑같이 생성됨)

| 테이블 | 행 수 | 비고 |
|---|---:|---|
| user | 1,000 | 비밀번호 전부 `perf1234!` |
| restaurant | 5,000 | 서울 일대 좌표 |
| review | 50,000 | 인기 맛집에 몰리도록 치우침 |
| board / comment | 10,000 / 50,000 | 인기 글에 댓글이 몰림 |
| map / map_restaurant | 3,000 / 30,000 | |
| follow | 약 20,000 | |
| meet / meet_participant | 2,000 / 약 8,000 | |
| notification | 50,000 | |

측정 계정 `perf1@remap.test` 는 팔로우 220명, 알림 1,000개, 모임 40개 참여 등 데이터가 많은 사용자입니다.

## 실행 순서

```bash
# 0. (최초 1회 또는 데이터 초기화가 필요할 때) 측정용 DB 생성
bash perf/db/setup.sh

# 1. 백엔드: perf 프로파일로 실행 (SQL 로그 끔, remap_perf 사용)
cd backend && mvn -q -DskipTests package
java -Xms512m -Xmx1g -jar target/remap-backend-0.0.1-SNAPSHOT.jar --spring.profiles.active=perf

# 2. 백엔드 측정 (다른 터미널, 약 5분)
node perf/backend/bench.mjs <라벨>

# 3. 프론트 번들 측정
cd frontend && npm run build && cd ..
node perf/frontend/bundle-report.mjs <라벨>

# 4. Lighthouse (백엔드가 떠 있는 상태에서)
cd frontend && npx vite preview --port 5173 --strictPort   # 다른 터미널 (카카오에 등록된 포트라 지도도 뜸)
node perf/frontend/lighthouse.mjs <라벨>

# 5. 비교
node perf/compare.mjs baseline <라벨>
```

라벨 예: `baseline`, `after-01-code-splitting`, `after-02-deps` ...
결과는 `results/<라벨>/` 에 JSON(원본)과 Markdown(표)으로 저장됩니다.

## 측정 원칙

- **Lighthouse 는 "이전 코드"와 "이후 코드"를 같은 날, 같은 조건에서 연달아 잰다.**
  같은 코드를 다른 날 재면 TBT/점수가 크게 달라진다. (실제 사례: 같은 코드인데 11/26 → 12/04 에 홈 TBT 2,195 → 333ms, 점수 62 → 85)
  이전 코드는 `git stash push -- frontend/src` → 빌드 → 측정 → `git stash pop` 으로 잰다. 빌드 해시가 기존 결과와 같은지 확인.
- 노트북이면 **충전기 연결 + 전원 모드 "최고 성능"** 을 측정 전에 확인한다.
  (`[System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus` 가 `Online`)
- 날짜가 달라도 비교적 안정적인 지표: FCP, LCP, 전송량(±3%). 불안정한 지표: TBT, 점수.

- 측정 중에는 다른 무거운 프로그램(빌드, 브라우저 탭 다수 등)을 끈다.
- 백엔드는 매번 새로 띄우고, 워밍업 50회 후 잰다. (JIT, 커넥션 풀 영향 제거)
- 외부 API(Gemini AI 추천, 카카오)는 네트워크에 따라 결과가 흔들려 측정에서 뺀다.
- 쓰기 API 는 데이터를 바꿔 다음 측정에 영향을 주므로 조회 API 만 잰다.
- 쿼리 수는 MySQL `Com_select` 증가량으로 센다. 측정 중 같은 MySQL 에 다른 접속이 있으면 값이 틀어진다.
