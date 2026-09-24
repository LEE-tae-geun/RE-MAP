import { Calendar, Clock, MapPin, Users, ArrowRight } from 'lucide-react';

interface MeetupCardProps {
  title: string;
  date: string;
  time: string;
  location: string;
  currentCount: number;
  maxCount: number;
  description: string;
  tags: string[];
  hostName: string;
  hostAvatar?: string;
}

export function MeetupCard({
  title,
  date,
  time,
  location,
  currentCount,
  maxCount,
  description,
  tags,
  hostName,
  hostAvatar
}: MeetupCardProps) {
  const spotsLeft = maxCount - currentCount;
  const isAlmostFull = spotsLeft <= 2;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 dark:border-gray-700">
      <div className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {isAlmostFull && (
                <span className="bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 text-xs font-semibold px-2 py-1 rounded-full transition-colors">
                  마감임박
                </span>
              )}
              <span className="bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-semibold px-2 py-1 rounded-full transition-colors">
                모집중
              </span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 transition-colors">{title}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 transition-colors">{description}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 transition-colors">
            <div className="w-8 h-8 bg-orange-50 dark:bg-orange-900/30 rounded-lg flex items-center justify-center transition-colors">
              <Calendar className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            </div>
            <span>{date}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 transition-colors">
            <div className="w-8 h-8 bg-amber-50 dark:bg-amber-900/30 rounded-lg flex items-center justify-center transition-colors">
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            <span>{time}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 transition-colors">
            <div className="w-8 h-8 bg-rose-50 dark:bg-rose-900/30 rounded-lg flex items-center justify-center transition-colors">
              <MapPin className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            </div>
            <span>{location}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 transition-colors">
            <div className="w-8 h-8 bg-yellow-50 dark:bg-yellow-900/30 rounded-lg flex items-center justify-center transition-colors">
              <Users className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
            </div>
            <span>{currentCount}/{maxCount}명</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {tags.map((tag) => (
            <span 
              key={tag}
              className="bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 px-3 py-1 rounded-full text-xs font-medium transition-colors"
            >
              #{tag}
            </span>
          ))}
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700 transition-colors">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
              hostAvatar ? '' : 'bg-gradient-to-br from-orange-500 to-amber-600 text-white'
            }`}>
              {hostAvatar ? (
                <img src={hostAvatar} alt={hostName} className="w-full h-full rounded-full object-cover" />
              ) : (
                hostName[0]
              )}
            </div>
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400 transition-colors">호스트</p>
              <p className="text-sm font-semibold text-gray-900 dark:text-white transition-colors">{hostName}</p>
            </div>
          </div>

          <button className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2.5 px-5 text-sm font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all duration-200 flex items-center gap-2 group">
            참여하기
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  );
}