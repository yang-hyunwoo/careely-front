import { AuthShell } from '@/features/auth/components/AuthShell';
import { SignupForm } from '@/features/auth/components/SignupForm';

export default function SignupPage() {
  return (
    <AuthShell title="회원가입">
      <SignupForm />
    </AuthShell>
  );
}
