import { AuthShell } from '@/features/auth/components/AuthShell';
import { LoginForm } from '@/features/auth/components/LoginForm';

export default function LoginPage() {
  return (
    <AuthShell title="로그인" centered hideTitle>
      <LoginForm />
    </AuthShell>
  );
}
