import { apiRequest } from '../api/client';
import { ApiError } from '../api/apiResponse';
import { tokenStorage } from './tokenStorage';
import type { AppTokenDto, LoginRequestDto } from './appSessionDto';
import { useAppSession } from './appSessionStore';

let refreshPromise: Promise<string> | null = null;
let restorePromise: Promise<void> | null = null;
class MissingRefreshTokenError extends Error {}

export async function loginApp(request: LoginRequestDto): Promise<void> {
  const tokens = await apiRequest<AppTokenDto>('/api/auth/v1/app/login', {
    method: 'POST',
    body: JSON.stringify(request),
  });
  useAppSession.setState((state) => ({ revision: state.revision + 1, accessToken: null }));
  const currentRevision = useAppSession.getState().revision;
  await tokenStorage.setRefreshToken(tokens.refreshToken);
  if (useAppSession.getState().revision === currentRevision) {
    useAppSession.setState({
      accessToken: tokens.accessToken,
      restoring: false,
      restoreError: null,
    });
  }
}

export function restoreAppSession(): Promise<void> {
  if (useAppSession.getState().accessToken) {
    useAppSession.setState({ restoring: false, restoreError: null });
    return Promise.resolve();
  }
  if (!restorePromise) {
    const currentRevision = useAppSession.getState().revision;
    useAppSession.setState({ restoring: true, restoreError: null });
    restorePromise = refreshApp()
      .then(() => undefined)
      .catch((error: unknown) => {
        if (currentRevision !== useAppSession.getState().revision) return;
        if (error instanceof MissingRefreshTokenError) return;
        useAppSession.setState({
          restoreError: error instanceof Error ? error.message : '세션을 확인하지 못했습니다.',
        });
      })
      .finally(() => {
        useAppSession.setState({ restoring: false });
        restorePromise = null;
      });
  }
  return restorePromise;
}

export function refreshApp(): Promise<string> {
  if (!refreshPromise) {
    const currentRevision = useAppSession.getState().revision;
    refreshPromise = (async () => {
      const refreshToken = await tokenStorage.getRefreshToken();
      if (useAppSession.getState().revision !== currentRevision)
        throw new Error('인증 상태가 변경됐습니다.');
      if (!refreshToken) throw new MissingRefreshTokenError('로그인이 필요합니다.');
      const tokens = await apiRequest<AppTokenDto>('/api/auth/v1/app/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
      }).catch(async (error: unknown) => {
        if (
          error instanceof ApiError &&
          error.status === 401 &&
          useAppSession.getState().revision === currentRevision
        ) {
          await clearAppSession();
        }
        throw error;
      });
      if (useAppSession.getState().revision !== currentRevision)
        throw new Error('인증 상태가 변경됐습니다.');
      await tokenStorage.setRefreshToken(tokens.refreshToken);
      if (useAppSession.getState().revision !== currentRevision)
        throw new Error('인증 상태가 변경됐습니다.');
      useAppSession.setState({ accessToken: tokens.accessToken });
      return tokens.accessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export function getAppAccessToken(): string | null {
  return useAppSession.getState().accessToken;
}

export async function logoutApp(): Promise<void> {
  const revision = useAppSession.getState().revision + 1;
  useAppSession.setState({ revision });
  await tokenStorage.deleteRefreshToken();
  if (useAppSession.getState().revision === revision) {
    useAppSession.setState({ accessToken: null, restoring: false, restoreError: null });
  }
}

export async function clearAppSession(): Promise<void> {
  useAppSession.setState((state) => ({
    revision: state.revision + 1,
    accessToken: null,
    restoring: false,
    restoreError: null,
  }));
  await tokenStorage.deleteRefreshToken();
}

export async function authenticatedAppRequest<T>(
  path: `/api/${string}`,
  options: RequestInit = {},
): Promise<T> {
  const currentRevision = useAppSession.getState().revision;
  const token = useAppSession.getState().accessToken ?? (await refreshApp());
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
    if (useAppSession.getState().revision !== currentRevision)
      throw new Error('인증 상태가 변경됐습니다.');
    return result;
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    if (useAppSession.getState().revision !== currentRevision)
      throw new Error('인증 상태가 변경됐습니다.');
    try {
      const latestToken = useAppSession.getState().accessToken;
      const nextToken = latestToken && latestToken !== token ? latestToken : await refreshApp();
      const result = await request(nextToken);
      if (useAppSession.getState().revision !== currentRevision)
        throw new Error('인증 상태가 변경됐습니다.');
      return result;
    } catch (retryError) {
      if (
        retryError instanceof ApiError &&
        retryError.status === 401 &&
        useAppSession.getState().revision === currentRevision
      ) {
        await clearAppSession();
      }
      throw retryError;
    }
  }
}
