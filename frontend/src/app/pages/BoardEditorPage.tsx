import { useState, useEffect, useRef, DragEvent } from 'react';
import { useParams, useNavigate, Link } from 'react-router';
import {
  ArrowLeft,
  Type,
  Image as ImageIcon,
  Film,
  Youtube,
  ChevronUp,
  ChevronDown,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { ApiError } from '../api/client';
import { uploadFile, MAX_IMAGE_MB, MAX_VIDEO_MB } from '../api/upload';
import {
  getBoard,
  createBoard,
  updateBoard,
  parseYoutubeId,
  BlockType,
  BoardBlock,
  BoardCategoryCode,
  BOARD_CATEGORIES,
} from '../api/board';

/** 에디터 안에서만 쓰는 블록 상태 */
interface EditorBlock {
  key: string;
  type: BlockType;
  text?: string;
  url?: string;
  video_id?: string;
  caption?: string;
  /** 업로드 중이면 진행률(0~100) */
  uploading?: number;
  /** 업로드가 끝나기 전 미리보기 (브라우저 안의 임시 주소) */
  previewUrl?: string;
  /** 유튜브 블록에 입력 중인 주소 */
  youtubeInput?: string;
}

let keySeq = 0;
const newKey = () => `b${Date.now()}-${keySeq++}`;

const IMAGE_ACCEPT = 'image/jpeg,image/png,image/gif,image/webp';
const VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm';

/**
 * 블로그 글쓰기 / 수정 (/blog/write, /blog/:boardId/edit)
 *
 * 네이버 블로그처럼 글, 사진, 동영상, 유튜브를 블록으로 이어 붙인다.
 * - 사진/동영상은 고르는 즉시 서버에 올리고(진행률 표시), 받은 주소를 블록에 넣는다
 * - 사진은 여러 장 한 번에 고르거나 편집 영역에 끌어다 놓을 수 있다
 * - 새 블록은 마지막으로 선택한 블록 바로 아래에 들어간다
 * - 저장할 때 서버가 블록을 다시 검사한다 (이 서버에 올린 파일, 올바른 유튜브 id 만 통과)
 */
export function BoardEditorPage() {
  const { boardId } = useParams();
  const isEdit = boardId !== undefined;
  const navigate = useNavigate();
  const { user, isAuthenticated, initializing } = useAuth();

  const [title, setTitle] = useState('');
  /** 카테고리는 필수다. 새 글은 아무것도 고르지 않은 상태로 시작한다. */
  const [category, setCategory] = useState<BoardCategoryCode | null>(null);
  const [categoryMissing, setCategoryMissing] = useState(false);
  const [blocks, setBlocks] = useState<EditorBlock[]>([{ key: newKey(), type: 'text', text: '' }]);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);

  const imageInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);

  // 수정: 기존 글을 불러와 블록으로 채운다. 작성자가 아니면 막는다.
  useEffect(() => {
    if (!isEdit || initializing) return;
    getBoard(Number(boardId))
      .then(({ board }) => {
        if (user && board.user_id !== user.id) {
          setMessage('본인이 쓴 글만 수정할 수 있습니다.');
          return;
        }
        setTitle(board.title);
        setCategory(board.category);
        setBlocks(
          board.blocks.length > 0
            ? board.blocks.map((b) => ({ ...b, key: newKey(), youtubeInput: b.video_id }))
            : [{ key: newKey(), type: 'text', text: '' }],
        );
      })
      .catch((error) => setMessage(error instanceof ApiError ? error.message : '글을 불러오지 못했습니다.'))
      .finally(() => setLoading(false));
  }, [isEdit, boardId, initializing, user]);

  if (!initializing && !isAuthenticated) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-12 text-center">
        <p className="text-gray-600 dark:text-gray-300 mb-6">글쓰기는 로그인 후 이용할 수 있습니다.</p>
        <Link to="/login" className="inline-block bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-3 px-6 font-semibold">
          로그인하러 가기
        </Link>
      </main>
    );
  }

  /* ----------------------------- 블록 조작 ----------------------------- */

  const update = (key: string, patch: Partial<EditorBlock>) =>
    setBlocks((prev) => prev.map((b) => (b.key === key ? { ...b, ...patch } : b)));

  /** 마지막으로 선택한 블록 아래(없으면 맨 끝)에 끼워 넣는다. */
  const insert = (newBlocks: EditorBlock[]) => {
    setBlocks((prev) => {
      const idx = activeKey ? prev.findIndex((b) => b.key === activeKey) : -1;
      const at = idx >= 0 ? idx + 1 : prev.length;
      return [...prev.slice(0, at), ...newBlocks, ...prev.slice(at)];
    });
    setActiveKey(newBlocks[newBlocks.length - 1].key);
  };

  const remove = (key: string) =>
    setBlocks((prev) => {
      const target = prev.find((b) => b.key === key);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((b) => b.key !== key);
      return next.length > 0 ? next : [{ key: newKey(), type: 'text', text: '' }];
    });

  const move = (key: string, dir: -1 | 1) =>
    setBlocks((prev) => {
      const i = prev.findIndex((b) => b.key === key);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  /** 파일을 블록으로 넣고 바로 업로드한다. 크기/종류가 맞지 않는 파일은 건너뛴다. */
  const addFiles = (files: FileList | File[]) => {
    const accepted: { file: File; block: EditorBlock }[] = [];
    const skipped: string[] = [];

    Array.from(files).forEach((file) => {
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      const limitMb = isImage ? MAX_IMAGE_MB : MAX_VIDEO_MB;

      if ((!isImage && !isVideo) || file.size > limitMb * 1024 * 1024) {
        skipped.push(file.name);
        return;
      }
      accepted.push({
        file,
        block: {
          key: newKey(),
          type: isImage ? 'image' : 'video',
          uploading: 0,
          previewUrl: URL.createObjectURL(file),
        },
      });
    });

    if (skipped.length > 0) {
      setMessage(
        `올릴 수 없는 파일을 건너뛰었습니다: ${skipped.join(', ')} (사진 ${MAX_IMAGE_MB}MB, 동영상 ${MAX_VIDEO_MB}MB 까지)`,
      );
    }
    if (accepted.length === 0) return;

    insert(accepted.map((a) => a.block));

    accepted.forEach(({ file, block }) => {
      uploadFile(file, (percent) => update(block.key, { uploading: percent }))
        .then((result) => update(block.key, { url: result.url, uploading: undefined }))
        .catch((error) => {
          remove(block.key);
          setMessage(error instanceof ApiError ? `${file.name}: ${error.message}` : `${file.name} 을(를) 올리지 못했습니다.`);
        });
    });
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length > 0) addFiles(e.dataTransfer.files);
  };

  /* ------------------------------- 저장 ------------------------------- */

  const handleSave = async () => {
    setMessage('');

    if (!category) {
      setCategoryMissing(true);
      setMessage('카테고리를 선택해주세요.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (!title.trim()) {
      setMessage('제목을 입력해주세요.');
      return;
    }
    if (blocks.some((b) => b.uploading !== undefined)) {
      setMessage('파일을 올리는 중입니다. 업로드가 끝난 뒤 저장해주세요.');
      return;
    }

    const payload: BoardBlock[] = [];
    for (const b of blocks) {
      if (b.type === 'text') {
        if (b.text?.trim()) payload.push({ type: 'text', text: b.text });
      } else if (b.type === 'youtube') {
        const id = parseYoutubeId(b.youtubeInput ?? '');
        if (!id) {
          setMessage('유튜브 주소를 확인해주세요. (예: https://youtu.be/영상아이디)');
          setActiveKey(b.key);
          return;
        }
        payload.push({ type: 'youtube', video_id: id, caption: b.caption?.trim() || undefined });
      } else if (b.url) {
        payload.push({ type: b.type, url: b.url, caption: b.caption?.trim() || undefined });
      }
    }

    if (payload.length === 0) {
      setMessage('본문을 입력해주세요. (글, 사진, 동영상 중 하나 이상)');
      return;
    }

    setSaving(true);
    try {
      const saved = isEdit
        ? await updateBoard(Number(boardId), { category, title: title.trim(), blocks: payload })
        : await createBoard({ category, title: title.trim(), blocks: payload });
      navigate(`/blog/${saved.id}`);
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : '저장하지 못했습니다.');
    } finally {
      setSaving(false);
    }
  };

  /* ------------------------------- 화면 ------------------------------- */

  if (loading) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-12">
        <p className="text-gray-500 dark:text-gray-400">글을 불러오는 중입니다...</p>
      </main>
    );
  }

  const toolButton =
    'flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-orange-50 dark:hover:bg-gray-700 transition-colors';
  const smallIcon =
    'w-8 h-8 flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-30';
  const captionInput =
    'w-full mt-2 bg-transparent text-center text-sm text-gray-600 dark:text-gray-300 placeholder:text-gray-400 outline-none border-b border-transparent focus:border-gray-200 dark:focus:border-gray-600 py-1';

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-orange-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          나가기
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-gradient-to-r from-orange-500 to-amber-600 text-white rounded-xl py-2.5 px-6 font-semibold hover:shadow-lg hover:shadow-orange-500/40 transition-all disabled:opacity-60"
        >
          {saving ? '저장 중...' : isEdit ? '수정 완료' : '발행하기'}
        </button>
      </div>

      {message && (
        <div className="mb-4 rounded-xl bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {message}
        </div>
      )}

      {/* 도구 모음: 선택한 블록 아래에 새 블록을 넣는다 */}
      <div className="sticky top-16 z-10 bg-white/90 dark:bg-gray-800/90 backdrop-blur rounded-2xl border border-gray-100 dark:border-gray-700 px-2 py-1.5 mb-6 flex flex-wrap gap-1 shadow-sm">
        <button type="button" onClick={() => insert([{ key: newKey(), type: 'text', text: '' }])} className={toolButton}>
          <Type className="w-4 h-4" /> 글
        </button>
        <button type="button" onClick={() => imageInput.current?.click()} className={toolButton}>
          <ImageIcon className="w-4 h-4" /> 사진
        </button>
        <button type="button" onClick={() => videoInput.current?.click()} className={toolButton}>
          <Film className="w-4 h-4" /> 동영상
        </button>
        <button
          type="button"
          onClick={() => insert([{ key: newKey(), type: 'youtube', youtubeInput: '' }])}
          className={toolButton}
        >
          <Youtube className="w-4 h-4" /> 유튜브
        </button>
        <span className="ml-auto self-center text-xs text-gray-400 pr-2 hidden sm:inline">
          사진·동영상을 끌어다 놓아도 됩니다
        </span>

        <input
          ref={imageInput}
          type="file"
          accept={IMAGE_ACCEPT}
          multiple
          hidden
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={videoInput}
          type="file"
          accept={VIDEO_ACCEPT}
          hidden
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = '';
          }}
        />
      </div>

      {/* 카테고리 (필수) */}
      <p className={`text-sm font-semibold mb-2 ${categoryMissing ? 'text-rose-600' : 'text-gray-700 dark:text-gray-300'}`}>
        카테고리 <span className="text-rose-500">*</span>
        {categoryMissing && <span className="ml-2 font-normal">카테고리를 선택해주세요.</span>}
      </p>
      <div
        className={`flex flex-wrap gap-2 mb-4 rounded-2xl ${categoryMissing ? 'ring-2 ring-rose-300 p-2' : ''}`}
        role="radiogroup"
        aria-label="카테고리"
        aria-required="true"
      >
        {BOARD_CATEGORIES.map((c) => (
          <button
            key={c.code}
            type="button"
            role="radio"
            aria-checked={category === c.code}
            onClick={() => {
              setCategory(c.code);
              setCategoryMissing(false);
            }}
            className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-colors ${
              category === c.code
                ? 'bg-orange-500 text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-orange-50 dark:hover:bg-gray-600'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        maxLength={200}
        placeholder="제목"
        className="w-full bg-transparent text-3xl font-bold text-gray-900 dark:text-white placeholder:text-gray-300 dark:placeholder:text-gray-600 outline-none mb-6"
      />

      {/* 본문 블록 (사진/동영상을 끌어다 놓을 수 있는 영역) */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`space-y-3 rounded-2xl transition-colors ${dragging ? 'bg-orange-50 dark:bg-orange-900/10 outline-2 outline-dashed outline-orange-300' : ''}`}
      >
        {blocks.map((block, idx) => {
          const active = activeKey === block.key;
          const youtubeId = block.type === 'youtube' ? parseYoutubeId(block.youtubeInput ?? '') : null;

          return (
            <div
              key={block.key}
              onClick={() => setActiveKey(block.key)}
              className={`group relative rounded-2xl border p-3 transition-colors ${
                active ? 'border-orange-300 dark:border-orange-700' : 'border-transparent hover:border-gray-200 dark:hover:border-gray-700'
              }`}
            >
              {/* 블록 조작 버튼 */}
              <div className={`absolute -right-2 -top-3 flex gap-0.5 bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-100 dark:border-gray-700 ${active ? 'flex' : 'hidden group-hover:flex'}`}>
                <button type="button" title="위로" onClick={() => move(block.key, -1)} disabled={idx === 0} className={smallIcon}>
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button type="button" title="아래로" onClick={() => move(block.key, 1)} disabled={idx === blocks.length - 1} className={smallIcon}>
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button type="button" title="삭제" onClick={() => remove(block.key)} className={`${smallIcon} hover:text-rose-600`}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {block.type === 'text' && (
                <textarea
                  value={block.text ?? ''}
                  onFocus={() => setActiveKey(block.key)}
                  onChange={(e) => update(block.key, { text: e.target.value })}
                  maxLength={5000}
                  rows={Math.max(3, (block.text ?? '').split('\n').length)}
                  placeholder={idx === 0 ? '오늘 다녀온 맛집 이야기를 들려주세요.' : '글을 입력하세요'}
                  className="w-full bg-transparent text-gray-800 dark:text-gray-200 leading-relaxed resize-none outline-none"
                />
              )}

              {(block.type === 'image' || block.type === 'video') && (
                <div className="flex flex-col items-center">
                  <div className="relative w-full flex justify-center">
                    {block.type === 'image' ? (
                      <img
                        src={block.url ?? block.previewUrl}
                        alt=""
                        className={`max-w-full max-h-[480px] rounded-xl object-contain ${block.uploading !== undefined ? 'opacity-50' : ''}`}
                      />
                    ) : (
                      <video
                        src={block.url ?? block.previewUrl}
                        controls={block.uploading === undefined}
                        className={`w-full max-h-[480px] rounded-xl bg-black ${block.uploading !== undefined ? 'opacity-50' : ''}`}
                      />
                    )}
                    {block.uploading !== undefined && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                        <UploadCloud className="w-8 h-8 text-orange-500" />
                        <div className="w-48 h-2 rounded-full bg-white/80 overflow-hidden">
                          <div className="h-full bg-orange-500 transition-all" style={{ width: `${block.uploading}%` }} />
                        </div>
                        <span className="text-xs font-semibold text-gray-800 bg-white/80 rounded px-1.5">
                          {block.uploading}% 올리는 중
                        </span>
                      </div>
                    )}
                  </div>
                  <input
                    value={block.caption ?? ''}
                    onFocus={() => setActiveKey(block.key)}
                    onChange={(e) => update(block.key, { caption: e.target.value })}
                    maxLength={200}
                    placeholder="사진/동영상 설명 (선택)"
                    className={captionInput}
                  />
                </div>
              )}

              {block.type === 'youtube' && (
                <div className="flex flex-col items-center gap-2">
                  <input
                    value={block.youtubeInput ?? ''}
                    onFocus={() => setActiveKey(block.key)}
                    onChange={(e) => update(block.key, { youtubeInput: e.target.value })}
                    placeholder="유튜브 주소를 붙여넣으세요 (예: https://youtu.be/...)"
                    className="w-full bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white rounded-xl px-4 py-2.5 text-sm border border-gray-200 dark:border-gray-700 outline-none focus:border-orange-300"
                  />
                  {youtubeId ? (
                    <div className="w-full aspect-video rounded-xl overflow-hidden bg-black">
                      <iframe
                        src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
                        title="유튜브 미리보기"
                        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full"
                      />
                    </div>
                  ) : (
                    (block.youtubeInput ?? '').trim() && (
                      <p className="text-xs text-rose-600">유튜브 주소 형식이 아닙니다.</p>
                    )
                  )}
                  <input
                    value={block.caption ?? ''}
                    onFocus={() => setActiveKey(block.key)}
                    onChange={(e) => update(block.key, { caption: e.target.value })}
                    maxLength={200}
                    placeholder="동영상 설명 (선택)"
                    className={captionInput}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
