'use client';

import Link from 'next/link';
import { type ReactNode, useEffect } from 'react';
import { restoreWebSession } from '@/lib/auth/webSession';
import { useWebSession } from '@/lib/auth/webSessionStore';
import { useProfileReadiness } from '../useProfileReadiness';

export function AccountLinks({ children }: { children: ReactNode }) {
  const signedIn = useWebSession((state) => Boolean(state.accessToken));
  const revision = useWebSession((state) => state.revision);
  const restoring = useWebSession((state) => state.restoring);
  const restoreError = useWebSession((state) => state.restoreError);
  const profile = useProfileReadiness(signedIn, revision);

  useEffect(() => {
    void restoreWebSession();
  }, []);

  if (restoring) return <div className="home-auth-skeleton" aria-label="로그인 상태 확인 중" />;
  if (signedIn && (profile.status === 'error' || profile.status === 'timeout'))
    return (
      <p role="alert">
        {profile.status === 'timeout'
          ? '프로필 준비에 시간이 걸리고 있습니다.'
          : '프로필 상태를 확인하지 못했습니다.'}{' '}
        <button type="button" onClick={profile.retry}>
          다시 시도
        </button>
      </p>
    );
  if (signedIn && profile.status !== 'ready')
    return (
      <p role="status">
        {profile.status === 'pending' ? '프로필을 준비 중입니다.' : '프로필 상태를 확인 중입니다.'}
      </p>
    );
  if (signedIn)
    return (
      <>
        {children}
        <p role="status">로그인되었습니다. 면접 연습을 이어서 시작할 수 있습니다.</p>
      </>
    );
  return (
    <>
      {children}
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
