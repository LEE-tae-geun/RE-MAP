# 번들 구성 분석 (baseline)

- 대상: `index-*.js` 1개 (원본 1,135.1KB, minify 후 / gzip 293.4KB)
- 방법: 소스맵을 켠 빌드를 임시 폴더에 따로 만든 뒤 `source-map-explorer@2.5.3` 로 패키지별 크기 집계
  (`npx vite build --sourcemap --outDir <임시>` → `npx source-map-explorer index-*.js --json`)

| 패키지 | 크기 (KB) | 비율 |
|---|---:|---:|
| @firebase/firestore | 307.8 | 27.1% |
| re2js (firestore 의존성) | 142.0 | 12.5% |
| [내 코드] pages | 138.0 | 12.2% |
| react-dom | 128.6 | 11.3% |
| firebase | 111.4 | 9.8% |
| [내 코드] 기타 src | 88.7 | 7.8% |
| react-router | 86.0 | 7.6% |
| @firebase/webchannel-wrapper | 50.5 | 4.4% |
| lucide-react | 22.8 | 2.0% |
| @firebase/app | 15.8 | 1.4% |
| @firebase/util | 15.3 | 1.3% |
| react | 7.3 | 0.6% |
| @firebase/component | 5.9 | 0.5% |
| 기타 | 15.0 | 1.3% |

## 묶어서 보면

| 그룹 | 크기 (KB) | 비율 | 쓰는 곳 |
|---|---:|---:|---:|
| **firebase 전체** (firestore, re2js, firebase, webchannel, app, util, component, logger, idb) | **약 654** | **약 57.6%** | 모임 상세의 채팅(`MeetChat`) 한 곳 |
| React (react, react-dom, scheduler) | 약 140 | 12.3% | 전체 |
| react-router | 86.0 | 7.6% | 전체 |
| 내 코드 (pages + 기타 src) | 226.7 | 20.0% | 페이지별 |

## 결론

- 번들의 절반 이상이 **채팅 한 기능**의 코드다. 채팅을 안 쓰는 페이지(로그인, 홈 등)도 전부 받는다.
- MUI / emotion 은 package.json 에는 있지만 **번들에 없다** (import 가 없어서 tree-shaking 으로 빠짐).
  → 이 의존성 제거는 설치/빌드 시간에만 영향이 있고, 사용자 다운로드 크기는 그대로다.
