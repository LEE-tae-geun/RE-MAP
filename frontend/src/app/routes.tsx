import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';

/**
 * 페이지는 전부 지연 로딩(code splitting)한다.
 *
 * 예전에는 18개 페이지를 이 파일에서 한꺼번에 import 해서, 어떤 페이지를 열든 앱 전체(JS 1.1MB)를
 * 받아야 첫 화면이 그려졌다. route.lazy 를 쓰면 Vite 가 페이지마다 파일을 따로 만들고,
 * 그 주소에 처음 들어갈 때 해당 파일만 받는다.
 *
 * React.lazy + Suspense 대신 route.lazy 를 쓰는 이유:
 * 데이터 라우터(createBrowserRouter)는 다음 페이지 코드를 받는 동안 지금 화면을 그대로 두고,
 * 다 받은 뒤에 바꿔 준다. 그래서 페이지를 옮길 때마다 로딩 화면이 깜빡이지 않는다.
 *
 * Layout(헤더/푸터)은 모든 페이지에 필요하므로 지연 로딩하지 않는다.
 */
export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      {
        index: true,
        lazy: () => import('./pages/HomePage').then((m) => ({ Component: m.HomePage })),
      },
      {
        path: 'login',
        lazy: () => import('./pages/LoginPage').then((m) => ({ Component: m.LoginPage })),
      },
      {
        path: 'signup',
        lazy: () => import('./pages/SignupPage').then((m) => ({ Component: m.SignupPage })),
      },
      {
        path: 'map',
        lazy: () => import('./pages/MapPage').then((m) => ({ Component: m.MapPage })),
      },
      {
        // 맛집 등록 (카카오맵에서 확인된 음식점/카페만)
        path: 'restaurants/new',
        lazy: () => import('./pages/RestaurantRegisterPage').then((m) => ({ Component: m.RestaurantRegisterPage })),
      },
      {
        // 맛집 상세보기
        path: 'restaurants/:restaurantId',
        lazy: () => import('./pages/RestaurantDetailPage').then((m) => ({ Component: m.RestaurantDetailPage })),
      },
      {
        // 공개 지도 둘러보기
        path: 'maps',
        lazy: () => import('./pages/PublicMapsPage').then((m) => ({ Component: m.PublicMapsPage })),
      },
      {
        // 지도 보기 (공개 지도는 누구나, 비공개는 소유자만)
        path: 'maps/:mapId',
        lazy: () => import('./pages/MapViewPage').then((m) => ({ Component: m.MapViewPage })),
      },
      {
        path: 'blog',
        lazy: () => import('./pages/BlogPage').then((m) => ({ Component: m.BlogPage })),
      },
      {
        // 블로그 글쓰기 (글/사진/동영상/유튜브 블록 에디터)
        path: 'blog/write',
        lazy: () => import('./pages/BoardEditorPage').then((m) => ({ Component: m.BoardEditorPage })),
      },
      {
        // 블로그 글 수정
        path: 'blog/:boardId/edit',
        lazy: () => import('./pages/BoardEditorPage').then((m) => ({ Component: m.BoardEditorPage })),
      },
      {
        // 게시글 상세 + 댓글
        path: 'blog/:boardId',
        lazy: () => import('./pages/BoardDetailPage').then((m) => ({ Component: m.BoardDetailPage })),
      },
      {
        path: 'my-map',
        lazy: () => import('./pages/MyMapPage').then((m) => ({ Component: m.MyMapPage })),
      },
      {
        path: 'meetups',
        lazy: () => import('./pages/MeetupsPage').then((m) => ({ Component: m.MeetupsPage })),
      },
      {
        // 밥친구 모임 상세 (참여/취소, 주최자 수정/삭제/마감)
        path: 'meetups/:meetId',
        lazy: () => import('./pages/MeetDetailPage').then((m) => ({ Component: m.MeetDetailPage })),
      },
      {
        // 다른 회원 프로필 + 팔로우
        path: 'users/:userId',
        lazy: () => import('./pages/UserProfilePage').then((m) => ({ Component: m.UserProfilePage })),
      },
      {
        path: 'mypage',
        lazy: () => import('./pages/MyPage').then((m) => ({ Component: m.MyPage })),
      },
      {
        path: 'notifications',
        lazy: () => import('./pages/NotificationsPage').then((m) => ({ Component: m.NotificationsPage })),
      },
    ],
  },
]);
