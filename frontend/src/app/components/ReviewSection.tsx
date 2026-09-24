import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router';
import { Pencil, Trash2, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../api/client';
import {
  getRestaurantReviews,
  createReview,
  updateReview,
  deleteReview,
  Review,
} from '../api/review';
import { StarRatingInput, StarRatingDisplay } from './StarRatingInput';

const MAX_CONTENT_LENGTH = 1000;

/**
 * 맛집 상세 화면의 리뷰 영역.
 *
 * 목록 조회는 로그인 없이 가능하고, 작성은 로그인이 필요하다.
 * 수정과 삭제 버튼은 내가 쓴 리뷰에만 보인다. (서버에서도 작성자를 다시 확인한다)
 *
 * 리뷰가 바뀌면 맛집 평점이 다시 계산되므로 onReviewChanged 로 부모에게 알려
 * 상단의 평점 표시를 갱신하게 한다.
 */
export function ReviewSection({
  restaurantId,
  onReviewChanged,
}: {
  restaurantId: number;
  onReviewChanged?: () => void;
}) {
  const { isAuthenticated, user } = useAuth();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // 작성 폼
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // 수정 중인 리뷰
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editContent, setEditContent] = useState('');

  const loadReviews = useCallback(() => {
    setLoading(true);
    return getRestaurantReviews(restaurantId, { size: 50 })
      .then((result) => {
        setReviews(result.content);
        setTotalCount(result.total_elements);
      })
      .catch(() => setErrorMessage('리뷰를 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  }, [restaurantId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const toMessage = (error: unknown, fallback: string) =>
    error instanceof ApiError ? error.message : fallback;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSubmitting(true);

    try {
      await createReview(restaurantId, { rating, content });
      setContent('');
      setRating(5);
      await loadReviews();
      onReviewChanged?.();
    } catch (error) {
      setErrorMessage(toMessage(error, '리뷰 작성에 실패했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (review: Review) => {
    setEditingId(review.id);
    setEditRating(review.rating);
    setEditContent(review.content);
    setErrorMessage('');
  };

  const handleUpdate = async (reviewId: number) => {
    setErrorMessage('');
    setSubmitting(true);

    try {
      await updateReview(reviewId, { rating: editRating, content: editContent });
      setEditingId(null);
      await loadReviews();
      onReviewChanged?.();
    } catch (error) {
      setErrorMessage(toMessage(error, '리뷰 수정에 실패했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId: number) => {
    if (!window.confirm('이 리뷰를 삭제할까요?')) return;

    setErrorMessage('');
    setSubmitting(true);

    try {
      await deleteReview(reviewId);
      await loadReviews();
      onReviewChanged?.();
    } catch (error) {
      setErrorMessage(toMessage(error, '리뷰 삭제에 실패했습니다.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="border-t border-gray-100 dark:border-gray-700 mt-6 pt-6">
      <h2 className="font-bold text-gray-900 dark:text-white mb-4">
        리뷰 <span className="text-gray-400 font-normal">{totalCount}</span>
      </h2>

      {errorMessage && (
        <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-900/30 border border-rose-200 dark:border-rose-800 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          {errorMessage}
        </div>
      )}

      {/* 작성 폼 */}
      {isAuthenticated ? (
        <form
          onSubmit={handleCreate}
          className="bg-gray-50 dark:bg-gray-900/50 rounded-2xl p-5 mb-6 transition-colors"
        >
          <StarRatingInput value={rating} onChange={setRating} disabled={submitting} />

          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={MAX_CONTENT_LENGTH}
            rows={3}
            placeholder="다녀온 경험을 남겨주세요."
            className="mt-3 block w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-200 dark:focus:ring-orange-900 outline-none transition-all"
          />

          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-gray-400">
              {content.length} / {MAX_CONTENT_LENGTH}
            </span>
            <button
              type="submit"
              disabled={submitting || content.trim().length === 0}
              className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2.5 px-6 text-sm font-semibold hover:shadow-lg hover:shadow-orange-500/50 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? '처리 중...' : '리뷰 남기기'}
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-2xl p-5 mb-6 text-sm text-gray-600 dark:text-gray-400 transition-colors">
          리뷰를 남기려면{' '}
          <Link to="/login" className="font-semibold text-orange-600 dark:text-orange-400">
            로그인
          </Link>
          이 필요합니다.
        </div>
      )}

      {/* 목록 */}
      {loading ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">리뷰를 불러오는 중입니다...</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          아직 리뷰가 없습니다. 첫 리뷰를 남겨보세요.
        </p>
      ) : (
        <ul className="space-y-4">
          {reviews.map((review) => {
            const isMine = user?.id === review.user_id;
            const isEditing = editingId === review.id;

            return (
              <li
                key={review.id}
                className="border border-gray-100 dark:border-gray-700 rounded-2xl p-4 transition-colors"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white text-sm">
                      {review.user_name}
                      {isMine && (
                        <span className="ml-2 text-xs font-normal text-orange-600 dark:text-orange-400">
                          내 리뷰
                        </span>
                      )}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <StarRatingDisplay value={review.rating} />
                      <span className="text-xs text-gray-400">
                        {new Date(review.created_at).toLocaleDateString('ko-KR')}
                      </span>
                    </div>
                  </div>

                  {/* 수정/삭제는 내가 쓴 리뷰에만 보인다 */}
                  {isMine && !isEditing && (
                    <div className="flex gap-1 flex-shrink-0">
                      <button
                        onClick={() => startEdit(review)}
                        title="수정"
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(review.id)}
                        disabled={submitting}
                        title="삭제"
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-rose-50 dark:hover:bg-rose-900/30 hover:text-rose-600 transition-colors disabled:opacity-60"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {isEditing && (
                    <button
                      onClick={() => setEditingId(null)}
                      title="취소"
                      className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors flex-shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-3">
                    <StarRatingInput
                      value={editRating}
                      onChange={setEditRating}
                      disabled={submitting}
                    />
                    <textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      maxLength={MAX_CONTENT_LENGTH}
                      rows={3}
                      className="mt-3 block w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-3 text-sm text-gray-900 dark:text-white focus:border-orange-500 focus:ring-2 focus:ring-orange-200 dark:focus:ring-orange-900 outline-none transition-all"
                    />
                    <button
                      onClick={() => handleUpdate(review.id)}
                      disabled={submitting || editContent.trim().length === 0}
                      className="mt-3 bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2 px-5 text-sm font-semibold hover:shadow-lg transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {submitting ? '처리 중...' : '수정 완료'}
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                    {review.content}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
