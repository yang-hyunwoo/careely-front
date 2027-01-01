import { useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { registerAccount } from '../api/signupApi';
import { AuthInput } from './AuthInput';
import { AuthError } from './AuthError';
import { PrimaryButton } from './PrimaryButton';
import { authStyles as styles } from './authStyles';

export function SignupForm() {
  const [email, setEmail] = useState('');
  const [nickname, setNickname] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);

  async function submit() {
    if (pending) return;
    if (!email.trim() || !email.includes('@')) {
      setError('올바른 이메일을 입력해 주세요.');
      return;
    }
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
      <Text style={styles.notice} accessibilityRole="alert">
        가입 요청이 접수되었습니다.{' '}
        <Link href="/login" style={styles.link}>
          로그인하기
        </Link>
      </Text>
    );
  }

  return (
    <View style={styles.form}>
      <AuthInput
        label="이메일"
        value={email}
        onChangeText={setEmail}
        email
        placeholder="이메일을 입력하세요"
      />
      <AuthInput
        label="닉네임 (필수)"
        value={nickname}
        onChangeText={setNickname}
        placeholder="닉네임을 입력하세요"
      />
      <AuthInput
        label="비밀번호"
        value={password}
        onChangeText={setPassword}
        password
        placeholder="비밀번호를 입력하세요"
      />
      <AuthInput
        label="비밀번호 확인"
        value={confirmation}
        onChangeText={setConfirmation}
        password
        placeholder="비밀번호를 다시 입력하세요"
      />
      <View style={styles.agreementGroup}>
        <Pressable
          style={({ pressed }) => [styles.checkboxRow, pressed && styles.checkboxPressed]}
          accessibilityRole="checkbox"
          accessibilityLabel="만 14세 이상입니다 (필수)"
          accessibilityState={{ checked: ageConfirmed }}
          onPress={() => setAgeConfirmed((checked) => !checked)}
        >
          <View style={[styles.checkbox, ageConfirmed && styles.checkboxChecked]}>
            {ageConfirmed && <View style={styles.checkmark} />}
          </View>
          <Text style={[styles.agreement, styles.checkboxLabel]}>만 14세 이상입니다 (필수)</Text>
        </Pressable>
        <Text style={styles.agreementHint}>
          이용약관과 개인정보처리방침이 아직 게시되지 않아 가입이 제한될 수 있습니다.
        </Text>
      </View>
      <AuthError message={error} />
      <PrimaryButton
        title="회원가입"
        onPress={() => void submit()}
        disabled={pending}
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
