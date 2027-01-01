import { Link } from 'expo-router';
import { useEffect } from 'react';
import { AccessibilityInfo, Keyboard, Pressable, Text, View } from 'react-native';
import { authStyles as styles } from './authStyles';

const title = '회원가입이 완료되었습니다';

export function SignupComplete() {
  useEffect(() => {
    Keyboard.dismiss();
    AccessibilityInfo.announceForAccessibility(title);
  }, []);

  return (
    <View style={styles.signupComplete}>
      <View style={styles.completeMark} aria-hidden>
        <Text style={styles.completeMarkText}>✓</Text>
      </View>
      <Text style={styles.completeTitle} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.completeDescription}>
        가입한 이메일로 로그인해 면접 연습을 시작해 보세요.
      </Text>
      <Link href="/login" replace asChild>
        <Pressable accessibilityRole="link" style={styles.primary}>
          <Text style={styles.primaryText}>로그인하기</Text>
        </Pressable>
      </Link>
    </View>
  );
}
