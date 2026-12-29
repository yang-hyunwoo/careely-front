'use client';

import Link from 'next/link';
import { useState } from 'react';
import { getWebAccessToken } from '@/lib/auth/webSession';

export function AccountLinks() {
  const [signedIn] = useState(() => Boolean(getWebAccessToken()));
  if (signedIn)
    return <p role="status">로그인되었습니다. 면접 연습을 이어서 시작할 수 있습니다.</p>;
  return (
    <nav className="home-links" aria-label="계정">
      <Link href="/login">로그인</Link>
      <Link href="/signup">회원가입</Link>
    </nav>
  );
}
