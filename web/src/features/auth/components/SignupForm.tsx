'use client';

import Link from 'next/link';
import { TermsLinks } from '@/features/terms/TermsLinks';
import { useState, type FormEvent } from 'react';
import { registerAccount } from '../api/signupApi';
import { ApiError } from '../../../lib/api/apiResponse';
import { ConsentDocument } from './ConsentDocument';
import { consentTitles, useRegistrationConsents } from './useRegistrationConsents';
import { AuthField } from './AuthField';
import styles from './auth.module.css';

export function SignupForm() {
  const [email, setEmail] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const agreements = useRegistrationConsents();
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
    const consents = agreements.getAcceptedConsents();
    if (!consents) {
      setError('가입에 필요한 모든 항목을 확인하고 동의해 주세요.');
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
        consents,
      });
      setCreated(true);
    } catch (cause) {
      if (cause instanceof ApiError && cause.code === 'CONSENT_VERSION_CHANGED') {
        agreements.reload();
      }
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
          {agreements.loadError ? (
            <p role="alert">
              {agreements.loadError}{' '}
              <button type="button" onClick={agreements.reload}>
                다시 불러오기
              </button>
            </p>
          ) : agreements.documents.length === 0 ? (
            <p role="status">약관을 불러오는 중입니다.</p>
          ) : (
            agreements.documents.map(({ type, version, body, bodyHtml }) => (
              <div key={type}>
                {type !== 'AGE_14_CONFIRMATION' && (
                  <details open>
                    <summary>
                      {consentTitles[type]} ({version})
                    </summary>
                    <ConsentDocument title={consentTitles[type]} body={body} bodyHtml={bodyHtml} />
                  </details>
                )}
                <label>
                  <input
                    type="checkbox"
                    checked={agreements.checked[type] ?? false}
                    onChange={() => agreements.toggle(type)}
                  />{' '}
                  {type === 'AGE_14_CONFIRMATION'
                    ? consentTitles[type]
                    : `${consentTitles[type]}에 동의합니다`}{' '}
                  (필수)
                </label>
              </div>
            ))
          )}
          <TermsLinks openInNewTab />
        </div>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button
          className={styles.primary}
          type="submit"
          disabled={pending || agreements.documents.length === 0}
        >
          {pending ? '요청 중…' : '회원가입'}
        </button>
      </form>
      <p className={styles.footer}>
        이미 계정이 있으신가요?<Link href="/login">로그인</Link>
      </p>
    </>
  );
}
