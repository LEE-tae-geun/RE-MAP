interface CategoryCardProps {
  image: string;
  title: string;
  count?: number;
  /** 카드를 눌렀을 때. 메인 화면에서는 해당 카테고리로 맛집 지도를 연다. */
  onClick?: () => void;
}

export function CategoryCard({ image, title, count, onClick }: CategoryCardProps) {
  return (
    <div onClick={onClick} className="relative group cursor-pointer overflow-hidden rounded-2xl aspect-[4/3] shadow-sm hover:shadow-xl transition-all duration-300">
      <img 
        src={image} 
        alt={title}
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
