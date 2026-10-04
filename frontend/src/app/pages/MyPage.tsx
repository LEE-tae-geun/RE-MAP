import { SectionHeader } from '../components/SectionHeader';
import { User, MapPin, MessageCircle, Heart, Bookmark, Settings, Bell, Star, Calendar, Award, TrendingUp, FileText } from 'lucide-react';
import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ProfileEditModal } from '../components/ProfileEditModal';
import { NotificationSettingsModal } from '../components/NotificationSettingsModal';
import { getMyBoards, formatBoardDate, BoardSummary } from '../api/board';
import { useAuth } from '../contexts/AuthContext';
import { getMyInfo, MyInfo } from '../api/auth';
import { getMyReviews, Review } from '../api/review';
import { getMyMeets, formatMeetDate, Meet } from '../api/meet';
import { getMyPage, describeActivity, MyPageSummary, ActivityType } from '../api/mypage';
import { getMySavedRestaurants, RestaurantSummary } from '../api/restaurant';

export function MyPage() {
  const [activeTab, setActiveTab] = useState('activity');
  const { isAuthenticated, initializing, refreshUser } = useAuth();

  // 프로필 수정 / 알림 설정 창. 알림 페이지의 '알림 설정'은 /mypage?settings=notifications 로 들어온다.
  const [searchParams] = useSearchParams();
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [showNotificationSettings, setShowNotificationSettings] = useState(
    searchParams.get('settings') === 'notifications',
  );
  const [notice, setNotice] = useState('');

  // 로그인한 본인 정보를 GET /api/users/me 로 가져온다.
  const [myInfo, setMyInfo] = useState<MyInfo | null>(null);
  const [infoLoading, setInfoLoading] = useState(true);
  const [infoError, setInfoError] = useState('');

  // 내가 쓴 리뷰
  const [myReviews, setMyReviews] = useState<Review[]>([]);
  const [reviewCount, setReviewCount] = useState(0);
  const [reviewsLoading, setReviewsLoading] = useState(true);

  useEffect(() => {
    // 토큰 복구가 끝나기 전에는 호출하지 않는다.
    if (initializing) return;

    if (!isAuthenticated) {
      setInfoLoading(false);
      return;
    }

    let cancelled = false;
    setInfoLoading(true);

    getMyInfo()
      .then((info) => {
        if (!cancelled) setMyInfo(info);
      })
      .catch(() => {
        if (!cancelled) setInfoError('내 정보를 불러오지 못했습니다.');
      })
      .finally(() => {
        if (!cancelled) setInfoLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, initializing]);

  useEffect(() => {
    if (initializing) return;

    if (!isAuthenticated) {
      setReviewsLoading(false);
      return;
    }

    let cancelled = false;
    setReviewsLoading(true);

    getMyReviews({ size: 50 })
      .then((result) => {
        if (cancelled) return;
        setMyReviews(result.content);
        setReviewCount(result.total_elements);
      })
      .catch(() => {
        if (!cancelled) setMyReviews([]);
      })
      .finally(() => {
        if (!cancelled) setReviewsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, initializing]);

  // 내가 주최했거나 참여한 모임
  const [myMeets, setMyMeets] = useState<Meet[]>([]);
  const [meetCount, setMeetCount] = useState(0);

  useEffect(() => {
    if (initializing || !isAuthenticated) return;

    let cancelled = false;

    getMyMeets({ size: 50 })
      .then((result) => {
        if (cancelled) return;
        setMyMeets(result.content);
        setMeetCount(result.total_elements);
      })
      .catch(() => {
        if (!cancelled) setMyMeets([]);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, initializing]);

  // 마이페이지 요약 (숫자, 최근 활동). GET /api/mypage
  const [summary, setSummary] = useState<MyPageSummary | null>(null);
  // 저장한 맛집 목록
  const [savedRestaurants, setSavedRestaurants] = useState<RestaurantSummary[]>([]);

  useEffect(() => {
    if (initializing || !isAuthenticated) return;

    let cancelled = false;

    getMyPage()
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch(() => {
        if (!cancelled) setSummary(null);
      });

    getMySavedRestaurants({ size: 50 })
      .then((result) => {
        if (!cancelled) setSavedRestaurants(result.content);
      })
      .catch(() => {
        if (!cancelled) setSavedRestaurants([]);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, initializing]);

  // 내가 쓴 블로그 글
  const [myBoards, setMyBoards] = useState<BoardSummary[]>([]);
  const [boardsLoading, setBoardsLoading] = useState(true);

  useEffect(() => {
    if (initializing || !isAuthenticated) return;

    let cancelled = false;
    setBoardsLoading(true);

    getMyBoards({ size: 50 })
      .then((result) => {
        if (!cancelled) setMyBoards(result.content);
      })
      .catch(() => {
        if (!cancelled) setMyBoards([]);
      })
      .finally(() => {
        if (!cancelled) setBoardsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, initializing]);

  const tabs = [
    { id: 'activity', label: '활동 내역', icon: TrendingUp },
    { id: 'boards', label: '작성한 글', icon: FileText },
    { id: 'reviews', label: '내 리뷰', icon: Star },
    { id: 'saved', label: '저장한 맛집', icon: Bookmark },
    { id: 'meetups', label: '참여 모임', icon: Calendar }
  ];

  // 모든 숫자는 GET /api/mypage 의 실제 값이다. 요약을 받기 전에는 각 목록 API 의 개수를 쓴다.
  // 목업이던 값: { reviews: 24, savedPlaces: 42, meetups: 8, followers: 156 }
  const userStats = {
    reviews: summary?.stats.review_count ?? reviewCount,
    savedPlaces: summary?.stats.saved_restaurant_count ?? 0,
    meetups: summary?.stats.meet_count ?? meetCount,
    followers: summary?.stats.follower_count ?? 0,
    followings: summary?.stats.following_count ?? 0
  };

  // 최근 활동 아이콘
  const activityIcon: Record<ActivityType, { icon: typeof Star; box: string; color: string }> = {
    REVIEW: { icon: Star, box: 'bg-orange-100', color: 'text-orange-600' },
    BOARD: { icon: MessageCircle, box: 'bg-amber-100', color: 'text-amber-600' },
    COMMENT: { icon: MessageCircle, box: 'bg-amber-100', color: 'text-amber-600' },
    MEET_HOST: { icon: Calendar, box: 'bg-rose-100', color: 'text-rose-600' },
    MEET_JOIN: { icon: Calendar, box: 'bg-rose-100', color: 'text-rose-600' },
    FOLLOW: { icon: Heart, box: 'bg-pink-100', color: 'text-pink-600' }
  };

  // ------------------------------------------------------------------
  // 아래는 목업 데이터입니다. 이 활동 내역을 조회하는 API 가 아직 없어서
  // 실제 데이터로 바꾸지 못하고 주석 처리했습니다.
  // ------------------------------------------------------------------
  // const recentReviews = [
  // {
  // restaurant: "강남 스시야",
  // rating: 4.9,
  // date: "2026.04.10",
  // content: "오마카세 코스가 정말 훌륭했습니다. 신선한 재료와 셰프님의 실력이 돋보이는 곳이에요.",
  // likes: 23
  // },
  // {
  // restaurant: "성수동 버거하우스",
  // rating: 4.6,
  // date: "2026.04.01",
  // content: "수제 패티가 정말 육즙이 가득하고 맛있어요. 다만 웨이팅이 조금 있으니 참고하세요!",
  // likes: 15
  // },
  // {
  // restaurant: "홍대 파스타 공방",
  // rating: 4.7,
  // date: "2026.03.28",
  // content: "생면으로 만든 파스타가 일품입니다. 까르보나라 강추!",
  // likes: 18
  // }
  // ];
  // (목업 대신 위의 myReviews 를 사용한다)

  // ------------------------------------------------------------------
  // 아래는 목업 데이터입니다. 이 활동 내역을 조회하는 API 가 아직 없어서
  // 실제 데이터로 바꾸지 못하고 주석 처리했습니다.
  // ------------------------------------------------------------------
  // const recentMeetups = [
  // {
  // title: "홍대 라멘 맛집 투어",
  // date: "2026.04.15",
  // status: "예정",
  // participants: 4
  // },
  // {
  // title: "성수동 브런치 모임",
  // date: "2026.04.01",
  // status: "완료",
  // participants: 6
  // },
  // {
  // title: "강남 스시 오마카세",
  // date: "2026.03.25",
  // status: "완료",
  // participants: 4
  // }
  // ];
  // 만날 시간이 지나지 않았으면 '예정', 지났으면 '완료' 로 표시한다.
  const recentMeetups = myMeets.map((meet) => ({
    id: meet.id,
    title: meet.title,
    date: formatMeetDate(meet.meeting_at),
    status: meet.is_past_deadline ? '완료' : '예정',
    participants: meet.current_participants,
  }));

  const achievements = [
    { name: "맛집 탐험가", description: "50곳 이상 방문", icon: "🗺️", unlocked: false },
    { name: "리뷰 마스터", description: "리뷰 20개 작성", icon: "✍️", unlocked: false },
    { name: "모임 리더", description: "모임 10회 주최", icon: "👥", unlocked: false },
    { name: "인기 회원", description: "팔로워 100명 달성", icon: "⭐", unlocked: false }
  ];

  // 로그인하지 않은 상태로 들어온 경우
  if (!initializing && !isAuthenticated) {
    return (
      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="bg-white rounded-2xl p-12 shadow-sm border border-gray-100 text-center">
          <User className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">로그인이 필요합니다</h2>
          <p className="text-gray-600 mb-6">마이페이지는 로그인 후 이용할 수 있습니다.</p>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 px-6 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all"
          >
            로그인하러 가기
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-8">
        <SectionHeader
          title="마이페이지"
          subtitle="나의 활동과 정보를 확인하세요"
        />
      </div>

      {notice && (
        <div className="mb-6 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 px-4 py-3 text-sm text-green-700 dark:text-green-300">
          {notice}
        </div>
      )}

      {!infoLoading && infoError && (
        <div className="mb-6 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {infoError}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-8">
        <aside className="lg:col-span-1">
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 mb-6">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-24 h-24 bg-gradient-to-br from-orange-500 to-amber-600 rounded-full flex items-center justify-center text-white text-4xl font-bold mb-4 overflow-hidden">
                {myInfo?.profile_image ? (
                  <img src={myInfo.profile_image} alt="프로필 사진" className="w-full h-full object-cover" />
                ) : myInfo ? (
                  myInfo.user_name.charAt(0)
                ) : (
                  '?'
                )}
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-1">
                {myInfo ? myInfo.user_name : '불러오는 중...'}
              </h2>
              {/* 닉네임(핸들) 컬럼이 없어 이메일을 보여준다. */}
              <p className="text-gray-600 mb-4">{myInfo ? myInfo.email : ''}</p>

              <button
                onClick={() => {
                  setNotice('');
                  setShowProfileEdit(true);
                }}
                disabled={!myInfo}
                className="w-full bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 px-4 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all duration-200 flex items-center justify-center gap-2 mb-3 disabled:opacity-60"
              >
                <Settings className="w-4 h-4" />
                프로필 수정
              </button>

              <button
                onClick={() => {
                  setNotice('');
                  setShowNotificationSettings(true);
                }}
                className="w-full bg-gray-100 text-gray-700 rounded-xl py-3 px-4 font-semibold hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
              >
                <Bell className="w-4 h-4" />
                알림 설정
              </button>
            </div>

            <div className="pt-6 border-t border-gray-100">
              {/* 자기소개(bio) 컬럼이 없어 가입일을 대신 보여준다. */}
              {/* 목업이던 문구: "맛집 탐방을 좋아하는 푸디입니다. 특히 일식과 이탈리안을 좋아해요! 🍣🍝" */}
              <p className="text-sm text-gray-600 mb-4">
                {myInfo
                  ? `${new Date(myInfo.created_at).toLocaleDateString('ko-KR')}에 가입했습니다.`
                  : ''}
              </p>

              {/* 누르면 내 프로필에서 팔로워/팔로잉 목록을 볼 수 있다. */}
              <Link to={myInfo ? `/users/${myInfo.id}` : '/mypage'} className="flex items-center gap-4 text-sm">
                <div>
                  <span className="font-semibold text-gray-900">{userStats.followers}</span>
                  <span className="text-gray-600 ml-1">팔로워</span>
                </div>
                <div>
                  <span className="font-semibold text-gray-900">{userStats.followings}</span>
                  <span className="text-gray-600 ml-1">팔로잉</span>
                </div>
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-semibold text-gray-900 mb-4">업적</h3>
            <div className="space-y-3">
              {achievements.map((achievement, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border transition-all ${
                    achievement.unlocked
                      ? 'bg-orange-50 border-orange-200'
                      : 'bg-gray-50 border-gray-200 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{achievement.icon}</span>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900 text-sm">{achievement.name}</p>
                      <p className="text-xs text-gray-600">{achievement.description}</p>
                    </div>
                    {achievement.unlocked && (
                      <Award className="w-5 h-5 text-orange-600" />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <div className="lg:col-span-2">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <Star className="w-5 h-5 text-amber-500" />
              </div>
              <p className="text-3xl font-bold text-gray-900 mb-1">{userStats.reviews}</p>
              <p className="text-sm text-gray-600">작성한 리뷰</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <Bookmark className="w-5 h-5 text-orange-500" />
              </div>
              <p className="text-3xl font-bold text-gray-900 mb-1">{userStats.savedPlaces}</p>
              <p className="text-sm text-gray-600">저장한 맛집</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <Calendar className="w-5 h-5 text-rose-500" />
              </div>
              <p className="text-3xl font-bold text-gray-900 mb-1">{userStats.meetups}</p>
              <p className="text-sm text-gray-600">참여 모임</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <Heart className="w-5 h-5 text-rose-500" />
              </div>
              <p className="text-3xl font-bold text-gray-900 mb-1">{userStats.followers}</p>
              <p className="text-sm text-gray-600">팔로워</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex border-b border-gray-100 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-6 py-4 font-semibold whitespace-nowrap transition-all ${
                      activeTab === tab.id
                        ? 'text-orange-600 border-b-2 border-orange-600'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-6">
              {activeTab === 'activity' && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900 mb-4">최근 활동</h3>
                  <div className="space-y-3">
                    {/* --------------------------------------------------------------
                        아래는 목업으로 하드코딩되어 있던 최근 활동 3건입니다.
                        활동 내역 조회 API 가 없어 주석 처리했습니다.
                        <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                        <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <Star className="w-5 h-5 text-orange-600" />
                        </div>
                        <div className="flex-1">
                        <p className="text-sm text-gray-900"><span className="font-semibold">강남 스시야</span>에 리뷰를 작성했습니다.</p>
                        <p className="text-xs text-gray-500 mt-1">2026.04.10</p>
                        </div>
                        </div>
                        
                        <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                        <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <Bookmark className="w-5 h-5 text-amber-600" />
                        </div>
                        <div className="flex-1">
                        <p className="text-sm text-gray-900"><span className="font-semibold">연남동 브런치 카페</span>를 저장했습니다.</p>
                        <p className="text-xs text-gray-500 mt-1">2026.04.12</p>
                        </div>
                        </div>
                        
                        <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl">
                        <div className="w-10 h-10 bg-rose-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <Calendar className="w-5 h-5 text-rose-600" />
                        </div>
                        <div className="flex-1">
                        <p className="text-sm text-gray-900"><span className="font-semibold">홍대 라멘 맛집 투어</span> 모임에 참여했습니다.</p>
                        <p className="text-xs text-gray-500 mt-1">2026.04.11</p>
                        </div>
                        </div>
                    -------------------------------------------------------------- */}
                    {(!summary || summary.recent_activities.length === 0) && (
                      <p className="text-sm text-gray-500">아직 활동 내역이 없습니다.</p>
                    )}
                    {summary?.recent_activities.map((activity, idx) => {
                      const { text, link } = describeActivity(activity);
                      const look = activityIcon[activity.type];
                      const Icon = look.icon;
                      return (
                        <Link
                          key={`${activity.type}-${activity.target_id}-${idx}`}
                          to={link}
                          className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl hover:bg-orange-50 transition-colors"
                        >
                          <div className={`w-10 h-10 ${look.box} rounded-full flex items-center justify-center flex-shrink-0`}>
                            <Icon className={`w-5 h-5 ${look.color}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-900">
                              <span className="font-semibold">{activity.title}</span>
                              {text}
                            </p>
                            {activity.summary && (
                              <p className="text-xs text-gray-600 mt-1 truncate">{activity.summary}</p>
                            )}
                            <p className="text-xs text-gray-500 mt-1">
                              {new Date(activity.created_at).toLocaleDateString('ko-KR')}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeTab === 'reviews' && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900 mb-4">내가 작성한 리뷰</h3>

                  {reviewsLoading && (
                    <p className="text-sm text-gray-500">리뷰를 불러오는 중입니다...</p>
                  )}

                  {!reviewsLoading && myReviews.length === 0 && (
                    <p className="text-sm text-gray-500">
                      아직 작성한 리뷰가 없습니다. 맛집 상세 화면에서 리뷰를 남겨보세요.
                    </p>
                  )}

                  {myReviews.map((review) => (
                    <div key={review.id} className="border border-gray-100 rounded-xl p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <Link
                            to={`/restaurants/${review.restaurant_id}`}
                            className="font-semibold text-gray-900 hover:text-orange-600 transition-colors"
                          >
                            {review.restaurant_name}
                          </Link>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                              <span className="text-sm font-semibold text-gray-900">{review.rating}</span>
                            </div>
                            <span className="text-xs text-gray-500">
                              {new Date(review.created_at).toLocaleDateString('ko-KR')}
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">{review.content}</p>
                      {/* 수정/삭제는 맛집 상세 화면의 리뷰 영역에서 할 수 있다. */}
                      <Link
                        to={`/restaurants/${review.restaurant_id}`}
                        className="inline-block mt-3 text-xs font-medium text-orange-600 hover:text-orange-700"
                      >
                        맛집 페이지에서 수정/삭제 →
                      </Link>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'saved' && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-900">저장한 맛집</h3>
                    <Link to="/my-map" className="text-sm text-orange-600 hover:text-orange-700 font-medium">
                      전체보기 →
                    </Link>
                  </div>
                  <p className="text-gray-600 mb-4">총 {userStats.savedPlaces}개의 맛집을 저장했습니다.</p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {savedRestaurants.map((restaurant) => (
                      <Link
                        key={restaurant.id}
                        to={`/restaurants/${restaurant.id}`}
                        className="border border-gray-100 rounded-xl p-4 hover:shadow-md transition-shadow"
                      >
                        <p className="font-semibold text-gray-900 truncate">{restaurant.name}</p>
                        <p className="text-xs text-gray-500 truncate">
                          {restaurant.category} · {restaurant.address}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'boards' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold text-gray-900">작성한 블로그 글</h3>
                    <Link to="/blog/write" className="text-sm text-orange-600 hover:text-orange-700 font-medium">
                      글쓰기 →
                    </Link>
                  </div>
                  {boardsLoading && <p className="text-sm text-gray-500">글을 불러오는 중입니다...</p>}
                  {!boardsLoading && myBoards.length === 0 && (
                    <p className="text-sm text-gray-500">
                      아직 작성한 글이 없습니다. <Link to="/blog/write" className="text-orange-600 font-semibold">첫 글 쓰기</Link>
                    </p>
                  )}
                  {myBoards.map((post) => (
                    <Link
                      key={post.id}
                      to={`/blog/${post.id}`}
                      className="flex gap-4 border border-gray-100 rounded-xl p-4 hover:shadow-md transition-shadow"
                    >
                      {post.thumbnail_url ? (
                        <img src={post.thumbnail_url} alt="" className="w-20 h-20 rounded-lg object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center flex-shrink-0">
                          <span className="text-white text-2xl font-bold">{post.title.charAt(0)}</span>
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="bg-orange-50 text-orange-700 px-2 py-0.5 rounded-full text-xs font-semibold">
                            {post.category_name}
                          </span>
                          <span className="text-xs text-gray-500">{formatBoardDate(post.created_at)}</span>
                        </div>
                        <h4 className="font-semibold text-gray-900 truncate">{post.title}</h4>
                        <p className="text-sm text-gray-600 truncate">{post.excerpt}</p>
                        <p className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                          <MessageCircle className="w-3.5 h-3.5" />
                          댓글 {post.comment_count}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {activeTab === 'meetups' && (
                <div className="space-y-4">
                  <h3 className="font-semibold text-gray-900 mb-4">참여한 모임</h3>
                  {recentMeetups.length === 0 && (
                    <p className="text-sm text-gray-500">
                      아직 참여한 모임이 없습니다. <Link to="/meetups" className="text-orange-600 font-semibold">밥친구 찾아보기</Link>
                    </p>
                  )}
                  {recentMeetups.map((meetup) => (
                    <Link to={`/meetups/${meetup.id}`} key={meetup.id} className="block">
                    <div className="border border-gray-100 rounded-xl p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 mb-2">{meetup.title}</h4>
                          <div className="flex items-center gap-4 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-4 h-4" />
                              <span>{meetup.date}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <User className="w-4 h-4" />
                              <span>{meetup.participants}명</span>
                            </div>
                          </div>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          meetup.status === '예정'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {meetup.status}
                        </span>
                      </div>
                    </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showProfileEdit && myInfo && (
        <ProfileEditModal
          info={myInfo}
          onClose={() => setShowProfileEdit(false)}
          onSaved={(updated, message) => {
            setMyInfo(updated);
            setShowProfileEdit(false);
            setNotice(message);
            // 헤더의 프로필 사진/이름도 바로 바뀌도록
            refreshUser().catch(() => undefined);
          }}
        />
      )}

      {showNotificationSettings && (
        <NotificationSettingsModal
          onClose={() => setShowNotificationSettings(false)}
          onSaved={(message) => {
            setShowNotificationSettings(false);
            setNotice(message);
          }}
        />
      )}
    </main>
  );
}
