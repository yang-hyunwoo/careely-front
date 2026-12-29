import { AuthShell } from '@/features/auth/components/AuthShell';
import { SignupForm } from '@/features/auth/components/SignupForm';

export default function SignupPage() {
  return (
    <AuthShell title="내 경험으로 연습 시작" description="계정을 만들고 면접 기록을 이어가세요.">
      <SignupForm />
    </AuthShell>
  );
}
