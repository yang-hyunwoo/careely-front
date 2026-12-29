import { apiRequest } from '../api/client';
import { ApiError } from '../api/apiResponse';
import type { LoginRequestDto, WebTokenDto } from './webSessionDto';
import { withWebRefreshLock } from './webRefreshLock';

let accessToken: string | null = null;
let refreshPromise: Promise<string> | null = null;
let revision = 0;
let sessionExpired = false;

async function csrfHeader(): Promise<Record<string, string>> {
  const csrf = await apiRequest<{ token: string; headerName: string }>('/api/auth/csrf');
  if (csrf.headerName !== 'X-XSRF-TOKEN' || !csrf.token) {
    throw new Error('보안 정보를 확인하지 못했습니다. 다시 시도해 주세요.');
  }
  return { [csrf.headerName]: csrf.token };
}

export async function loginWeb(request: LoginRequestDto): Promise<void> {
  const token = await apiRequest<WebTokenDto>('/api/auth/web/login', {
    method: 'POST',
    headers: await csrfHeader(),
    body: JSON.stringify(request),
  });
  accessToken = token.accessToken;
  sessionExpired = false;
  revision++;
}

export function refreshWeb(): Promise<string> {
  if (sessionExpired) return Promise.reject(new Error('다시 로그인해 주세요.'));
  if (!refreshPromise) {
    const currentRevision = revision;
    refreshPromise = withWebRefreshLock(async () => {
      try {
        const token = await apiRequest<WebTokenDto>('/api/auth/web/refresh', {
          method: 'POST',
          headers: await csrfHeader(),
        });
        if (currentRevision !== revision) throw new Error('인증 상태가 변경됐습니다.');
        accessToken = token.accessToken;
        return token.accessToken;
      } catch (error) {
        if (error instanceof ApiError && error.status === 401 && currentRevision === revision) {
          expireWebSession();
        }
        throw error;
      }
    }).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export function getWebAccessToken(): string | null {
  return accessToken;
}

// An invalid server session only clears client state. This is not a logout API.
function expireWebSession(): void {
  revision++;
  accessToken = null;
  sessionExpired = true;
}

export async function authenticatedWebRequest<T>(
  path: `/api/${string}`,
  options: RequestInit = {},
): Promise<T> {
  const currentRevision = revision;
  const token = accessToken ?? (await refreshWeb());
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
      const nextToken = accessToken && accessToken !== token ? accessToken : await refreshWeb();
      const result = await request(nextToken);
      if (revision !== currentRevision) throw new Error('인증 상태가 변경됐습니다.');
      return result;
    } catch (retryError) {
      if (retryError instanceof ApiError && retryError.status === 401 && !sessionExpired) {
        expireWebSession();
      }
      throw retryError;
    }
  }
}
