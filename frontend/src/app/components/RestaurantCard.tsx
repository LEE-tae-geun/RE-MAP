import { Star, MapPin, Heart, Share2, Bookmark } from 'lucide-react';
import { useState } from 'react';

/**
 * 맛집 카드.
 *
 * 상호명과 주소를 뺀 나머지는 선택 항목이다.
 * 평점, 설명, 이미지, 가격대는 맛집 등록 시 비워 둘 수 있어서
 * 값이 없으면 해당 영역을 그리지 않는다.
 */
interface RestaurantCardProps {
  name: string;
  address: string;
  description?: string;
  rating?: number;
  reviewCount?: number;
  tags?: string[];
  image?: string;
  price?: string;
  /** 저장 여부. onToggleSave 와 함께 넘기면 서버에 저장된 상태를 그대로 표시한다. */
  isSaved?: boolean;
  /** 저장 버튼을 눌렀을 때 호출된다. 넘기지 않으면 버튼은 화면에서만 토글된다. */
  onToggleSave?: () => void;
  /** 저장 요청을 처리하는 중이면 버튼을 잠근다. */
  saving?: boolean;
  /** 상세보기 버튼을 눌렀을 때 호출된다. 넘기지 않으면 버튼이 동작하지 않는다. */
  onDetail?: () => void;
}

export function RestaurantCard({
  name,
  description,
  address,
  rating,
  reviewCount,
  tags = [],
  image,
  price,
  isSaved,
  onToggleSave,
  saving = false,
  onDetail
}: RestaurantCardProps) {
  const [isLiked, setIsLiked] = useState(false);
  // onToggleSave 를 넘기지 않은 화면에서는 예전처럼 화면에서만 토글한다.
  const [localSaved, setLocalSaved] = useState(false);
  const saved = onToggleSave ? isSaved === true : localSaved;

  const handleSaveClick = () => {
    if (onToggleSave) {
      onToggleSave();
    } else {
      setLocalSaved(!localSaved);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 dark:border-gray-700 group flex flex-col">
      <div className="relative h-56 overflow-hidden">
        {image ? (
          <img
            src={image}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          // 이미지 컬럼이 없어 상호명 첫 글자로 대체한다.
          <div className="w-full h-full bg-gradient-to-br from-orange-400 to-amber-500 flex items-center justify-center">
            <span className="text-white text-5xl font-bold opacity-90">{name.charAt(0)}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/0" />
        
        <div className="absolute top-4 right-4 flex gap-2">
          <button 
            onClick={() => setIsLiked(!isLiked)}
            className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all duration-200 ${
              isLiked 
                ? 'bg-rose-500 text-white' 
                : 'bg-white/90 dark:bg-gray-900/80 text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-900'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
          </button>
          <button
            onClick={handleSaveClick}
            disabled={saving}
            title={saved ? '저장 취소' : '내 맛집에 저장'}
            className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed ${
              saved
                ? 'bg-orange-500 text-white'
                : 'bg-white/90 dark:bg-gray-900/80 text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-900'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* 평점 컬럼이 없어 값이 있을 때만 표시한다. */}
        {rating !== undefined && (
          <div className="absolute bottom-4 left-4 right-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex items-center gap-1 bg-white/95 dark:bg-gray-900/90 backdrop-blur-sm rounded-full px-3 py-1 transition-colors">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span className="text-sm font-semibold text-gray-900 dark:text-white">{rating.toFixed(1)}</span>
                {reviewCount !== undefined && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">({reviewCount})</span>
                )}
              </div>

            </div>
          </div>
        )}
      </div>

      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 transition-colors">{name}</h3>
        {description && (
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2 transition-colors">{description}</p>
        )}
        
        <div className="flex items-start gap-1.5 text-sm text-gray-500 dark:text-gray-400 mb-4 transition-colors">
          <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span className="line-clamp-1">{address}</span>
        </div>

        <div className="flex flex-wrap gap-2 mb-4 mt-auto">
          {tags.map((tag) => (
            <span 
              key={tag} 
              className="bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 px-3 py-1 rounded-full text-xs font-medium hover:bg-orange-100 dark:hover:bg-orange-900/50 transition-colors cursor-pointer"
            >
              #{tag}
            </span>
          ))}
        </div>

        <div className="flex gap-2 pt-4 border-t border-gray-100 dark:border-gray-700 transition-colors">
          <button
            onClick={onDetail}
            className="flex-1 bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2.5 px-4 text-sm font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all duration-200"
          >
            상세보기
          </button>
          <button className="w-10 h-10 flex items-center justify-center rounded-xl border border-gray-200 dark:border-gray-600 hover:border-orange-300 dark:hover:border-orange-500 hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors">
            <Share2 className="w-4 h-4 text-gray-600 dark:text-gray-300" />
          </button>
        </div>
      </div>
    </div>
  );
}