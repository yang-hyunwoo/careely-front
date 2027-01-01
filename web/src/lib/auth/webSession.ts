import { apiRequest } from '../api/client';
import { ApiError } from '../api/apiResponse';
import type { LoginRequestDto, WebTokenDto } from './webSessionDto';
import { withWebSessionCookieLock } from './webRefreshLock';
import { useWebSession } from './webSessionStore';

let refreshPromise: Promise<string> | null = null;
let restorePromise: Promise<void> | null = null;

async function csrfHeader(): Promise<Record<string, string>> {
  const csrf = await apiRequest<{ token: string; headerName: string }>('/api/auth/v1/csrf');
  if (csrf.headerName !== 'X-XSRF-TOKEN' || !csrf.token) {
    throw new Error('보안 정보를 확인하지 못했습니다. 다시 시도해 주세요.');
  }
  return { [csrf.headerName]: csrf.token };
}

export async function loginWeb(request: LoginRequestDto): Promise<void> {
  await withWebSessionCookieLock(async () => {
    const token = await apiRequest<WebTokenDto>('/api/auth/v1/web/login', {
      method: 'POST',
      headers: await csrfHeader(),
      body: JSON.stringify(request),
    });
    useWebSession.setState((state) => ({
      accessToken: token.accessToken,
      expired: false,
      restoring: false,
      restoreError: null,
      revision: state.revision + 1,
    }));
  });
}

export async function logoutWeb(): Promise<void> {
  await withWebSessionCookieLock(async () => {
    const response = await fetch('/api/session/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-Careely-Logout': '1' },
    });
    if (!response.ok) throw new Error('로그아웃하지 못했습니다.');
    expireWebSession();
  });
}

export function restoreWebSession(): Promise<void> {
  if (useWebSession.getState().expired) return Promise.resolve();
  if (useWebSession.getState().accessToken) {
    useWebSession.setState({ restoring: false, restoreError: null });
    return Promise.resolve();
  }
  if (!restorePromise) {
    const currentRevision = useWebSession.getState().revision;
    useWebSession.setState({ restoring: true, restoreError: null });
    restorePromise = refreshWeb()
      .then(() => undefined)
      .catch((error: unknown) => {
        if (currentRevision !== useWebSession.getState().revision) return;
        if (error instanceof ApiError && error.status === 401) return;
        useWebSession.setState({
          restoreError: error instanceof Error ? error.message : '세션을 확인하지 못했습니다.',
        });
      })
      .finally(() => {
        useWebSession.setState({ restoring: false });
        restorePromise = null;
      });
  }
  return restorePromise;
}

export function refreshWeb(): Promise<string> {
  if (useWebSession.getState().expired) return Promise.reject(new Error('다시 로그인해 주세요.'));
  if (!refreshPromise) {
    const currentRevision = useWebSession.getState().revision;
    refreshPromise = withWebSessionCookieLock(async () => {
      if (currentRevision !== useWebSession.getState().revision) {
        throw new Error('인증 상태가 변경됐습니다.');
      }
      try {
        const token = await apiRequest<WebTokenDto>('/api/auth/v1/web/refresh', {
          method: 'POST',
          headers: await csrfHeader(),
        });
        if (currentRevision !== useWebSession.getState().revision) {
          throw new Error('인증 상태가 변경됐습니다.');
        }
        useWebSession.setState({ accessToken: token.accessToken });
        return token.accessToken;
      } catch (error) {
        if (
          error instanceof ApiError &&
          error.status === 401 &&
          currentRevision === useWebSession.getState().revision
        ) {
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
  return useWebSession.getState().accessToken;
}

// An invalid server session only clears client state. This is not a logout API.
function expireWebSession(): void {
  useWebSession.setState((state) => ({
    revision: state.revision + 1,
    accessToken: null,
    expired: true,
    restoring: false,
    restoreError: null,
  }));
}

export async function authenticatedWebRequest<T>(
  path: `/api/${string}`,
  options: RequestInit = {},
): Promise<T> {
  const currentRevision = useWebSession.getState().revision;
  const token = useWebSession.getState().accessToken ?? (await refreshWeb());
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
    if (useWebSession.getState().revision !== currentRevision)
      throw new Error('인증 상태가 변경됐습니다.');
    return result;
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    if (useWebSession.getState().revision !== currentRevision)
      throw new Error('인증 상태가 변경됐습니다.');
    try {
      const latestToken = useWebSession.getState().accessToken;
      const nextToken = latestToken && latestToken !== token ? latestToken : await refreshWeb();
      const result = await request(nextToken);
      if (useWebSession.getState().revision !== currentRevision)
        throw new Error('인증 상태가 변경됐습니다.');
      return result;
    } catch (retryError) {
      if (
        retryError instanceof ApiError &&
        retryError.status === 401 &&
        useWebSession.getState().revision === currentRevision
      ) {
        expireWebSession();
      }
      throw retryError;
    }
  }
}
