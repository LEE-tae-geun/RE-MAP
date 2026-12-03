/**
 * Unsplash 이미지를 화면 크기에 맞게 요청하기 위한 도우미.
 *
 * Unsplash 이미지 주소는 imgix 이미지 CDN 이라 주소의 파라미터만 바꾸면 서버가 즉석에서 변환해 준다.
 *   w / h      : 가로/세로 픽셀
 *   fit=crop   : w x h 비율로 잘라서 준다 (화면에 안 보이는 부분은 받지 않는다)
 *   auto=format: 브라우저가 지원하면 WebP/AVIF 로 준다 (JPEG 보다 25~50% 작다)
 *   q          : 품질 (기본 80. 작은 카드에서는 70 도 눈으로 차이가 없다)
 *
 * 예전 주소는 w=1080, fm=jpg 로 고정이라, 190px 짜리 카드에 1080px JPEG 를 받고 있었다.
 */

const isUnsplash = (url: string) => url.startsWith('https://images.unsplash.com/');

/** 가로 width px, 세로는 ratio(가로/세로) 비율로 자른 Unsplash 주소. Unsplash 주소가 아니면 그대로 돌려준다. */
export function unsplashUrl(url: string, width: number, ratio = 4 / 3, quality = 70): string {
  if (!isUnsplash(url)) return url;
  const u = new URL(url);
  // fm 이 있으면 auto=format 보다 우선해서 항상 JPEG 가 온다. 그래서 지운다.
  u.searchParams.delete('fm');
  u.searchParams.set('auto', 'format');
  u.searchParams.set('fit', 'crop');
  u.searchParams.set('w', String(width));
  u.searchParams.set('h', String(Math.round(width / ratio)));
  u.searchParams.set('q', String(quality));
  return u.toString();
}

/** <img srcSet> 용. 브라우저가 화면 폭과 픽셀 밀도(DPR)에 맞는 크기를 골라 받는다. */
export function unsplashSrcSet(url: string, widths: number[], ratio = 4 / 3): string | undefined {
  if (!isUnsplash(url)) return undefined;
  return widths.map((w) => `${unsplashUrl(url, w, ratio)} ${w}w`).join(', ');
}
