import { Outlet, useLocation, useNavigation } from 'react-router';
import { Header } from './Header';
import { AuthProvider } from '../contexts/AuthContext';
import { ThemeProvider } from '../contexts/ThemeContext';
import { NotificationsProvider } from '../contexts/NotificationsContext';

export function Layout() {
  const location = useLocation();
  const isMapPage = location.pathname === '/map';
  // 페이지 코드는 지연 로딩(routes.tsx)이라, 처음 가는 페이지는 파일을 받는 동안 잠깐 멈춘 것처럼 보인다.
  // 그동안 화면 맨 위에 얇은 진행 바를 띄워 클릭이 먹혔다는 걸 알려 준다.
  const isNavigating = useNavigation().state === 'loading';

  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationsProvider>
        {isNavigating && (
          <div
            role="progressbar"
            aria-label="페이지 불러오는 중"
            className="fixed top-0 left-0 right-0 z-[100] h-0.5 overflow-hidden bg-orange-100 dark:bg-orange-950"
          >
            <div className="h-full w-1/3 bg-gradient-to-r from-orange-500 to-amber-500 animate-[remap-progress_1s_ease-in-out_infinite]" />
          </div>
        )}
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-200 flex flex-col">
          {!isMapPage && <Header />}
          <main className="flex-1 flex flex-col">
            <Outlet />
          </main>
          {!isMapPage && (
            <footer className="bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-800 mt-auto transition-colors duration-200">
              <div className="max-w-7xl mx-auto px-6 py-12">
                <div className="grid md:grid-cols-4 gap-8 mb-8">
                  <div className="col-span-2">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl flex items-center justify-center">
                        <span className="text-white text-xl font-bold">R</span>
                      </div>
                      <h3 className="text-xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                        RE:MAP
                      </h3>
                    </div>
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      나만의 맛집 지도를 그리고<br />
                      새로운 밥 친구를 만나보세요
                    </p>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-3">서비스</h4>
                    <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                      <li><a href="#" className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors">맛집 찾기</a></li>
                      <li><a href="#" className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors">모임 찾기</a></li>
                      <li><a href="#" className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors">지도 보기</a></li>
                      <li><a href="#" className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors">내 활동</a></li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-900 dark:text-white mb-3">고객지원</h4>
                    <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                      <li><a href="#" className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors">공지사항</a></li>
                      <li><a href="#" className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors">자주 묻는 질문</a></li>
                      <li><a href="#" className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors">이용약관</a></li>
                      <li><a href="#" className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors">개인정보처리방침</a></li>
                    </ul>
                  </div>
                </div>

                <div className="pt-8 border-t border-gray-100 dark:border-gray-800 text-center text-sm text-gray-500 dark:text-gray-400">
                  © 2026 RE:MAP. All rights reserved.
                </div>
              </div>
            </footer>
          )}
        </div>
        </NotificationsProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}