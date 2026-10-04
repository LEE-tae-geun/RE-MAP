/**
 * 백엔드(Spring Boot) 호출을 담당하는 공통 클라이언트.
 *
 * 개발 중에는 vite.config.ts 의 proxy 설정을 통해 /api 요청이
 * http://localhost:8080 으로 전달되므로 CORS 를 신경쓰지 않아도 된다.
 * 다른 주소를 쓰려면 .env 파일에 VITE_API_BASE_URL 을 지정한다.
 */

// tsconfig 가 없는 프로젝트라 import.meta.env 타입이 없어 안전하게 접근한다.
const API_BASE_URL: string =
  (import.meta as any).env?.VITE_API_BASE_URL ?? '/api';

const TOKEN_STORAGE_KEY = 'remap.accessToken';

/** fetch 를 쓰지 않는 요청(업로드 진행률이 필요한 XMLHttpRequest 등)에서 같은 기본 주소를 쓰기 위한 함수 */
export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

export interface ApiFieldError {
  field: string;
  message: string;
}

/** 백엔드 GlobalExceptionHandler 가 내려주는 에러 응답 형식. */
interface ApiErrorBody {
  status: number;
  code: string;
  message: string;
  errors?: ApiFieldError[];
  timestamp: string;
}

/** 서버가 내려준 에러를 그대로 담아두는 예외. 화면에서 message 를 바로 보여줄 수 있다. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fieldErrors: ApiFieldError[];

  constructor(status: number, code: string, message: string, fieldErrors: ApiFieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

/* ------------------------------------------------------------------ */
/* Access Token 보관                                                    */
/* ------------------------------------------------------------------ */

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token === null) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } else {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // 사생활 보호 모드 등에서 localStorage 가 막혀 있어도 앱은 계속 동작해야 한다.
  }
}

/* ------------------------------------------------------------------ */
/* 요청                                                                 */
/* ------------------------------------------------------------------ */

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** true 면 Authorization 헤더에 저장된 토큰을 실어 보낸다. */
  auth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = false } = options;

  const headers: Record<string, string> = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // 서버가 꺼져 있거나 네트워크가 끊긴 경우
    throw new ApiError(0, 'NETWORK_ERROR', '서버에 연결할 수 없습니다. 백엔드가 실행 중인지 확인해주세요.');
  }

  // 본문이 없는 응답(204 등) 처리
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const error = (data ?? {}) as Partial<ApiErrorBody>;
    throw new ApiError(
      response.status,
      error.code ?? 'UNKNOWN',
      error.message ?? '알 수 없는 오류가 발생했습니다.',
      error.errors ?? [],
    );
  }

  return data as T;
}
