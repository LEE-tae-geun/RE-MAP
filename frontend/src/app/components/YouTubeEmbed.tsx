import { useState } from 'react';
import { Play } from 'lucide-react';

/**
 * 유튜브 퍼가기 (파사드 방식).
 *
 * 유튜브 iframe 은 화면에 넣는 순간 플레이어 스크립트를 약 900KB 받는다. 영상을 안 보는 사람도 마찬가지다.
 * (게시글 상세 페이지 JS 전송량 1,000KB 중 대부분이 이것이었다)
 *
 * 그래서 처음에는 썸네일 이미지 + 재생 버튼만 보여주고(파사드), 누르면 그때 iframe 을 넣어 바로 재생한다.
 * - 썸네일(i.ytimg.com)은 쿠키 없는 정적 이미지라, 누르기 전까지는 유튜브에 접속 기록도 남지 않는다.
 * - iframe 은 쿠키를 덜 남기는 youtube-nocookie 주소를 쓰고, 주소는 영상 id 로만 만든다.
 */
export function YouTubeEmbed({ videoId, title }: { videoId: string; title?: string }) {
  const [playing, setPlaying] = useState(false);
  const id = encodeURIComponent(videoId);
  const label = title ?? '유튜브 동영상';

  if (playing) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
        title={label}
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="w-full h-full"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`${label} 재생`}
      className="group relative w-full h-full block cursor-pointer"
    >
      {/* hqdefault(480x360)는 모든 영상에 있다. maxresdefault 는 없는 영상이 있어 쓰지 않는다. */}
      <img
        src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
        alt=""
        loading="lazy"
        decoding="async"
        className="w-full h-full object-cover"
      />
      <span className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
        <span className="flex items-center justify-center w-16 h-11 rounded-xl bg-red-600 group-hover:bg-red-500 shadow-lg transition-colors">
          <Play className="w-6 h-6 text-white fill-white ml-0.5" aria-hidden="true" />
        </span>
      </span>
    </button>
  );
}
