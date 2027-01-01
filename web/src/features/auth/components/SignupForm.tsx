'use client';

import Link from 'next/link';
import { Fragment, useRef, useState, type FormEvent } from 'react';
import { registerAccount } from '../api/signupApi';
import { ApiError } from '../../../lib/api/apiResponse';
import { SignupComplete } from './SignupComplete';
import { SignupConsentRow } from './SignupConsentRow';
import {
  consentTitles,
  publishedTermTitles,
  useRegistrationConsents,
} from './useRegistrationConsents';
import { AuthField } from './AuthField';
import { SignupPasswordChecklist } from './SignupPasswordChecklist';
import { getSignupPasswordRules, signupPasswordMaxLength } from './signupPasswordRules';
import styles from './auth.module.css';

const signupEmailPattern = '[^\\s@]+@[^\\s@]+\\.[^\\s@]+';

type SignupField = 'email' | 'nickname' | 'password' | 'passwordConfirmation';

export function SignupForm() {
  const [email, setEmail] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const agreements = useRegistrationConsents();
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState<{ field: SignupField; message: string } | null>(
    null,
  );
  const [agreementError, setAgreementError] = useState('');
  const [created, setCreated] = useState(false);
  const firstUncheckedConsent = agreements.documents.find(({ type }) => !agreements.checked[type]);
  const canSubmit =
    Boolean(email.trim() && nickname.trim() && password.trim() && confirmation.trim()) &&
    agreements.documents.length > 0 &&
    !firstUncheckedConsent;
  const passwordLengthError =
    password.length > signupPasswordMaxLength
      ? '비밀번호는 128자 이하로 입력해 주세요.'
      : undefined;
  const confirmationLengthError =
    confirmation.length > signupPasswordMaxLength
      ? '비밀번호 확인은 128자 이하로 입력해 주세요.'
      : undefined;
  const passwordRules = getSignupPasswordRules(password);
  const passwordsMatch = password === confirmation;

  function clearFieldError(field: SignupField) {
    setFieldError((current) => (current?.field === field ? null : current));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setError('');
    setAgreementError('');
    setFieldError(null);
    const fields = event.currentTarget.elements;

    function showFieldError(name: SignupField, message: string) {
      setFieldError({ field: name, message });
      const input = fields.namedItem(name);
      if (input instanceof HTMLInputElement) input.focus();
    }

    const emailInput = fields.namedItem('email');
    if (emailInput instanceof HTMLInputElement && !emailInput.validity.valid) {
      showFieldError('email', '올바른 이메일을 입력해 주세요.');
      return;
    }
    const normalizedNickname = nickname.trim();
    if (normalizedNickname.length < 2 || normalizedNickname.length > 20) {
      showFieldError('nickname', '닉네임은 2~20자로 입력해 주세요.');
      return;
    }
    if (passwordRules.some(({ met }) => !met)) {
      showFieldError(
        'password',
        passwordLengthError ??
          '비밀번호는 8~128자로 입력하고 영문, 숫자, 특수문자를 모두 포함해 주세요.',
      );
      return;
    }
    if (confirmationLengthError || !passwordsMatch) {
      showFieldError(
        'passwordConfirmation',
        confirmationLengthError ?? '비밀번호가 일치하지 않습니다.',
      );
      return;
    }
    const consents = agreements.getAcceptedConsents();
    if (!consents) {
      setAgreementError('가입에 필요한 모든 항목을 확인하고 동의해 주세요.');
      return;
    }
    submitting.current = true;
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
      submitting.current = false;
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

  if (created) return <SignupComplete />;

  return (
    <>
      <form className={`${styles.form} ${styles.signupForm}`} onSubmit={submit} noValidate>
        <AuthField
          label="이메일"
          showRequiredMark
          name="email"
          type="email"
          placeholder="이메일을 입력해주세요"
          autoComplete="email"
          maxLength={254}
          pattern={signupEmailPattern}
          value={email}
          error={fieldError?.field === 'email' ? fieldError.message : undefined}
          onChange={(value) => {
            setEmail(value);
            clearFieldError('email');
          }}
        />
        <AuthField
          label="닉네임"
          showRequiredMark
          name="nickname"
          type="text"
          placeholder="닉네임을 입력해주세요"
          autoComplete="nickname"
          description={<span className={styles.fieldHint}>2~20자로 입력해주세요.</span>}
          maxLength={20}
          value={nickname}
          error={fieldError?.field === 'nickname' ? fieldError.message : undefined}
          onChange={(value) => {
            setNickname(value);
            clearFieldError('nickname');
          }}
        />
        <AuthField
          label="비밀번호"
          showRequiredMark
          name="password"
          type="password"
          allowReveal
          placeholder="비밀번호를 입력해주세요"
          autoComplete="new-password"
          value={password}
          error={
            passwordLengthError ??
            (fieldError?.field === 'password' ? fieldError.message : undefined)
          }
          onChange={(value) => {
            setPassword(value);
            clearFieldError('password');
            clearFieldError('passwordConfirmation');
          }}
          description={<SignupPasswordChecklist rules={passwordRules} />}
        />
        <AuthField
          label="비밀번호 확인"
          showRequiredMark
          name="passwordConfirmation"
          type="password"
          allowReveal
          placeholder="비밀번호를 다시 입력해주세요"
          autoComplete="new-password"
          value={confirmation}
          error={
            confirmationLengthError ??
            (fieldError?.field === 'passwordConfirmation' ? fieldError.message : undefined)
          }
          onChange={(value) => {
            setConfirmation(value);
            clearFieldError('passwordConfirmation');
          }}
          description={
            !confirmationLengthError &&
            fieldError?.field !== 'passwordConfirmation' && (
              <div
                aria-live="polite"
                className={passwordsMatch ? styles.passwordMatch : styles.passwordMismatch}
              >
                {confirmation &&
                  (passwordsMatch ? '비밀번호가 일치합니다.' : '비밀번호가 일치하지 않습니다.')}
              </div>
            )
          }
        />
        <section className={styles.agreements} aria-labelledby="signup-agreements">
          <h2 id="signup-agreements">가입 약관</h2>

          {agreements.loadError ? (
            <div className={styles.agreementRetry}>
              <p role="alert">
                {agreements.publishedTerms.length > 0
                  ? '게시된 약관은 확인할 수 있습니다. 회원가입은 지금 진행할 수 없습니다.'
                  : agreements.loadError}
              </p>
              <button type="button" onClick={agreements.reload}>
                다시 불러오기
              </button>
            </div>
          ) : agreements.documents.length === 0 ? (
            <p role="status">약관을 불러오는 중입니다.</p>
          ) : (
            agreements.documents.map(({ type, version, body, bodyHtml }) => (
              <Fragment key={`${type}:${version}`}>
                <SignupConsentRow
                  label={
                    type === 'AGE_14_CONFIRMATION'
                      ? `${consentTitles[type]} (필수)`
                      : `[필수] ${consentTitles[type]}에 동의합니다`
                  }
                  title={consentTitles[type]}
                  checked={agreements.checked[type] ?? false}
                  onChange={() => agreements.toggle(type)}
                  document={type === 'AGE_14_CONFIRMATION' ? undefined : { body, bodyHtml }}
                />
                {type === 'AGE_14_CONFIRMATION' && (
                  <SignupConsentRow
                    title="필수 약관 전체 동의"
                    label="필수 약관 전체 동의"
                    checked={agreements.allTermsChecked}
                    mixed={agreements.someTermsChecked && !agreements.allTermsChecked}
                    onChange={agreements.toggleAllTerms}
                  />
                )}
              </Fragment>
            ))
          )}
          {agreements.publishedTerms.map(({ documentType, version, bodyHtml }) => (
            <SignupConsentRow
              key={`${documentType}:${version}`}
              label={`[필수] ${publishedTermTitles[documentType]} 확인`}
              title={publishedTermTitles[documentType]}
              checked={agreements.publishedChecked[documentType] ?? false}
              onChange={() => agreements.togglePublished(documentType)}
              document={{ body: '', bodyHtml }}
            />
          ))}
          {agreementError && (
            <p className={styles.error} role="alert">
              {agreementError}
            </p>
          )}
        </section>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button className={styles.primary} type="submit" disabled={pending || !canSubmit}>
          {pending ? '요청 중…' : '회원가입'}
        </button>
      </form>
      <p className={styles.footer}>
        이미 계정이 있으신가요?<Link href="/login">로그인</Link>
      </p>
    </>
  );
}
