# 프론트엔드 번들 크기 (after-01-code-splitting)

| 구분 | 파일 수 | 원본 (KB) | gzip (KB) | brotli (KB) |
|---|---:|---:|---:|---:|
| **첫 화면 JS** | 1 | 255.6 | 82.6 | 72.1 |
| 첫 화면 CSS | 1 | 143.2 | 21.4 | 17.1 |
| **첫 화면 합계** | 2 | 398.8 | 104.0 | 89.2 |
| 전체 JS | 54 | 1147.9 | 328.7 | 280.9 |
| 전체 CSS | 1 | 143.2 | 21.4 | 17.1 |

## 페이지별 첫 로딩 JS (엔트리 + 페이지 청크 + 정적 의존 청크)

| 페이지 | 파일 수 | 원본 (KB) | gzip (KB) |
|---|---:|---:|---:|
| HomePage | 15 | 288.5 | 95.0 |
| LoginPage | 5 | 262.8 | 85.6 |
| BlogPage | 9 | 269.0 | 88.4 |
| BoardDetailPage | 11 | 271.2 | 89.4 |
| RestaurantDetailPage | 12 | 274.5 | 90.2 |
| MeetupsPage | 13 | 283.3 | 93.6 |
| MeetDetailPage | 14 | 282.5 | 94.2 |
| MapPage | 9 | 283.6 | 93.1 |
| MyPage | 16 | 291.4 | 95.1 |

## 파일별 (큰 순서, 상위 15개)

| 파일 | 첫 화면 | 원본 (KB) | gzip (KB) |
|---|:---:|---:|---:|
| assets/MeetChat-Cv2GwC8X.js |  | 661.4 | 165.6 |
| assets/index-CGk4fTYT.js | ✅ | 255.6 | 82.6 |
| assets/index-DrUFk7_8.css | ✅ | 143.2 | 21.4 |
| assets/MyPage-_hFmTJCD.js |  | 26.6 | 7.0 |
| assets/HomePage-BSOoyUnO.js |  | 17.7 | 5.7 |
| assets/MyMapPage-LOlXcGHl.js |  | 17.5 | 5.1 |
| assets/MapPage-Bnl7KGdX.js |  | 16.9 | 5.2 |
| assets/BoardEditorPage-cEJ4840K.js |  | 13.9 | 5.0 |
| assets/RestaurantDetailPage-BWakylGZ.js |  | 13.4 | 4.1 |
| assets/MeetDetailPage-DdPZbHj4.js |  | 10.3 | 3.6 |
| assets/BlogPage-B2KcWXCO.js |  | 9.2 | 3.2 |
| assets/BoardDetailPage-CYjEHuGp.js |  | 9.1 | 3.0 |
| assets/UserProfilePage-Cip2umjQ.js |  | 9.1 | 2.7 |
| assets/RestaurantRegisterPage-miBl3oHF.js |  | 9.0 | 3.2 |
| assets/MeetupsPage-3iR07CM3.js |  | 8.9 | 3.0 |
