/**
 * 회원가입 / 로그인 / 내 정보 조회 API.
 *
 * 백엔드 DTO 와 필드명을 그대로 맞춘다.
 * 주의: 회원가입과 내 정보는 snake_case(user_name), 로그인 응답은 camelCase(userName)로
 * 표기가 다르다. 백엔드 명세가 그렇게 정의되어 있어 여기서도 그대로 따른다.
 */

import { apiRequest } from './client';

/* ------------------------------ 회원가입 ------------------------------ */

export interface SignupParams {
  user_name: string;
  email: string;
  password: string;
  password_confirm: string;
}

export interface SignupResult {
  id: number;
  email: string;
  user_name: string;
  created_at: string;
}

export function signup(params: SignupParams): Promise<SignupResult> {
  return apiRequest<SignupResult>('/users/signup', {
    method: 'POST',
    body: params,
  });
}

/* ------------------------------- 로그인 ------------------------------- */

export interface LoginParams {
  email: string;
  password: string;
}

export interface LoginResult {
  accessToken: string;
  userId: number;
  userName: string;
}

export function login(params: LoginParams): Promise<LoginResult> {
  return apiRequest<LoginResult>('/users/login', {
    method: 'POST',
    body: params,
  });
}

/* ----------------------------- 내 정보 조회 ---------------------------- */

export interface MyInfo {
  id: number;
  email: string;
  user_name: string;
  profile_image: string | null;
  created_at: string;
}

/** 로그인이 필요한 API. 저장된 토큰을 자동으로 실어 보낸다. */
export function getMyInfo(): Promise<MyInfo> {
  return apiRequest<MyInfo>('/users/me', { auth: true });
}

/* ----------------------------- 프로필 수정 ----------------------------- */

export interface ProfileUpdateParams {
  user_name: string;
  /** POST /api/uploads 로 올린 사진 주소. 빈 문자열이면 사진을 지운다. */
  profile_image: string;
}

export function updateProfile(params: ProfileUpdateParams): Promise<MyInfo> {
  return apiRequest<MyInfo>('/users/me', { method: 'PATCH', body: params, auth: true });
}

export interface PasswordChangeParams {
  current_password: string;
  new_password: string;
  new_password_confirm: string;
}

export function changePassword(params: PasswordChangeParams): Promise<void> {
  return apiRequest<void>('/users/me/password', { method: 'PUT', body: params, auth: true });
}
