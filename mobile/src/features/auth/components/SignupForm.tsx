import { Fragment, useRef, useState, type ComponentRef } from 'react';
import { Link } from 'expo-router';
import { Pressable, Text, View, type TextInput } from 'react-native';
import { registerAccount } from '../api/signupApi';
import { ApiError } from '../../../lib/api/apiResponse';
import { SignupComplete } from './SignupComplete';
import { SignupConsentRow } from './SignupConsentRow';
import {
  consentTitles,
  publishedTermTitles,
  useRegistrationConsents,
} from './useRegistrationConsents';
import { AuthInput } from './AuthInput';
import { AuthError } from './AuthError';
import { PrimaryButton } from './PrimaryButton';
import { getSignupPasswordRules, signupPasswordMaxLength } from './signupPasswordRules';
import { authStyles as styles } from './authStyles';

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
  const emailInput = useRef<ComponentRef<typeof TextInput>>(null);
  const nicknameInput = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmationInput = useRef<ComponentRef<typeof TextInput>>(null);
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
  const passwordsMatch = confirmation.length > 0 && password === confirmation;

  function clearFieldError(field: SignupField) {
    setFieldError((current) => (current?.field === field ? null : current));
  }

  async function submit() {
    if (submitting.current) return;
    setError('');
    setAgreementError('');
    setFieldError(null);
    const normalizedEmail = email.trim();
    if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setFieldError({ field: 'email', message: '올바른 이메일을 입력해 주세요.' });
      emailInput.current?.focus();
      return;
    }
    const normalizedNickname = nickname.trim();
    if (normalizedNickname.length < 2 || normalizedNickname.length > 20) {
      setFieldError({ field: 'nickname', message: '닉네임은 2~20자로 입력해 주세요.' });
      nicknameInput.current?.focus();
      return;
    }
    if (!passwordRules.every(({ met }) => met)) {
      setFieldError({
        field: 'password',
        message:
          passwordLengthError ?? '비밀번호는 영문·숫자·특수문자를 포함해 8~128자로 입력해 주세요.',
      });
      passwordInput.current?.focus();
      return;
    }
    if (confirmationLengthError || !passwordsMatch) {
      setFieldError({
        field: 'passwordConfirmation',
        message: confirmationLengthError ?? '비밀번호와 비밀번호 확인이 일치하지 않습니다.',
      });
      confirmationInput.current?.focus();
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
        email: normalizedEmail,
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
    <View style={[styles.form, styles.signupForm]}>
      <AuthInput
        label="이메일"
        inputRef={emailInput}
        value={email}
        error={fieldError?.field === 'email' ? fieldError.message : undefined}
        onChangeText={(value) => {
          setEmail(value);
          clearFieldError('email');
        }}
        email
        required
        maxLength={254}
        placeholder="이메일을 입력해주세요"
      />
      <AuthInput
        label="닉네임"
        inputRef={nicknameInput}
        description={<Text style={styles.agreementHint}>2~20자로 입력해주세요.</Text>}
        required
        maxLength={20}
        value={nickname}
        error={fieldError?.field === 'nickname' ? fieldError.message : undefined}
        onChangeText={(value) => {
          setNickname(value);
          clearFieldError('nickname');
        }}
        placeholder="닉네임을 입력해주세요"
      />
      <AuthInput
        label="비밀번호"
        inputRef={passwordInput}
        value={password}
        error={
          passwordLengthError ?? (fieldError?.field === 'password' ? fieldError.message : undefined)
        }
        onChangeText={(value) => {
          setPassword(value);
          clearFieldError('password');
          clearFieldError('passwordConfirmation');
        }}
        password
        required
        placeholder="비밀번호를 입력해주세요"
        description={
          <View style={styles.ruleList}>
            {passwordRules.map(({ label, met }) => (
              <View
                key={label}
                accessible
                accessibilityLabel={`${label}, ${met ? '충족' : '미충족'}`}
                style={styles.ruleItem}
              >
                <View style={[styles.ruleIndicator, met && styles.ruleIndicatorMet]}>
                  {met ? <View style={styles.ruleTick} /> : null}
                </View>
                <Text style={[styles.ruleLabel, met && styles.ruleMet]}>{label}</Text>
              </View>
            ))}
          </View>
        }
      />
      <AuthInput
        label="비밀번호 확인"
        inputRef={confirmationInput}
        value={confirmation}
        error={
          confirmationLengthError ??
          (fieldError?.field === 'passwordConfirmation' ? fieldError.message : undefined)
        }
        onChangeText={(value) => {
          setConfirmation(value);
          clearFieldError('passwordConfirmation');
        }}
        password
        required
        placeholder="비밀번호를 다시 입력해주세요"
        description={
          confirmation &&
          !confirmationLengthError &&
          fieldError?.field !== 'passwordConfirmation' ? (
            <Text
              accessibilityLiveRegion="polite"
              style={passwordsMatch ? styles.ruleMet : styles.error}
            >
              {passwordsMatch ? '비밀번호가 일치합니다.' : '비밀번호가 일치하지 않습니다.'}
            </Text>
          ) : null
        }
      />
      <View style={styles.agreementGroup}>
        <Text style={styles.agreementHeading} accessibilityRole="header">
          가입 약관
        </Text>

        {agreements.loadError ? (
          <View style={styles.consentError}>
            <Text accessibilityLiveRegion="polite" style={styles.agreementHint}>
              {agreements.publishedTerms.length > 0
                ? '게시된 약관은 확인할 수 있습니다. 회원가입은 지금 진행할 수 없습니다.'
                : agreements.loadError}
            </Text>
            <Pressable
              style={styles.consentRetry}
              accessibilityRole="button"
              onPress={agreements.reload}
            >
              <Text style={styles.actionText}>다시 불러오기</Text>
            </Pressable>
          </View>
        ) : agreements.documents.length === 0 ? (
          <Text accessibilityLiveRegion="polite">약관을 불러오는 중입니다.</Text>
        ) : (
          agreements.documents.map(({ type, version, body, bodyHtml }) => {
            const title = consentTitles[type];
            const isAgeConfirmation = type === 'AGE_14_CONFIRMATION';
            return (
              <Fragment key={`${type}:${version}`}>
                <SignupConsentRow
                  title={title}
                  label={isAgeConfirmation ? `${title} (필수)` : `[필수] ${title}에 동의합니다`}
                  checked={agreements.checked[type] ?? false}
                  onChange={() => agreements.toggle(type)}
                  document={isAgeConfirmation ? undefined : { body, bodyHtml }}
                />
                {isAgeConfirmation && (
                  <SignupConsentRow
                    title="필수 약관 전체 동의"
                    label="필수 약관 전체 동의"
                    checked={agreements.allTermsChecked}
                    mixed={agreements.someTermsChecked && !agreements.allTermsChecked}
                    onChange={agreements.toggleAllTerms}
                  />
                )}
              </Fragment>
            );
          })
        )}
        {agreements.publishedTerms.map(({ documentType, version, bodyHtml }) => (
          <SignupConsentRow
            key={`${documentType}:${version}`}
            title={publishedTermTitles[documentType]}
            label={`[필수] ${publishedTermTitles[documentType]} 확인`}
            checked={agreements.publishedChecked[documentType] ?? false}
            onChange={() => agreements.togglePublished(documentType)}
            document={{ body: '', bodyHtml }}
          />
        ))}
        <AuthError message={agreementError} />
      </View>
      <AuthError message={error} />
      <PrimaryButton
        title="회원가입"
        onPress={() => void submit()}
        disabled={pending || !canSubmit}
        busy={pending}
      />
      <View style={styles.footer}>
        <Text style={styles.muted}>이미 계정이 있으신가요?</Text>
        <Link href="/login" style={styles.link}>
          로그인
        </Link>
      </View>
    </View>
  );
}
