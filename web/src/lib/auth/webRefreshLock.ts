const SESSION_COOKIE_LOCK = 'careely.web.refresh';

export async function withWebSessionCookieLock<T>(operation: () => Promise<T>): Promise<T> {
  if (typeof navigator === 'undefined' || !navigator.locks?.request) {
    throw new Error('이 브라우저는 안전한 로그인 세션 처리를 지원하지 않습니다.');
  }
  return await navigator.locks.request(SESSION_COOKIE_LOCK, { mode: 'exclusive' }, operation);
}
