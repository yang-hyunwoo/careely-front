const REFRESH_LOCK = 'careely.web.refresh';

export async function withWebRefreshLock<T>(refresh: () => Promise<T>): Promise<T> {
  if (typeof navigator === 'undefined' || !navigator.locks?.request) {
    throw new Error('이 브라우저는 안전한 로그인 세션 재발급을 지원하지 않습니다.');
  }
  return await navigator.locks.request(REFRESH_LOCK, { mode: 'exclusive' }, refresh);
}
