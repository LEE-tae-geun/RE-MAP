import { SectionHeader } from '../components/SectionHeader';
import { MeetupCard } from '../components/MeetupCard';
import { Search, Plus, MapPin, Calendar, Users } from 'lucide-react';
import { useState } from 'react';

export function MeetupsPage() {
  const [selectedFilter, setSelectedFilter] = useState('전체');
  const [searchQuery, setSearchQuery] = useState('');

  const filters = ['전체', '모집중', '마감임박', '내 모임'];
  const areas = ['전체 지역', '강남', '홍대', '성수', '이태원', '여의도', '건대', '신촌'];

  const meetups = [
    {
      title: "홍대 라멘 맛집 투어",
      date: "2026.04.15",
      time: "18:30",
      location: "홍대입구역 3번출구",
      currentCount: 2,
      maxCount: 4,
      description: "홍대 숨은 라멘 맛집 3곳을 함께 돌아볼 사람들을 모집합니다. 라멘 좋아하시는 분들 환영!",
      tags: ['라멘', '홍대', '저녁'],
      hostName: "라멘러버"
    },
    {
      title: "강남 디저트 카페 탐방",
      date: "2026.04.16",
      time: "15:00",
      location: "강남역 11번출구",
      currentCount: 3,
      maxCount: 5,
      description: "인스타그램에서 핫한 디저트 카페들을 함께 방문해요. 사진 찍는 것 좋아하시는 분들 모여라!",
      tags: ['디저트', '카페', '강남'],
      hostName: "스윗투스"
    },
    {
      title: "성수동 브런치 모임",
      date: "2026.04.14",
      time: "11:00",
      location: "성수역 2번출구",
      currentCount: 4,
      maxCount: 6,
      description: "주말 아침 성수동 핫플레이스에서 브런치 어떠세요? 새로운 사람들과 맛있는 아침을!",
      tags: ['브런치', '성수', '주말'],
      hostName: "브런치킹"
    },
    {
      title: "이태원 세계음식 탐방",
      date: "2026.04.17",
      time: "19:00",
      location: "이태원역 1번출구",
      currentCount: 3,
      maxCount: 5,
      description: "이태원에서 세계 각국의 음식을 맛보는 투어입니다. 새로운 맛에 도전하고 싶은 분 환영!",
      tags: ['세계음식', '이태원', '저녁'],
      hostName: "월드푸디"
    },
    {
      title: "강남 스시 오마카세",
      date: "2026.04.18",
      time: "18:00",
      location: "강남역 5번출구",
      currentCount: 1,
      maxCount: 4,
      description: "가성비 좋은 스시 오마카세를 함께 먹을 분들 모집합니다. 회 좋아하시는 분들만!",
      tags: ['스시', '오마카세', '강남'],
      hostName: "초밥장인"
    },
    {
      title: "여의도 와인바 모임",
      date: "2026.04.19",
      time: "20:00",
      location: "여의도역 3번출구",
      currentCount: 2,
      maxCount: 6,
      description: "직장인들 모여서 와인 한잔 어때요? 편안한 분위기에서 네트워킹도 하고!",
      tags: ['와인', '여의도', '네트워킹'],
      hostName: "와인러버"
    },
    {
      title: "건대 치맥 파티",
      date: "2026.04.20",
      time: "19:30",
      location: "건대입구역 2번출구",
      currentCount: 5,
      maxCount: 8,
      description: "치킨과 맥주를 사랑하는 사람들의 모임! 대학가 분위기에서 즐거운 시간 보내요.",
      tags: ['치킨', '맥주', '건대'],
      hostName: "치맥마스터"
    },
    {
      title: "신촌 고깃집 투어",
      date: "2026.04.21",
      time: "18:30",
      location: "신촌역 4번출구",
      currentCount: 3,
      maxCount: 6,
      description: "신촌 숨은 고깃집 명소들을 함께 방문합니다. 고기 좋아하시는 분들 필수!",
      tags: ['고기', '신촌', '저녁'],
      hostName: "육식주의자"
    }
  ];

  const filteredMeetups = meetups.filter(meetup => {
    if (searchQuery && !meetup.title.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (selectedFilter === '마감임박') {
      return meetup.maxCount - meetup.currentCount <= 2;
    }
    return true;
  });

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
          <button className="bg-white text-orange-600 rounded-xl py-3 px-6 font-semibold hover:shadow-xl transition-all duration-200 flex items-center gap-2">
            <Plus className="w-5 h-5" />
            모임 만들기
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center">
              <Calendar className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{meetups.length}</p>
              <p className="text-sm text-gray-600">진행중인 모임</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">1,247</p>
              <p className="text-sm text-gray-600">활동중인 회원</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 bg-rose-50 rounded-xl flex items-center justify-center">
              <MapPin className="w-6 h-6 text-rose-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">8</p>
              <p className="text-sm text-gray-600">활동 지역</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="모임 검색..."
                className="w-full bg-gray-50 rounded-xl pl-12 pr-4 py-3 border border-gray-200 focus:border-orange-300 focus:ring-2 focus:ring-orange-100 outline-none transition-all"
              />
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0">
            {filters.map((filter) => (
              <button
                key={filter}
                onClick={() => setSelectedFilter(filter)}
                className={`px-4 py-3 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                  selectedFilter === filter
                    ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-500/30'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
          {areas.map((area) => (
            <button
              key={area}
              className="px-3 py-1.5 rounded-lg text-sm font-medium bg-gray-50 text-gray-600 hover:bg-orange-50 hover:text-orange-700 transition-colors whitespace-nowrap"
            >
              {area}
            </button>
          ))}
        </div>
      </div>

      {filteredMeetups.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center shadow-sm border border-gray-100">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-4">검색 결과가 없습니다.</p>
          <button className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2 px-6 font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all duration-200">
            필터 초기화
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {filteredMeetups.map((meetup, idx) => (
            <MeetupCard key={idx} {...meetup} />
          ))}
        </div>
      )}

      <div className="mt-8 flex justify-center gap-2">
        {[1, 2, 3, 4].map((page) => (
          <button
            key={page}
            className={`w-10 h-10 rounded-xl font-semibold transition-all ${
              page === 1
                ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-lg shadow-orange-500/30'
                : 'bg-white text-gray-700 border border-gray-200 hover:border-orange-300 hover:bg-orange-50'
            }`}
          >
            {page}
          </button>
        ))}
      </div>
    </main>
  );
}
