import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { MapPage } from './pages/MapPage';
import { BlogPage } from './pages/BlogPage';
import { BoardDetailPage } from './pages/BoardDetailPage';
import { BoardEditorPage } from './pages/BoardEditorPage';
import { UserProfilePage } from './pages/UserProfilePage';
import { MyMapPage } from './pages/MyMapPage';
import { MeetupsPage } from './pages/MeetupsPage';
import { MeetDetailPage } from './pages/MeetDetailPage';
import { MyPage } from './pages/MyPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage';
import { RestaurantRegisterPage } from './pages/RestaurantRegisterPage';
import { PublicMapsPage } from './pages/PublicMapsPage';
import { MapViewPage } from './pages/MapViewPage';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: Layout,
    children: [
      {
        index: true,
        Component: HomePage
      },
      {
        path: 'login',
        Component: LoginPage
      },
      {
        path: 'signup',
        Component: SignupPage
      },
      {
        path: 'map',
        Component: MapPage
      },
      {
        // 맛집 등록 (카카오맵에서 확인된 음식점/카페만)
        path: 'restaurants/new',
        Component: RestaurantRegisterPage
      },
      {
        // 맛집 상세보기
        path: 'restaurants/:restaurantId',
        Component: RestaurantDetailPage
      },
      {
        // 공개 지도 둘러보기
        path: 'maps',
        Component: PublicMapsPage
      },
      {
        // 지도 보기 (공개 지도는 누구나, 비공개는 소유자만)
        path: 'maps/:mapId',
        Component: MapViewPage
      },
      {
        path: 'blog',
        Component: BlogPage
      },
      {
        // 블로그 글쓰기 (글/사진/동영상/유튜브 블록 에디터)
        path: 'blog/write',
        Component: BoardEditorPage
      },
      {
        // 블로그 글 수정
        path: 'blog/:boardId/edit',
        Component: BoardEditorPage
      },
      {
        // 게시글 상세 + 댓글
        path: 'blog/:boardId',
        Component: BoardDetailPage
      },
      {
        path: 'my-map',
        Component: MyMapPage
      },
      {
        path: 'meetups',
        Component: MeetupsPage
      },
      {
        // 밥친구 모임 상세 (참여/취소, 주최자 수정/삭제/마감)
        path: 'meetups/:meetId',
        Component: MeetDetailPage
      },
      {
        // 다른 회원 프로필 + 팔로우
        path: 'users/:userId',
        Component: UserProfilePage
      },
      {
        path: 'mypage',
        Component: MyPage
      },
      {
        path: 'notifications',
        Component: NotificationsPage
      }
    ]
  }
]);
