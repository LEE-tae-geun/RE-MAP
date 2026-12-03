/**
 * 맛집 게시판 / 댓글 API.
 *
 * 목록, 상세, 댓글 목록은 로그인 없이 볼 수 있고,
 * 작성/수정/삭제는 로그인이 필요하며 수정/삭제는 작성자만 할 수 있다.
 */

import { apiRequest } from './client';
import type { PageResult } from './restaurant';

/** 게시글 카테고리. code 는 서버와 주고받는 값, label 은 화면에 보이는 이름 */
export type BoardCategoryCode = 'REVIEW' | 'RECIPE' | 'STORY' | 'TRAVEL' | 'RECOMMEND';

export const BOARD_CATEGORIES: { code: BoardCategoryCode; label: string }[] = [
  { code: 'REVIEW', label: '맛집후기' },
  { code: 'RECIPE', label: '레시피' },
  { code: 'STORY', label: '음식 이야기' },
  { code: 'TRAVEL', label: '맛집 여행' },
  { code: 'RECOMMEND', label: '추천' },
];

/** 본문 블록. 글/사진/동영상/유튜브가 순서대로 이어진다. */
export type BlockType = 'text' | 'image' | 'video' | 'youtube';

export interface BoardBlock {
  type: BlockType;
  /** text 블록 */
  text?: string;
  /** image / video 블록. POST /api/uploads 로 받은 주소 */
  url?: string;
  /** youtube 블록 */
  video_id?: string;
  /** 사진/동영상 설명 */
  caption?: string;
}

export interface BoardSummary {
  id: number;
  category: BoardCategoryCode;
  /** 카테고리 이름 (맛집후기 등) */
  category_name: string;
  title: string;
  /** 본문 글 앞부분 (최대 150자) */
  excerpt: string;
  /** 본문의 첫 사진. 없으면 null */
  thumbnail_url: string | null;
  /** 동영상(올린 파일/유튜브)이 들어 있는지 */
  has_video: boolean;
  user_id: number;
  user_name: string;
  comment_count: number;
  created_at: string;
}

export interface Board {
  id: number;
  category: BoardCategoryCode;
  category_name: string;
  title: string;
  /** 글자만 이어 붙인 본문 */
  content: string;
  /** 실제 본문 */
  blocks: BoardBlock[];
  user_id: number;
  user_name: string;
  created_at: string;
}

export interface Comment {
  id: number;
  board_id: number;
  user_id: number;
  user_name: string;
  content: string;
  created_at: string;
}

export interface BoardDetail {
  board: Board;
  /** 전체 댓글 수 */
  comment_count: number;
  /** 처음 20개까지 (작성 순). 나머지는 getComments(boardId, { after, size }) */
  comments: Comment[];
}

export interface BoardInput {
  /** 필수 */
  category: BoardCategoryCode;
  title: string;
  blocks: BoardBlock[];
}

/** 유튜브 주소(또는 id)에서 영상 id 11자리를 꺼낸다. 형식이 맞지 않으면 null */
export function parseYoutubeId(input: string): string | null {
  const value = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  const match = value.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/,
  );
  return match ? match[1] : null;
}

function toQueryString(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    search.append(key, String(value));
  });
  const query = search.toString();
  return query ? `?${query}` : '';
}

/**
 * 게시글 목록. keyword 는 제목, 내용, 작성자 이름에서 찾는다. category 를 주면 그 카테고리만
 * userId 를 주면 그 회원이 쓴 글만 (다른 사람 프로필 화면)
 */
export function getBoards(
  params: {
    keyword?: string;
    category?: BoardCategoryCode;
    userId?: number;
    page?: number;
    size?: number;
  } = {},
): Promise<PageResult<BoardSummary>> {
  return apiRequest<PageResult<BoardSummary>>(`/boards${toQueryString(params)}`);
}

/** 내가 팔로우하는 사람들의 글. 로그인이 필요하다. 검색어/카테고리는 전체 목록과 같다. */
export function getFollowingBoards(
  params: { keyword?: string; category?: BoardCategoryCode; page?: number; size?: number } = {},
): Promise<PageResult<BoardSummary>> {
  return apiRequest<PageResult<BoardSummary>>(`/boards/following${toQueryString(params)}`, { auth: true });
}

/** 내가 쓴 글. */
export function getMyBoards(
  params: { category?: BoardCategoryCode; page?: number; size?: number } = {},
): Promise<PageResult<BoardSummary>> {
  return apiRequest<PageResult<BoardSummary>>(`/boards/me${toQueryString(params)}`, { auth: true });
}

/** 게시글 상세와 처음 댓글 20개를 한 번에 가져온다. */
export function getBoard(boardId: number): Promise<BoardDetail> {
  return apiRequest<BoardDetail>(`/boards/${boardId}`);
}

export function createBoard(input: BoardInput): Promise<Board> {
  return apiRequest<Board>('/boards', { method: 'POST', body: input, auth: true });
}

export function updateBoard(boardId: number, input: BoardInput): Promise<Board> {
  return apiRequest<Board>(`/boards/${boardId}`, { method: 'PUT', body: input, auth: true });
}

export function deleteBoard(boardId: number): Promise<void> {
  return apiRequest<void>(`/boards/${boardId}`, { method: 'DELETE', auth: true });
}

/* ------------------------------ 댓글 ------------------------------ */

/**
 * 댓글 목록. page 를 주면 after(댓글 id) 다음 댓글부터 size 개만 받는다. ('더 보기')
 * 게시글 상세(getBoard)에는 처음 20개만 들어 있다.
 */
export function getComments(boardId: number, page?: { after: number; size: number }): Promise<Comment[]> {
  const query = page ? `?after=${page.after}&size=${page.size}` : '';
  return apiRequest<Comment[]>(`/boards/${boardId}/comments${query}`);
}

export function createComment(boardId: number, content: string): Promise<Comment> {
  return apiRequest<Comment>(`/boards/${boardId}/comments`, {
    method: 'POST',
    body: { content },
    auth: true,
  });
}

export function updateComment(commentId: number, content: string): Promise<Comment> {
  return apiRequest<Comment>(`/comments/${commentId}`, {
    method: 'PUT',
    body: { content },
    auth: true,
  });
}

export function deleteComment(commentId: number): Promise<void> {
  return apiRequest<void>(`/comments/${commentId}`, { method: 'DELETE', auth: true });
}

/** "2026-10-04T04:18:27" -> "2026.10.04" */
export function formatBoardDate(createdAt: string): string {
  return createdAt.slice(0, 10).replace(/-/g, '.');
}

/** "2026-10-04T04:18:27" -> "2026.10.04 04:18" */
export function formatBoardDateTime(createdAt: string): string {
  return `${formatBoardDate(createdAt)} ${createdAt.slice(11, 16)}`;
}
