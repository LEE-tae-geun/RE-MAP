import { SectionHeader } from '../components/SectionHeader';
import { MeetupCard } from '../components/MeetupCard';
import { MeetFormModal } from '../components/MeetFormModal';
import { Search, Plus, Calendar, Users, UserCheck } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { PROVINCES, findProvince, splitLocation } from '../data/regions';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../api/client';
import {
  getMeets,
  getMyMeets,
  createMeet,
  formatMeetDate,
  formatMeetTime,
  meetStatusLabel,
  Meet,
  MeetInput,
} from '../api/meet';

const PAGE_SIZE = 8;

type Filter = '전체' | '모집중' | '모집마감' | '내 모임';

export function MeetupsPage() {
  const navigate = useNavigate();
  const { isAuthenticated, initializing } = useAuth();

  const [selectedFilter, setSelectedFilter] = useState<Filter>('전체');
  const [searchQuery, setSearchQuery] = useState('');
  // 입력할 때마다 요청하지 않도록 잠깐 멈췄을 때만 검색어로 반영한다.
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(0);

  const filters: Filter[] = ['전체', '모집중', '모집마감', '내 모임'];
  // 지역 필터: 시/도 -> 시/군/구 (맛집 지도와 같은 방식). '' 이면 전체
  // 예전 지역 칩: ['전체 지역', '강남', '홍대', '성수', '이태원', '여의도', '건대', '신촌', '종로']
  const [province, setProvince] = useState('');
  const [city, setCity] = useState('');
  const currentProvince = findProvince(province);

  const [meetups, setMeetups] = useState<Meet[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  // 새로 만들거나 참여한 뒤 목록과 통계를 다시 불러오기 위한 값
  const [reloadKey, setReloadKey] = useState(0);

  // 상단 통계
  const [recruitingCount, setRecruitingCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [myCount, setMyCount] = useState(0);

  const [showCreate, setShowCreate] = useState(false);

  // ------------------------------------------------------------------
  // 아래는 API 연동 전 목업 데이터입니다. 실제 모임 목록(GET /api/meets)으로
  // 바꾸면서 주석 처리했습니다.
  // ------------------------------------------------------------------
  // const meetups = [
  //   {
  //     title: "홍대 라멘 맛집 투어",
  //     date: "2026.04.15",
  //     time: "18:30",
  //     location: "홍대입구역 3번출구",
  //     currentCount: 2,
  //     maxCount: 4,
  //     description: "홍대 숨은 라멘 맛집 3곳을 함께 돌아볼 사람들을 모집합니다. 라멘 좋아하시는 분들 환영!",
  //     tags: ['라멘', '홍대', '저녁'],
  //     hostName: "라멘러버"
  //   },
  //   {
  //     title: "강남 디저트 카페 탐방",
  //     date: "2026.04.16",
  //     time: "15:00",
  //     location: "강남역 11번출구",
  //     currentCount: 3,
  //     maxCount: 5,
  //     description: "인스타그램에서 핫한 디저트 카페들을 함께 방문해요. 사진 찍는 것 좋아하시는 분들 모여라!",
  //     tags: ['디저트', '카페', '강남'],
  //     hostName: "스윗투스"
  //   },
  //   {
  //     title: "성수동 브런치 모임",
  //     date: "2026.04.14",
  //     time: "11:00",
  //     location: "성수역 2번출구",
  //     currentCount: 4,
  //     maxCount: 6,
  //     description: "주말 아침 성수동 핫플레이스에서 브런치 어떠세요? 새로운 사람들과 맛있는 아침을!",
  //     tags: ['브런치', '성수', '주말'],
  //     hostName: "브런치킹"
  //   },
  //   {
  //     title: "이태원 세계음식 탐방",
  //     date: "2026.04.17",
  //     time: "19:00",
  //     location: "이태원역 1번출구",
  //     currentCount: 3,
  //     maxCount: 5,
  //     description: "이태원에서 세계 각국의 음식을 맛보는 투어입니다. 새로운 맛에 도전하고 싶은 분 환영!",
  //     tags: ['세계음식', '이태원', '저녁'],
  //     hostName: "월드푸디"
  //   },
  //   {
  //     title: "강남 스시 오마카세",
  //     date: "2026.04.18",
  //     time: "18:00",
  //     location: "강남역 5번출구",
  //     currentCount: 1,
  //     maxCount: 4,
  //     description: "가성비 좋은 스시 오마카세를 함께 먹을 분들 모집합니다. 회 좋아하시는 분들만!",
  //     tags: ['스시', '오마카세', '강남'],
  //     hostName: "초밥장인"
  //   },
  //   {
  //     title: "여의도 와인바 모임",
  //     date: "2026.04.19",
  //     time: "20:00",
  //     location: "여의도역 3번출구",
  //     currentCount: 2,
  //     maxCount: 6,
  //     description: "직장인들 모여서 와인 한잔 어때요? 편안한 분위기에서 네트워킹도 하고!",
  //     tags: ['와인', '여의도', '네트워킹'],
  //     hostName: "와인러버"
  //   },
  //   {
  //     title: "건대 치맥 파티",
  //     date: "2026.04.20",
  //     time: "19:30",
  //     location: "건대입구역 2번출구",
  //     currentCount: 5,
  //     maxCount: 8,
  //     description: "치킨과 맥주를 사랑하는 사람들의 모임! 대학가 분위기에서 즐거운 시간 보내요.",
  //     tags: ['치킨', '맥주', '건대'],
  //     hostName: "치맥마스터"
  //   },
  //   {
  //     title: "신촌 고깃집 투어",
  //     date: "2026.04.21",
  //     time: "18:30",
  //     location: "신촌역 4번출구",
  //     currentCount: 3,
  //     maxCount: 6,
  //     description: "신촌 숨은 고깃집 명소들을 함께 방문합니다. 고기 좋아하시는 분들 필수!",
  //     tags: ['고기', '신촌', '저녁'],
  //     hostName: "육식주의자"
  //   }
  // ];

  // const filteredMeetups = meetups.filter(meetup => {
  //   if (searchQuery && !meetup.title.toLowerCase().includes(searchQuery.toLowerCase())) {
  //     return false;
  //   }
  //   if (selectedFilter === '마감임박') {
  //     return meetup.maxCount - meetup.currentCount <= 2;
  //   }
  //   return true;
  // });

  useEffect(() => {
    const timer = setTimeout(() => {
      setKeyword(searchQuery.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // 목록
  useEffect(() => {
    if (initializing) return;

    if (selectedFilter === '내 모임' && !isAuthenticated) {
      setMeetups([]);
      setTotalPages(0);
      setLoading(false);
      setLoadError('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError('');

    const request =
      selectedFilter === '내 모임'
        ? getMyMeets({ page, size: PAGE_SIZE })
        : getMeets({
            status:
              selectedFilter === '모집중'
                ? 'RECRUITING'
                : selectedFilter === '모집마감'
                  ? 'CLOSED'
                  : 'ALL',
            keyword,
            province: province || undefined,
            city: city || undefined,
            page,
            size: PAGE_SIZE,
          });

    request
      .then((result) => {
        if (cancelled) return;
        // 내 모임 목록은 서버 검색을 지원하지 않아 검색어와 지역을 화면에서 거른다.
        const content =
          selectedFilter === '내 모임'
            ? result.content.filter((m) => {
                if (keyword && !m.title.includes(keyword) && !m.location.includes(keyword)) return false;
                const place = splitLocation(m.location);
                if (province && place.provinceKey !== province) return false;
                if (city && place.city !== city) return false;
                return true;
              })
            : result.content;
        setMeetups(content);
        setTotalPages(result.total_pages);
      })
      .catch((error) => {
        if (cancelled) return;
        setMeetups([]);
        setLoadError(
          error instanceof ApiError ? error.message : '모임 목록을 불러오지 못했습니다.',
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedFilter, keyword, province, city, page, isAuthenticated, initializing, reloadKey]);

  // 상단 통계. 개수만 필요하므로 size=1 로 total_elements 만 쓴다.
  useEffect(() => {
    if (initializing) return;

    getMeets({ status: 'RECRUITING', size: 1 })
      .then((r) => setRecruitingCount(r.total_elements))
      .catch(() => setRecruitingCount(0));

    getMeets({ size: 1 })
      .then((r) => setTotalCount(r.total_elements))
      .catch(() => setTotalCount(0));

    if (isAuthenticated) {
      getMyMeets({ size: 1 })
        .then((r) => setMyCount(r.total_elements))
        .catch(() => setMyCount(0));
    } else {
      setMyCount(0);
    }
  }, [isAuthenticated, initializing, reloadKey]);

  const handleOpenCreate = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setShowCreate(true);
  };

  const handleCreate = async (input: MeetInput) => {
    const created = await createMeet(input);
    setShowCreate(false);
    setReloadKey((k) => k + 1);
    navigate(`/meetups/${created.id}`);
  };

  const resetFilters = () => {
    setSelectedFilter('전체');
    setSearchQuery('');
    setKeyword('');
    setProvince('');
    setCity('');
    setPage(0);
  };

  const cardClass =
    'bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 transition-colors';

  return (
    <main className="max-w-7xl mx-auto px-6 py-12">
      <div className="mb-8">
        <SectionHeader
          title="밥친구 게시판"
          subtitle="같이 밥 먹을 친구를 찾아보세요"
        />
      </div>

      <div className="bg-gradient-to-br from-orange-500 to-amber-600 rounded-3xl p-8 mb-8 text-white">
        <div className="max-w-3xl">
          <h2 className="text-3xl font-bold mb-4">새로운 밥친구를 만나보세요!</h2>
          <p className="text-orange-50 mb-6">
            혼자 먹기 아쉬운 맛집, 함께라면 더 즐겁습니다.
            관심사가 같은 사람들과 맛있는 시간을 보내보세요.
          </p>
          <button
            onClick={handleOpenCreate}
            className="bg-white text-orange-600 rounded-xl py-3 px-6 font-semibold hover:shadow-xl transition-all duration-200 flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            모임 만들기
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className={cardClass}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-orange-50 dark:bg-orange-900/30 rounded-xl flex items-center justify-center">
              <Calendar className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{recruitingCount}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">진행중인 모임</p>
            </div>
          </div>
        </div>

        {/* 목업이던 값: 활동중인 회원 1,247 / 활동 지역 8 (집계 API 가 없어 실제 값으로 바꿈) */}
        <div className={cardClass}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-amber-50 dark:bg-amber-900/30 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalCount}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">전체 모임</p>
            </div>
          </div>
        </div>

        <div className={cardClass}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-rose-50 dark:bg-rose-900/30 rounded-xl flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-rose-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {isAuthenticated ? myCount : '-'}
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">내가 참여한 모임</p>
            </div>
          </div>
        </div>
      </div>

      <div className={`${cardClass} mb-6`}>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="제목이나 장소로 검색..."
                className="w-full bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white rounded-xl pl-12 pr-4 py-3 border border-gray-200 dark:border-gray-700 focus:border-orange-300 focus:ring-2 focus:ring-orange-100 dark:focus:ring-orange-900/40 outline-none transition-all"
              />
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
            {filters.map((filter) => (
              <button
                key={filter}
                onClick={() => {
                  setSelectedFilter(filter);
                  setPage(0);
                }}
                className={`px-4 py-3 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                  selectedFilter === filter
                    ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-500/30'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* 지역 필터: 시/도 -> 시/군/구 */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-gray-600 dark:text-gray-400">지역</span>
          <select
            value={province}
            onChange={(e) => {
              setProvince(e.target.value);
              setCity('');
              setPage(0);
            }}
            aria-label="시/도"
            className={`rounded-lg px-3 py-1.5 text-sm outline-none ${
              province ? 'bg-orange-500 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
            }`}
          >
            <option value="">전국</option>
            {PROVINCES.map((p) => (
              <option key={p.key} value={p.key}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setPage(0);
            }}
            disabled={!currentProvince || currentProvince.cities.length === 0}
            aria-label="시/군/구"
            className={`rounded-lg px-3 py-1.5 text-sm outline-none disabled:opacity-50 ${
              city ? 'bg-orange-500 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
            }`}
          >
            <option value="">{currentProvince ? `${currentProvince.key} 전체` : '시/군/구'}</option>
            {currentProvince?.cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="text-gray-500 dark:text-gray-400 py-12 text-center">모임을 불러오는 중입니다...</p>
      ) : loadError ? (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 p-6 text-center text-rose-700 dark:text-rose-300">
          {loadError}
        </div>
      ) : selectedFilter === '내 모임' && !isAuthenticated ? (
        <div className={`${cardClass} p-12 text-center`}>
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400 mb-4">로그인하면 참여한 모임을 볼 수 있습니다.</p>
          <button
            onClick={() => navigate('/login')}
            className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2 px-6 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all duration-200"
          >
            로그인
          </button>
        </div>
      ) : meetups.length === 0 ? (
        <div className={`${cardClass} p-12 text-center`}>
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {keyword || province || selectedFilter !== '전체' ? '조건에 맞는 모임이 없습니다.' : '아직 모임이 없습니다. 첫 모임을 만들어보세요!'}
          </p>
          <button
            onClick={resetFilters}
            className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2 px-6 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all duration-200"
          >
            필터 초기화
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {meetups.map((meetup) => (
            <MeetupCard
              key={meetup.id}
              title={meetup.title}
              date={formatMeetDate(meetup.meeting_at)}
              time={formatMeetTime(meetup.meeting_at)}
              location={meetup.location}
              currentCount={meetup.current_participants}
              maxCount={meetup.max_participants}
              description={meetup.description}
              hostName={meetup.host_name}
              statusLabel={meetStatusLabel(meetup)}
              joined={meetup.joined}
              to={`/meetups/${meetup.id}`}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i).map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`w-10 h-10 rounded-xl font-semibold transition-all ${
                p === page
                  ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-500/30'
                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-700 hover:border-orange-300 hover:bg-orange-50'
              }`}
            >
              {p + 1}
            </button>
          ))}
        </div>
      )}

      {showCreate && (
        <MeetFormModal onClose={() => setShowCreate(false)} onSubmit={handleCreate} />
      )}
    </main>
  );
}
