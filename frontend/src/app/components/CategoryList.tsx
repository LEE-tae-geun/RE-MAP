import { useNavigate } from 'react-router';
import { SectionHeader } from './SectionHeader';
import { CategoryCard } from './CategoryCard';

/** 카테고리 이미지. 맛집 테이블의 category 값과 이름을 맞춘다. */
const CATEGORIES = [
  {
    image:
      'https://images.unsplash.com/photo-1770143670427-875bd44fd9c7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxrb3JlYW4lMjBmb29kJTIwcmVzdGF1cmFudCUyMGludGVyaW9yfGVufDF8fHx8MTc3NTI0NDIwMHww&ixlib=rb-4.1.0&q=80&w=1080',
    title: '한식',
  },
  {
    image:
      'https://images.unsplash.com/photo-1774635800472-41eaa93c1453?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdXNoaSUyMHBsYXR0ZXIlMjBqYXBhbmVzZXxlbnwxfHx8fDE3NzUyMzY4Nzl8MA&ixlib=rb-4.1.0&q=80&w=1080',
    title: '일식',
  },
  {
    image:
      'https://images.unsplash.com/photo-1630443876697-e0d2faac7b51?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwaXp6YSUyMHdvb2QlMjBmaXJlJTIwb3ZlbnxlbnwxfHx8fDE3NzUyNDQzNTB8MA&ixlib=rb-4.1.0&q=80&w=1080',
    title: '양식',
  },
  {
    image:
      'https://images.unsplash.com/photo-1687748025388-ce0e6e900805?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb2ZmZWUlMjBjYWZlJTIwYWVzdGhldGljfGVufDF8fHx8MTc3NTE4MzA3M3ww&ixlib=rb-4.1.0&q=80&w=1080',
    title: '카페',
  },
  {
    image:
      'https://images.unsplash.com/photo-1688845465690-e5ea24774fd5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtZXhpY2FuJTIwdGFjbyUyMGZvb2R8ZW58MXx8fHwxNzc1MjQ0MjAxfDA&ixlib=rb-4.1.0&q=80&w=1080',
    title: '아시안',
  },
  {
    image:
      'https://images.unsplash.com/photo-1757961048258-00c5ece18c15?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkZXNzZXJ0JTIwY2FrZSUyMHBhc3RyeXxlbnwxfHx8fDE3NzUyMzg0OTd8MA&ixlib=rb-4.1.0&q=80&w=1080',
    title: '디저트',
  },
];

/**
 * 카테고리별 탐색.
 *
 * 개수는 GET /api/home/summary 의 실제 값이다. (목업이던 값: 한식 324, 일식 187, 양식 256, 카페 412, 아시안 143, 디저트 298)
 * 카테고리를 누르면 맛집 지도에서 그 카테고리만 걸러서 보여준다.
 */
export function CategoryList({ counts }: { counts: Record<string, number> | null }) {
  const navigate = useNavigate();

  return (
    <section>
      <SectionHeader
        title="카테고리별 탐색"
        subtitle="원하는 음식 종류를 선택해보세요"
        action={{
          label: '전체보기',
          onClick: () => navigate('/map'),
        }}
      />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {CATEGORIES.map((category) => (
          <CategoryCard
            key={category.title}
            image={category.image}
            title={category.title}
            count={counts ? counts[category.title] ?? 0 : undefined}
            onClick={() => navigate(`/map?category=${encodeURIComponent(category.title)}`)}
          />
        ))}
      </div>
    </section>
  );
}
