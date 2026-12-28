import { apiRequest } from '../api/client';
import { ApiError } from '../api/apiResponse';
import { tokenStorage } from './tokenStorage';
import type { AppTokenDto, LoginRequestDto } from './appSessionDto';

let accessToken: string | null = null;
let revision = 0;
let refreshPromise: Promise<string> | null = null;

export async function loginApp(request: LoginRequestDto): Promise<void> {
  const tokens = await apiRequest<AppTokenDto>('/api/auth/app/login', {
    method: 'POST',
    body: JSON.stringify(request),
  });
  const currentRevision = ++revision;
  accessToken = null;
  await tokenStorage.setRefreshToken(tokens.refreshToken);
  if (revision === currentRevision) accessToken = tokens.accessToken;
}

export function refreshApp(): Promise<string> {
  if (!refreshPromise) {
    const currentRevision = revision;
    refreshPromise = (async () => {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (!refreshToken) throw new Error('로그인이 필요합니다.');
      const tokens = await apiRequest<AppTokenDto>('/api/auth/app/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      });
      if (revision !== currentRevision) throw new Error('인증 상태가 변경됐습니다.');
      await tokenStorage.setRefreshToken(tokens.refreshToken);
      if (revision !== currentRevision) throw new Error('인증 상태가 변경됐습니다.');
      accessToken = tokens.accessToken;
      return tokens.accessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export function getAppAccessToken(): string | null {
  return accessToken;
}

export async function clearAppSession(): Promise<void> {
  revision++;
  accessToken = null;
  await tokenStorage.deleteRefreshToken();
}

export async function authenticatedAppRequest<T>(
  path: `/api/${string}`,
  options: RequestInit = {},
): Promise<T> {
  const currentRevision = revision;
  const token = accessToken ?? (await refreshApp());
  const request = (access: string) => {
    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${access}`);
    return apiRequest<T>(path, {
      ...options,
      headers,
    });
  };
  try {
    const result = await request(token);
    if (revision !== currentRevision) throw new Error('인증 상태가 변경됐습니다.');
    return result;
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    if (revision !== currentRevision) throw new Error('인증 상태가 변경됐습니다.');
    try {
      const nextToken = accessToken && accessToken !== token ? accessToken : await refreshApp();
      const result = await request(nextToken);
      if (revision !== currentRevision) throw new Error('인증 상태가 변경됐습니다.');
      return result;
    } catch (retryError) {
      if (retryError instanceof ApiError && retryError.status === 401) {
        await clearAppSession();
      }
      throw retryError;
    }
  }
}
