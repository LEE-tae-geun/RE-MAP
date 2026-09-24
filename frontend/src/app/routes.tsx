import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { MapPage } from './pages/MapPage';
import { BlogPage } from './pages/BlogPage';
import { MyMapPage } from './pages/MyMapPage';
import { MeetupsPage } from './pages/MeetupsPage';
import { MyPage } from './pages/MyPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { RestaurantDetailPage } from './pages/RestaurantDetailPage';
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
        path: 'my-map',
        Component: MyMapPage
      },
      {
        path: 'meetups',
        Component: MeetupsPage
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
