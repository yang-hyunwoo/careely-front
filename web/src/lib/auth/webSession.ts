import { apiRequest } from '../api/client';
import { ApiError } from '../api/apiResponse';
import type { LoginRequestDto, WebTokenDto } from './webSessionDto';
import { withWebSessionCookieLock } from './webRefreshLock';
import { useWebSession } from './webSessionStore';

const logoutStorageKey = 'careely.web.logout';
let observedLogout: string | null | undefined;
let logoutChannel: BroadcastChannel | undefined;
let latestSessionChange = 0;

function sessionTime(): number {
  return performance.timeOrigin + performance.now();
}

function readLogoutMarker(): string | null | undefined {
  try {
    return window.localStorage.getItem(logoutStorageKey);
  } catch {
    return undefined;
  }
}

function syncWebLogout(): void {
  if (typeof window === 'undefined') return;
  const marker = readLogoutMarker();
  if (observedLogout === undefined) {
    observedLogout = marker ?? null;
    window.addEventListener('storage', (event) => {
      if (event.key === logoutStorageKey) syncWebLogout();
    });
    if (typeof window.BroadcastChannel === 'function') {
      logoutChannel = new window.BroadcastChannel(logoutStorageKey);
      logoutChannel.onmessage = ({ data }) => {
        if (typeof data !== 'number' || !Number.isFinite(data) || data <= latestSessionChange) {
          return;
        }
        // Compare across tabs so a delayed fallback cannot invalidate a newer login.
        latestSessionChange = data;
        expireWebSession();
      };
    }
  } else if (marker && marker !== observedLogout) {
    observedLogout = marker;
    expireWebSession();
  }
}

function announceWebLogout(): void {
  if (typeof window === 'undefined') return;
  const marker = window.crypto.randomUUID();
  latestSessionChange = sessionTime();
  try {
    window.localStorage.setItem(logoutStorageKey, marker);
    observedLogout = marker;
  } catch {
    logoutChannel?.postMessage(latestSessionChange);
  }
}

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
  syncWebLogout();
  await withWebSessionCookieLock(async () => {
    syncWebLogout();
    const token = await apiRequest<WebTokenDto>('/api/auth/v1/web/login', {
      method: 'POST',
      headers: await csrfHeader(),
      body: JSON.stringify(request),
    });
    latestSessionChange = sessionTime();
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
  syncWebLogout();
  await withWebSessionCookieLock(async () => {
    const response = await fetch('/api/session/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'X-Careely-Logout': '1' },
    });
    if (!response.ok) throw new Error('로그아웃하지 못했습니다.');
    expireWebSession();
    announceWebLogout();
  });
}

export function restoreWebSession(): Promise<void> {
  syncWebLogout();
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
        if (currentRevision === useWebSession.getState().revision) {
          useWebSession.setState({ restoring: false });
        }
        restorePromise = null;
      });
  }
  return restorePromise;
}

export function refreshWeb(): Promise<string> {
  syncWebLogout();
  if (useWebSession.getState().expired) return Promise.reject(new Error('다시 로그인해 주세요.'));
  if (!refreshPromise) {
    const currentRevision = useWebSession.getState().revision;
    refreshPromise = withWebSessionCookieLock(async () => {
      syncWebLogout();
      if (currentRevision !== useWebSession.getState().revision) {
        throw new Error('인증 상태가 변경됐습니다.');
      }
      try {
        const token = await apiRequest<WebTokenDto>('/api/auth/v1/web/refresh', {
          method: 'POST',
          headers: await csrfHeader(),
        });
        syncWebLogout();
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
  syncWebLogout();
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
  syncWebLogout();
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
    syncWebLogout();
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
      syncWebLogout();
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
