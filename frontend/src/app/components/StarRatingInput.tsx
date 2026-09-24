import { Star } from 'lucide-react';

/**
 * 별점 입력. 1~5점 중 하나를 고른다.
 *
 * 서버도 1~5 범위를 검증하지만, 화면에서는 애초에 범위를 벗어난 값을 고를 수 없게 한다.
 */
export function StarRatingInput({
  value,
  onChange,
  disabled = false,
}: {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((score) => (
        <button
          key={score}
          type="button"
          disabled={disabled}
          onClick={() => onChange(score)}
          aria-label={`${score}점`}
          className="p-0.5 disabled:cursor-not-allowed transition-transform hover:scale-110 disabled:hover:scale-100"
        >
          <Star
            className={`w-6 h-6 ${
              score <= value
                ? 'fill-amber-400 text-amber-400'
                : 'text-gray-300 dark:text-gray-600'
            }`}
          />
        </button>
      ))}
      <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">{value}점</span>
    </div>
  );
}

/** 읽기 전용 별점 표시. */
export function StarRatingDisplay({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((score) => (
        <Star
          key={score}
          className={`w-4 h-4 ${
            score <= value ? 'fill-amber-400 text-amber-400' : 'text-gray-300 dark:text-gray-600'
          }`}
        />
      ))}
    </div>
  );
}
