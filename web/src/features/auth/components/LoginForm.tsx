'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { loginWeb } from '@/lib/auth/webSession';
import { AuthField } from './AuthField';
import styles from './auth.module.css';

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError('');
    setPending(true);
    try {
      await loginWeb({ email: email.trim(), password });
      router.replace('/');
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : '로그인에 실패했습니다. 다시 시도해 주세요.',
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form className={styles.form} onSubmit={submit}>
        <AuthField
          label="이메일"
          name="email"
          type="email"
          placeholder="이메일을 입력해주세요"
          autoComplete="email"
          value={email}
          onChange={setEmail}
        />
        <AuthField
          label="비밀번호"
          name="password"
          type="password"
          placeholder="비밀번호를 입력해주세요"
          autoComplete="current-password"
          allowReveal
          value={password}
          onChange={setPassword}
        />
        <label className={styles.rememberLogin}>
          <input type="checkbox" disabled />
          로그인 상태 유지
        </label>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button className={styles.primary} type="submit" disabled={pending}>
          {pending ? '로그인 중...' : '로그인'}
        </button>
      </form>
      <nav className={styles.loginLinks} aria-label="계정 메뉴">
        <button type="button" disabled>
          아이디 찾기
        </button>
        <button type="button" disabled>
          비밀번호 찾기
        </button>
        <Link href="/signup">회원가입</Link>
      </nav>
    </>
  );
}
