import React, { useState, useRef, useEffect } from 'react';
import { Search, Bell, Menu, LogOut, User, Moon, Sun, MapPin, MessageSquare, Star, UserPlus, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useNotifications, Notification } from '../contexts/NotificationsContext';

export const ICON_MAP: Record<Notification['type'], React.ReactElement> = {
  review: <MessageSquare className="w-4 h-4" />,
  meetup: <MapPin className="w-4 h-4" />,
  like: <Star className="w-4 h-4" />,
  follow: <UserPlus className="w-4 h-4" />,
};

export const COLOR_MAP: Record<Notification['type'], string> = {
  review: 'bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400',
  meetup: 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400',
  like: 'bg-yellow-100 dark:bg-yellow-900/40 text-yellow-600 dark:text-yellow-400',
  follow: 'bg-rose-100 dark:bg-rose-900/40 text-rose-500 dark:text-rose-400',
};

export function Header() {
  const { isAuthenticated, logout, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notifications, unreadCount, markAllRead, dismiss, markRead } = useNotifications();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const unread = notifications.filter((n) => !n.read);

  const [headerQuery, setHeaderQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = headerQuery.trim();
    if (!q) return;
    navigate(`/map?q=${encodeURIComponent(q)}`);
    setHeaderQuery('');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  useEffect(() => {
    if (!notifOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [notifOpen]);

  return (
    <header className="bg-white/80 dark:bg-gray-900/80 border-b border-gray-100 dark:border-gray-800 sticky top-0 z-50 backdrop-blur-lg transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl flex items-center justify-center">
                <span className="text-white text-xl font-bold">R</span>
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-amber-600 bg-clip-text text-transparent">
                RE:MAP
              </h1>
            </Link>

            <nav className="hidden md:flex items-center gap-6">
              <Link to="/" className="text-sm font-medium text-gray-900 dark:text-gray-100 hover:text-orange-600 dark:hover:text-orange-400 transition-colors">홈</Link>
              <Link to="/map" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors">맛집지도</Link>
              <Link to="/my-map" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors">내 맛집</Link>
              <Link to="/maps" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors">공개 지도</Link>
              <Link to="/meetups" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors">밥친구</Link>
              <Link to="/blog" className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors">블로그</Link>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {/* 검색어를 맛집지도(/map?q=)로 넘긴다. 맛집지도가 상호명 -> 주소(지역) 순으로 찾는다. */}
            <form
              role="search"
              onSubmit={handleSearch}
              className="hidden lg:flex items-center gap-2 bg-gray-50 dark:bg-gray-800 rounded-full px-4 py-2 w-64 transition-colors duration-200"
            >
              <button type="submit" aria-label="검색" className="flex-shrink-0">
                <Search className="w-4 h-4 text-gray-400 hover:text-orange-500 transition-colors" />
              </button>
              <input
                type="text"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                maxLength={100}
                placeholder="맛집, 지역 검색..."
                aria-label="맛집, 지역 검색"
                className="bg-transparent border-none outline-none text-sm flex-1 min-w-0 text-gray-900 dark:text-white placeholder:text-gray-400"
              />
            </form>

            <button
              onClick={toggleTheme}
              className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-gray-400 hover:text-orange-400" />
              ) : (
                <Moon className="w-5 h-5 text-gray-600 hover:text-orange-600" />
              )}
            </button>

            {/* Notification button + panel */}
            <div className="relative" ref={panelRef}>
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                aria-label="알림"
              >
                <Bell className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-orange-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center leading-none">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl shadow-2xl border border-white/20 dark:border-gray-700/60 bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl overflow-hidden">
                  {/* Panel header */}
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-orange-500" />
                      <span className="font-semibold text-sm text-gray-900 dark:text-white">새 알림</span>
                      {unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 bg-orange-100 dark:bg-orange-900/40 text-orange-600 dark:text-orange-400 text-[11px] font-bold rounded-full">
                          {unreadCount}개
                        </span>
                      )}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-xs text-orange-500 hover:text-orange-600 dark:hover:text-orange-400 font-medium transition-colors"
                      >
                        모두 읽음
                      </button>
                    )}
                  </div>

                  {/* Unread list only */}
                  <div className="max-h-[380px] overflow-y-auto divide-y divide-gray-50 dark:divide-gray-800/60">
                    {unread.length === 0 ? (
                      <div className="py-12 text-center text-sm text-gray-400 dark:text-gray-500">
                        새로운 알림이 없어요 🍽️
                      </div>
                    ) : (
                      unread.map((n) => (
                        <div
                          key={n.id}
                          // 알림을 누르면 읽음으로 바꾸고 관련 화면(글, 모임, 프로필)으로 이동한다.
                          onClick={() => {
                            markRead(n.id);
                            setNotifOpen(false);
                            if (n.link) navigate(n.link);
                          }}
                          className="relative flex items-start gap-3 px-4 py-3 transition-colors hover:bg-orange-50/60 dark:hover:bg-orange-900/10 bg-orange-50/40 dark:bg-orange-900/5 cursor-pointer"
                        >
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-orange-500 rounded-full" />
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${COLOR_MAP[n.type]}`}>
                            {ICON_MAP[n.type]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-800 dark:text-gray-200 leading-snug">{n.message}</p>
                            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5 truncate">{n.sub}</p>
                            <p className="text-[11px] text-orange-400 dark:text-orange-500 mt-1">{n.time}</p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              dismiss(n.id);
                            }}
                            className="flex-shrink-0 mt-0.5 text-gray-300 hover:text-gray-500 dark:text-gray-600 dark:hover:text-gray-400 transition-colors"
                            aria-label="알림 삭제"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Footer — always visible */}
                  <div className="px-4 py-2.5 border-t border-gray-100 dark:border-gray-800 text-center">
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-gray-400 hover:text-orange-500 dark:hover:text-orange-400 transition-colors"
                    >
                      알림 전체 보기
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <button className="md:hidden w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <Menu className="w-5 h-5 text-gray-600 dark:text-gray-400" />
            </button>

            {isAuthenticated ? (
              <div className="hidden md:flex items-center gap-3 border-l border-gray-200 dark:border-gray-700 pl-4 ml-2">
                <Link to="/mypage" className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-orange-600 dark:hover:text-orange-400 transition-colors">
                  <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-600 rounded-full flex items-center justify-center text-white overflow-hidden">
                    {user?.profileImage ? (
                      <img src={user.profileImage} alt="내 프로필" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                  </div>
                </Link>
                <button onClick={handleLogout} className="flex items-center gap-1 text-sm font-medium text-gray-500 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-3 border-l border-gray-200 dark:border-gray-700 pl-4 ml-2">
                <Link to="/login" className="text-sm font-medium text-gray-700 dark:text-gray-300 hover:text-orange-600 dark:hover:text-orange-400 transition-colors">
                  로그인
                </Link>
                <Link to="/signup" className="text-sm font-medium px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-full hover:from-orange-600 hover:to-amber-600 transition-all shadow-sm">
                  회원가입
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
