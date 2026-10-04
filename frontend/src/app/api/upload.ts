/**
 * 사진/동영상 업로드.
 *
 * 동영상은 수십 MB 라 올라가는 정도를 보여줘야 해서 fetch 대신 XMLHttpRequest 를 쓴다.
 * (fetch 는 업로드 진행률을 알 수 없다)
 */

import { ApiError, apiUrl, getStoredToken } from './client';

export interface UploadResult {
  /** 이 서버 기준 파일 주소. 게시글 블록에 그대로 넣는다. */
  url: string;
  type: 'IMAGE' | 'VIDEO';
  size: number;
}

export const MAX_IMAGE_MB = 10;
export const MAX_VIDEO_MB = 100;

/**
 * 파일 하나를 올린다.
 *
 * @param onProgress 0~100 사이 값으로 진행률을 알려준다.
 */
export function uploadFile(file: File, onProgress?: (percent: number) => void): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', apiUrl('/uploads'));

    const token = getStoredToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };

    xhr.onload = () => {
      let body: any = null;
      try {
        body = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        body = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body as UploadResult);
      } else {
        reject(
          new ApiError(
            xhr.status,
            body?.code ?? 'UNKNOWN',
            body?.message ?? '파일을 올리지 못했습니다.',
          ),
        );
      }
    };

    xhr.onerror = () =>
      reject(new ApiError(0, 'NETWORK_ERROR', '서버에 연결할 수 없습니다. 백엔드가 실행 중인지 확인해주세요.'));

    const form = new FormData();
    form.append('file', file);
    xhr.send(form);
  });
}
