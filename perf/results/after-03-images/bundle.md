# 프론트엔드 번들 크기 (after-03-images)

| 구분 | 파일 수 | 원본 (KB) | gzip (KB) | brotli (KB) |
|---|---:|---:|---:|---:|
| **첫 화면 JS** | 1 | 255.7 | 82.7 | 72.1 |
| 첫 화면 CSS | 1 | 143.9 | 21.5 | 17.2 |
| **첫 화면 합계** | 2 | 399.6 | 104.2 | 89.3 |
| 전체 JS | 55 | 1149.5 | 329.6 | 281.6 |
| 전체 CSS | 1 | 143.9 | 21.5 | 17.2 |

## 페이지별 첫 로딩 JS (엔트리 + 페이지 청크 + 정적 의존 청크)

| 페이지 | 파일 수 | 원본 (KB) | gzip (KB) |
|---|---:|---:|---:|
| HomePage | 15 | 289.1 | 95.3 |
| LoginPage | 5 | 262.8 | 85.6 |
| BlogPage | 9 | 269.1 | 88.4 |
| BoardDetailPage | 12 | 272.4 | 90.2 |
| RestaurantDetailPage | 12 | 274.5 | 90.2 |
| MeetupsPage | 13 | 283.3 | 93.6 |
| MeetDetailPage | 14 | 282.6 | 94.2 |
| MapPage | 9 | 283.6 | 93.1 |
| MyPage | 16 | 291.5 | 95.1 |

## 파일별 (큰 순서, 상위 15개)

| 파일 | 첫 화면 | 원본 (KB) | gzip (KB) |
|---|:---:|---:|---:|
| assets/MeetChat-BLb9noh4.js |  | 661.4 | 165.6 |
| assets/index-4HL_PHit.js | ✅ | 255.7 | 82.7 |
| assets/index-DEjqMAdH.css | ✅ | 143.9 | 21.5 |
| assets/MyPage-DXAxFKPL.js |  | 26.6 | 7.0 |
| assets/HomePage-BPeqLoGv.js |  | 18.3 | 6.0 |
| assets/MyMapPage-DNn37U-K.js |  | 17.5 | 5.1 |
| assets/MapPage-6FlamZah.js |  | 16.9 | 5.2 |
| assets/BoardEditorPage-BV1Z64jQ.js |  | 13.8 | 4.9 |
| assets/RestaurantDetailPage-CNlvP8IV.js |  | 13.4 | 4.1 |
| assets/MeetDetailPage-CbT7l-oU.js |  | 10.3 | 3.6 |
| assets/BlogPage-Cv2WwSwj.js |  | 9.2 | 3.2 |
| assets/UserProfilePage-nKnS8KlM.js |  | 9.1 | 2.7 |
| assets/BoardDetailPage-B3FDNBXS.js |  | 9.0 | 2.9 |
| assets/RestaurantRegisterPage-D7phHDGN.js |  | 9.0 | 3.2 |
| assets/MeetupsPage-D9s_2TOO.js |  | 8.9 | 3.0 |
