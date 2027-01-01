'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { logoutWeb, restoreWebSession } from '@/lib/auth/webSession';
import { useWebSession } from '@/lib/auth/webSessionStore';
import { useProfileReadiness } from '../useProfileReadiness';

export function AccountLinks() {
  const reduceMotion = useReducedMotion();
  const signedIn = useWebSession((state) => Boolean(state.accessToken));
  const revision = useWebSession((state) => state.revision);
  const restoring = useWebSession((state) => state.restoring);
  const restoreError = useWebSession((state) => state.restoreError);
  const profile = useProfileReadiness(signedIn, revision);

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError(false);
    try {
      await logoutWeb();
    } catch {
      setLogoutError(true);
    } finally {
      setLoggingOut(false);
    }
  }

  useEffect(() => {
    void restoreWebSession();
  }, []);

  const logoutControl = (
    <>
      {logoutError && <p role="alert">로그아웃하지 못했습니다. 다시 시도해 주세요.</p>}
      <button
        className="home-logout"
        type="button"
        disabled={loggingOut}
        onClick={() => void handleLogout()}
      >
        {loggingOut ? '로그아웃 중…' : '로그아웃'}
      </button>
    </>
  );

  if (restoring) return <div className="home-auth-skeleton" aria-label="로그인 상태 확인 중" />;
  if (signedIn) {
    const profileFailed = profile.status === 'error' || profile.status === 'timeout';
    const message =
      profile.status === 'ready'
        ? '로그인되었습니다. 면접 연습을 이어서 시작할 수 있습니다.'
        : profile.status === 'timeout'
          ? '프로필 준비에 시간이 걸리고 있습니다.'
          : profile.status === 'error'
            ? '프로필 상태를 확인하지 못했습니다.'
            : profile.status === 'pending'
              ? '프로필을 준비 중입니다.'
              : '프로필 상태를 확인 중입니다.';
    return (
      <div>
        <p role={profileFailed ? 'alert' : 'status'}>
          {message}{' '}
          {profileFailed && (
            <button type="button" onClick={profile.retry}>
              다시 시도
            </button>
          )}
        </p>
        {logoutControl}
      </div>
    );
  }
  return (
    <>
      {restoreError && (
        <div>
          <p role="alert">
            {restoreError}{' '}
            <button type="button" onClick={() => void restoreWebSession()}>
              다시 시도
            </button>
          </p>
          {logoutControl}
        </div>
      )}
      <motion.nav
        className="home-links"
        aria-label="계정"
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.16 }}
      >
        <Link href="/login">로그인</Link>
        <Link href="/signup">회원가입</Link>
      </motion.nav>
    </>
  );
}
