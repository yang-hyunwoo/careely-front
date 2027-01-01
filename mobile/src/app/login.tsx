import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { AuthScreen } from '@/features/auth/components/AuthScreen';
import { LoginForm } from '@/features/auth/components/LoginForm';

export default function LoginScreen() {
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;

      let focused = true;
      // Wait for the native screen transition before sending the announcement.
      const timer = setTimeout(() => {
        void AccessibilityInfo.isScreenReaderEnabled().then((enabled) => {
          if (focused && enabled) AccessibilityInfo.announceForAccessibility('로그인');
        });
      }, 400);

      return () => {
        focused = false;
        clearTimeout(timer);
      };
    }, []),
  );

  return (
    <AuthScreen showHomeButton={false}>
      <LoginForm />
    </AuthScreen>
  );
}
