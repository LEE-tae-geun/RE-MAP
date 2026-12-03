import { unsplashSrcSet, unsplashUrl } from '../lib/image';

interface CategoryCardProps {
  image: string;
  title: string;
  count?: number;
  /** 카드를 눌렀을 때. 메인 화면에서는 해당 카테고리로 맛집 지도를 연다. */
  onClick?: () => void;
}

// 카드 폭: 모바일 2열(약 50vw), 태블릿 3열(약 33vw), 데스크톱 6열(약 16vw, 최대 화면 1280px 에서 약 200px).
// 브라우저는 sizes 로 "이 이미지가 화면에 몇 px 로 그려질지" 알고, 픽셀 밀도까지 곱해서 srcSet 에서 고른다.
// 예) 휴대폰(폭 412px, DPR 2.6) → 50vw = 206px x 2.6 ≈ 536px → 640w 선택. 데스크톱 6열 → 200px → 240w.
const CARD_SIZES = '(min-width: 1280px) 200px, (min-width: 1024px) 16vw, (min-width: 768px) 33vw, 50vw';
const CARD_WIDTHS = [240, 360, 480, 640, 800];

export function CategoryCard({ image, title, count, onClick }: CategoryCardProps) {
  return (
    <div onClick={onClick} className="relative group cursor-pointer overflow-hidden rounded-2xl aspect-[4/3] shadow-sm hover:shadow-xl transition-all duration-300">
      <img
        src={unsplashUrl(image, 480)}
        srcSet={unsplashSrcSet(image, CARD_WIDTHS)}
        sizes={CARD_SIZES}
        alt={title}
        width={480}
        height={360}
        decoding="async"
        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
      
      <div className="absolute inset-0 flex flex-col justify-end p-5">
        <h3 className="text-white text-xl font-bold mb-1">{title}</h3>
        {count !== undefined && (
          <p className="text-white/80 text-sm">{count}개 맛집</p>
        )}
      </div>

      <div className="absolute inset-0 border-2 border-white/20 rounded-2xl group-hover:border-white/40 transition-colors" />
    </div>
  );
}
