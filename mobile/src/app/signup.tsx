import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { SignupForm } from '@/features/auth/components/SignupForm';

export default function SignupScreen() {
  return (
    <AuthScreen title="회원가입" description="이메일 계정으로 시작하세요.">
      <SignupForm />
    </AuthScreen>
  );
}
