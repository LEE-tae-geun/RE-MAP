# 프론트엔드 번들 크기 (after-02-youtube-facade)

| 구분 | 파일 수 | 원본 (KB) | gzip (KB) | brotli (KB) |
|---|---:|---:|---:|---:|
| **첫 화면 JS** | 1 | 255.7 | 82.7 | 72.0 |
| 첫 화면 CSS | 1 | 143.9 | 21.5 | 17.2 |
| **첫 화면 합계** | 2 | 399.6 | 104.2 | 89.2 |
| 전체 JS | 55 | 1148.9 | 329.3 | 281.2 |
| 전체 CSS | 1 | 143.9 | 21.5 | 17.2 |

## 페이지별 첫 로딩 JS (엔트리 + 페이지 청크 + 정적 의존 청크)

| 페이지 | 파일 수 | 원본 (KB) | gzip (KB) |
|---|---:|---:|---:|
| HomePage | 15 | 288.5 | 95.0 |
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
| assets/MeetChat-D9lHPJGG.js |  | 661.4 | 165.6 |
| assets/index-DUCwcqRg.js | ✅ | 255.7 | 82.7 |
| assets/index-DEjqMAdH.css | ✅ | 143.9 | 21.5 |
| assets/MyPage-DiGzoBI1.js |  | 26.6 | 7.0 |
| assets/HomePage-CKkTt4Uk.js |  | 17.7 | 5.7 |
| assets/MyMapPage-MrJKcYfb.js |  | 17.5 | 5.1 |
| assets/MapPage-AW5Zayqy.js |  | 16.9 | 5.2 |
| assets/BoardEditorPage-CaJ9eSvF.js |  | 13.8 | 4.9 |
| assets/RestaurantDetailPage-CPHJegw0.js |  | 13.4 | 4.1 |
| assets/MeetDetailPage-CcIBo6Hs.js |  | 10.3 | 3.6 |
| assets/BlogPage-nrQAYtMM.js |  | 9.2 | 3.2 |
| assets/UserProfilePage-BjECU3wB.js |  | 9.1 | 2.7 |
| assets/BoardDetailPage-DoS9zuNX.js |  | 9.0 | 2.9 |
| assets/RestaurantRegisterPage-B4M3aDR5.js |  | 9.0 | 3.2 |
| assets/MeetupsPage-eHQuXFmH.js |  | 8.9 | 3.0 |
