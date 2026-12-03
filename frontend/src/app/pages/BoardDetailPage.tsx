import { useState, useEffect, useCallback, FormEvent } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import { ArrowLeft, Calendar, MessageCircle, Pencil, Trash2, FileText } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { BoardBlocksView } from '../components/BoardBlocksView';
import { FollowButton } from '../components/FollowButton';
import { ApiError } from '../api/client';
import {
  getBoard,
  getComments,
  deleteBoard,
  createComment,
  updateComment,
  deleteComment,
  formatBoardDateTime,
  Board,
  Comment,
} from '../api/board';

/** '더 보기' 한 번에 받는 댓글 수. 게시글 상세에 처음 담겨 오는 수와 같다. */
const COMMENT_PAGE_SIZE = 20;

/** 두 댓글 목록을 id 기준으로 합친다. 겹치는 댓글은 하나만 남기고 작성 순(id 오름차순)으로. */
function mergeComments(a: Comment[], b: Comment[]): Comment[] {
  const byId = new Map<number, Comment>();
  for (const c of [...a, ...b]) byId.set(c.id, c);
  return [...byId.values()].sort((x, y) => x.id - y.id);
}

/**
 * 게시글 상세와 댓글.
 *
 * 게시글과 처음 댓글 20개는 GET /api/boards/{id} 한 번으로 함께 받고, 나머지는 '더 보기' 로 20개씩 이어 받는다.
 * (커서 방식: 마지막으로 받은 댓글 id 다음부터)
 * 댓글을 쓰고/고치고/지운 뒤에는 전체를 다시 받지 않고 화면의 목록만 고친다.
 * 수정/삭제 버튼은 작성자에게만 보이지만, 실제 권한 판단은 서버가 한다.
 */
export function BoardDetailPage() {
  const { boardId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [board, setBoard] = useState<Board | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  /** 서버에 있는 전체 댓글 수. comments 가 이보다 적으면 '더 보기' 가 남아 있다. */
  const [commentCount, setCommentCount] = useState(0);
  /** 서버에서 받은 마지막 댓글 id. '더 보기' 는 이 다음부터 받는다. (내가 방금 쓴 댓글은 포함하지 않음) */
  const [cursor, setCursor] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');

  // 댓글 입력
  const [newComment, setNewComment] = useState('');
  const [posting, setPosting] = useState(false);
  // 수정 중인 댓글
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');

  const id = Number(boardId);

  const load = useCallback(async () => {
    try {
      const detail = await getBoard(id);
      setBoard(detail.board);
      setComments(detail.comments);
      setCommentCount(detail.comment_count);
      setCursor(detail.comments[detail.comments.length - 1]?.id ?? 0);
      setLoadError('');
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : '게시글을 불러오지 못했습니다.');
    }
  }, [id]);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      const page = await getComments(id, { after: cursor, size: COMMENT_PAGE_SIZE });
      const merged = mergeComments(comments, page);
      setComments(merged);
      if (page.length > 0) setCursor(page[page.length - 1].id);
      // 덜 찼으면 끝까지 받은 것이다. 그사이 다른 사람이 지운 댓글이 있어도 개수를 실제 목록에 맞춘다.
      if (page.length < COMMENT_PAGE_SIZE) setCommentCount(merged.length);
    } catch (error) {
      showError(error, '댓글을 더 불러오지 못했습니다.');
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (!Number.isFinite(id)) {
      setLoadError('잘못된 주소입니다.');
      setLoading(false);
      return;
    }
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [id, load]);

  const showError = (error: unknown, fallback: string) =>
    setMessage(error instanceof ApiError ? error.message : fallback);

  const handleDelete = async () => {
    if (!window.confirm('게시글을 삭제할까요? 댓글도 함께 지워집니다.')) return;
    try {
      await deleteBoard(id);
      navigate('/blog');
    } catch (error) {
      showError(error, '삭제하지 못했습니다.');
    }
  };

  const handleCreateComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!newComment.trim()) return;

    setPosting(true);
    setMessage('');
    try {
      const created = await createComment(id, newComment.trim());
      setNewComment('');
      // 새 댓글은 id 가 가장 크므로 맨 뒤에 붙는다. 아직 안 받은 댓글이 있으면 '더 보기' 때 그 앞에 끼워진다.
      setComments((prev) => mergeComments(prev, [created]));
      setCommentCount((n) => n + 1);
    } catch (error) {
      showError(error, '댓글을 등록하지 못했습니다.');
    } finally {
      setPosting(false);
    }
  };

  const handleSaveComment = async (commentId: number) => {
    if (!editingText.trim()) return;
    try {
      const updated = await updateComment(commentId, editingText.trim());
      setEditingId(null);
      setComments((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (error) {
      showError(error, '댓글을 수정하지 못했습니다.');
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    if (!window.confirm('댓글을 삭제할까요?')) return;
    try {
      await deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setCommentCount((n) => Math.max(n - 1, 0));
    } catch (error) {
      showError(error, '댓글을 삭제하지 못했습니다.');
    }
  };

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto px-6 py-12">
        <p className="text-gray-500 dark:text-gray-400">게시글을 불러오는 중입니다...</p>
      </main>
    );
  }

  if (loadError || !board) {
    return (
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center shadow-sm border border-gray-100 dark:border-gray-700">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-300 mb-6">{loadError || '게시글을 찾을 수 없습니다.'}</p>
          <Link
            to="/blog"
            className="inline-block bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 px-6 font-semibold"
          >
            목록으로
          </Link>
        </div>
      </main>
    );
  }

  const isWriter = user?.id === board.user_id;

  const smallButton =
    'text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 transition-colors';

  return (
    <main className="max-w-4xl mx-auto px-6 py-8">
      <button
        onClick={() => navigate('/blog')}
        className="flex items-center gap-1 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-orange-600 dark:hover:text-orange-400 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        목록
      </button>

      {message && (
        <div className="mb-6 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {message}
        </div>
      )}

      <article className="bg-white dark:bg-gray-800 rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100 dark:border-gray-700 mb-6 transition-colors">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div className="flex-1">
            {/* 누르면 같은 카테고리 글 목록으로 */}
            <Link
              to={`/blog?category=${board.category}`}
              className="inline-block mb-2 bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 px-3 py-1 rounded-full text-xs font-semibold hover:bg-orange-100"
            >
              {board.category_name}
            </Link>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white">{board.title}</h1>
          </div>

          {isWriter && (
            <div className="flex gap-2">
              <button
                onClick={() => navigate(`/blog/${id}/edit`)}
                className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-xl py-2 px-4 text-sm font-semibold hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <Pencil className="w-4 h-4" />
                수정
              </button>
              <button
                onClick={handleDelete}
                className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 rounded-xl py-2 px-4 text-sm font-semibold hover:bg-rose-100 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                삭제
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 pb-5 mb-6 border-b border-gray-100 dark:border-gray-700">
          <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-amber-600 rounded-full flex items-center justify-center text-white text-sm font-semibold">
            {board.user_name[0]}
          </div>
          <Link to={`/users/${board.user_id}`} className="text-sm font-medium text-gray-900 dark:text-white hover:text-orange-600">
            {board.user_name}
          </Link>
          <FollowButton userId={board.user_id} />
          <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
            <Calendar className="w-3.5 h-3.5" />
            {formatBoardDateTime(board.created_at)}
          </span>
        </div>

        {/* 글, 사진, 동영상, 유튜브 블록을 순서대로 그린다. */}
        <BoardBlocksView blocks={board.blocks} />
      </article>

      <section className="bg-white dark:bg-gray-800 rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
        <h2 className="font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-orange-500" />
          댓글 {commentCount}
        </h2>

        <form onSubmit={handleCreateComment} className="flex gap-2 mb-6">
          <input
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            maxLength={1000}
            placeholder={isAuthenticated ? '댓글을 입력하세요' : '로그인하고 댓글을 남겨보세요'}
            className="flex-1 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white rounded-xl px-4 py-3 border border-gray-200 dark:border-gray-700 focus:border-orange-300 focus:ring-2 focus:ring-orange-100 outline-none transition-all"
          />
          <button
            type="submit"
            disabled={posting}
            className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl px-5 font-semibold disabled:opacity-60"
          >
            {isAuthenticated ? '등록' : '로그인'}
          </button>
        </form>

        {comments.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">첫 댓글을 남겨보세요.</p>
        ) : (
          <ul className="space-y-4">
            {comments.map((comment) => {
              const isMine = user?.id === comment.user_id;
              const editing = editingId === comment.id;

              return (
                <li key={comment.id} className="flex gap-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-orange-400 to-amber-500 rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                    {comment.user_name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Link to={`/users/${comment.user_id}`} className="text-sm font-semibold text-gray-900 dark:text-white hover:text-orange-600">
                        {comment.user_name}
                      </Link>
                      {comment.user_id === board.user_id && (
                        <span className="text-[10px] font-semibold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/30 px-1.5 py-0.5 rounded">
                          작성자
                        </span>
                      )}
                      <span className="text-xs text-gray-400">{formatBoardDateTime(comment.created_at)}</span>
                    </div>

                    {editing ? (
                      <div className="flex gap-2">
                        <input
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          maxLength={1000}
                          className="flex-1 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white rounded-lg px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 outline-none"
                        />
                        <button onClick={() => handleSaveComment(comment.id)} className={smallButton}>
                          저장
                        </button>
                        <button onClick={() => setEditingId(null)} className={smallButton}>
                          취소
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line break-words">
                        {comment.content}
                      </p>
                    )}

                    {/* 댓글 수정/삭제는 댓글 작성자만 할 수 있다. 게시글 작성자라도 남의 댓글은 지울 수 없다. */}
                    {isMine && !editing && (
                      <div className="flex gap-3 mt-1">
                        <button
                          onClick={() => {
                            setEditingId(comment.id);
                            setEditingText(comment.content);
                          }}
                          className={smallButton}
                        >
                          수정
                        </button>
                        <button onClick={() => handleDeleteComment(comment.id)} className={smallButton}>
                          삭제
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {comments.length < commentCount && (
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="mt-6 w-full rounded-xl border border-gray-200 dark:border-gray-700 py-3 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/50 disabled:opacity-60 transition-colors"
          >
            {loadingMore ? '불러오는 중...' : `댓글 더 보기 (${commentCount - comments.length}개 남음)`}
          </button>
        )}
      </section>

    </main>
  );
}
