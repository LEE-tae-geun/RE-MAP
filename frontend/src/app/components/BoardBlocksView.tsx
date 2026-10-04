import type { BoardBlock } from '../api/board';

/**
 * 게시글 본문(블록 목록)을 그린다.
 *
 * 사용자가 쓴 HTML 을 그대로 넣지 않고(dangerouslySetInnerHTML 미사용), 블록 종류별로 정해진 태그로만 그린다.
 * 그래서 본문에 스크립트를 심어도 실행되지 않는다.
 *
 * 유튜브는 쿠키를 덜 남기는 youtube-nocookie 주소로 퍼가기 하며, 주소는 영상 id 로만 만든다.
 */
export function BoardBlocksView({ blocks }: { blocks: BoardBlock[] }) {
  return (
    <div className="space-y-6">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case 'text':
            return (
              <p
                key={idx}
                className="text-gray-700 dark:text-gray-300 whitespace-pre-line leading-relaxed break-words"
              >
                {block.text}
              </p>
            );

          case 'image':
            return (
              <figure key={idx} className="flex flex-col items-center">
                <img
                  src={block.url}
                  alt={block.caption ?? '게시글 사진'}
                  loading="lazy"
                  className="max-w-full max-h-[720px] rounded-2xl object-contain"
                />
                {block.caption && (
                  <figcaption className="text-sm text-gray-500 dark:text-gray-400 mt-2">{block.caption}</figcaption>
                )}
              </figure>
            );

          case 'video':
            return (
              <figure key={idx} className="flex flex-col items-center">
                <video
                  src={block.url}
                  controls
                  preload="metadata"
                  playsInline
                  className="w-full max-h-[720px] rounded-2xl bg-black"
                />
                {block.caption && (
                  <figcaption className="text-sm text-gray-500 dark:text-gray-400 mt-2">{block.caption}</figcaption>
                )}
              </figure>
            );

          case 'youtube':
            return (
              <figure key={idx} className="flex flex-col items-center">
                <div className="w-full aspect-video rounded-2xl overflow-hidden bg-black">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${block.video_id}`}
                    title={block.caption ?? '유튜브 동영상'}
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  />
                </div>
                {block.caption && (
                  <figcaption className="text-sm text-gray-500 dark:text-gray-400 mt-2">{block.caption}</figcaption>
                )}
              </figure>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
