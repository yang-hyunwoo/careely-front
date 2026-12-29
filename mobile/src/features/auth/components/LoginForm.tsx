import { useState } from 'react';
import { Link, router } from 'expo-router';
import { Text, View } from 'react-native';
import { loginApp } from '@/lib/auth/appSession';
import { AuthInput } from './AuthInput';
import { PrimaryButton } from './PrimaryButton';
import { authStyles as styles } from './authStyles';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit() {
    if (pending) return;
    if (!email.trim() || !password) {
      setError('이메일과 비밀번호를 입력해 주세요.');
      return;
    }
    setError('');
    setPending(true);
    try {
      await loginApp({ email: email.trim(), password });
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
    <View style={styles.form}>
      <AuthInput
        label="이메일"
        value={email}
        onChangeText={setEmail}
        email
        placeholder="이메일을 입력하세요"
      />
      <AuthInput
        label="비밀번호"
        value={password}
        onChangeText={setPassword}
        password
        placeholder="비밀번호를 입력하세요"
      />
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <PrimaryButton
        title="로그인"
        onPress={() => void submit()}
        disabled={pending}
        busy={pending}
      />
      <View style={styles.footer}>
        <Text style={styles.muted}>계정이 없나요?</Text>
        <Link href="/signup" style={styles.link}>
          회원가입
        </Link>
      </View>
    </View>
  );
}
