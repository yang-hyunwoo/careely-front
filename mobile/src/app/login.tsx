import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { LoginForm } from '@/features/auth/components/LoginForm';

export default function LoginScreen() {
  return (
    <AuthScreen title="로그인" description="계정으로 면접 연습을 이어가세요.">
      <LoginForm />
    </AuthScreen>
  );
}
