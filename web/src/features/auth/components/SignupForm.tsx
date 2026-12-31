'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { registerAccount } from '../api/signupApi';
import { AuthField } from './AuthField';
import styles from './auth.module.css';

export function SignupForm() {
  const [email, setEmail] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const normalizedNickname = nickname.trim();
    if (normalizedNickname.length < 2 || normalizedNickname.length > 20) {
      setError('닉네임은 2~20자로 입력해 주세요.');
      return;
    }
    if (password.length < 8 || password.length > 128 || password !== confirmation) {
      setError('비밀번호는 8~128자로 입력하고 확인 값과 일치시켜 주세요.');
      return;
    }
    if (!ageConfirmed) {
      setError('만 14세 이상인지 확인해 주세요.');
      return;
    }
    setError('');
    setPending(true);
    try {
      await registerAccount({
        email: email.trim(),
        nickname: normalizedNickname,
        password,
        passwordConfirmation: confirmation,
        consents: [],
      });
      setCreated(true);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : '가입 요청에 실패했습니다. 다시 시도해 주세요.',
      );
    } finally {
      setPending(false);
    }
  }

  if (created) {
    return (
      <p className={styles.notice} role="status">
        가입 요청이 접수되었습니다. <Link href="/login">로그인하기</Link>
      </p>
    );
  }

  return (
    <>
      <form className={styles.form} onSubmit={submit}>
        <AuthField
          label="이메일"
          name="email"
          type="email"
          placeholder="이메일을 입력하세요"
          autoComplete="email"
          value={email}
          onChange={setEmail}
        />
        <AuthField
          label="닉네임 (필수)"
          name="nickname"
          type="text"
          placeholder="닉네임을 입력하세요"
          autoComplete="nickname"
          value={nickname}
          onChange={setNickname}
        />
        <AuthField
          label="비밀번호"
          name="password"
          type="password"
          placeholder="비밀번호를 입력하세요"
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
        />
        <AuthField
          label="비밀번호 확인"
          name="passwordConfirmation"
          type="password"
          placeholder="비밀번호를 다시 입력하세요"
          autoComplete="new-password"
          value={confirmation}
          onChange={setConfirmation}
        />
        <div className={styles.agreements} aria-label="가입 동의 항목">
          <label>
            <input
              type="checkbox"
              checked={ageConfirmed}
              onChange={(event) => setAgeConfirmed(event.target.checked)}
            />{' '}
            만 14세 이상입니다 (필수)
          </label>
          <p>이용약관·개인정보처리방침 문서와 버전은 관리자 작업 후 제공될 예정입니다.</p>
        </div>
        <p className={styles.notice}>
          현재 필수 약관 버전이 없어 가입 요청은 서버에서 거절될 수 있습니다. 서버의 응답을 아래에
          표시합니다.
        </p>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button className={styles.primary} type="submit" disabled={pending}>
          {pending ? '요청 중...' : '가입 요청하기'}
        </button>
      </form>
      <p className={styles.footer}>
        이미 계정이 있나요?<Link href="/login">로그인</Link>
      </p>
    </>
  );
}
