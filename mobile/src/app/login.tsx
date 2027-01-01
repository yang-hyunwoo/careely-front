import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { LoginForm } from '@/features/auth/components/LoginForm';

export default function LoginScreen() {
  return (
    <AuthScreen showHomeButton={false}>
      <LoginForm />
    </AuthScreen>
  );
}
