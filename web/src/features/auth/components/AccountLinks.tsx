'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { restoreWebSession } from '@/lib/auth/webSession';
import { useWebSession } from '@/lib/auth/webSessionStore';

export function AccountLinks() {
  const signedIn = useWebSession((state) => Boolean(state.accessToken));
  const restoring = useWebSession((state) => state.restoring);
  const restoreError = useWebSession((state) => state.restoreError);

  useEffect(() => {
    void restoreWebSession();
  }, []);

  if (restoring) return <div className="home-auth-skeleton" aria-label="로그인 상태 확인 중" />;
  if (signedIn)
    return <p role="status">로그인되었습니다. 면접 연습을 이어서 시작할 수 있습니다.</p>;
  return (
    <>
      {restoreError && (
        <p role="alert">
          {restoreError}{' '}
          <button type="button" onClick={() => void restoreWebSession()}>
            다시 시도
          </button>
        </p>
      )}
      <nav className="home-links" aria-label="계정">
        <Link href="/login">로그인</Link>
        <Link href="/signup">회원가입</Link>
      </nav>
    </>
  );
}
