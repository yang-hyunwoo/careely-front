import { AuthShell } from '@/features/auth/components/AuthShell';
import { LoginForm } from '@/features/auth/components/LoginForm';

export default function LoginPage() {
  return (
    <AuthShell title="로그인" description="이력서와 면접 기록을 이어서 확인하세요.">
      <LoginForm />
    </AuthShell>
  );
}
