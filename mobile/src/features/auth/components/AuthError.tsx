import { StyleSheet, Text } from 'react-native';
import { authStyles } from './authStyles';

export function AuthError({ message }: { message: string }) {
  return (
    <Text accessibilityLiveRegion="polite" style={message ? authStyles.error : styles.empty}>
      {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  empty: { position: 'absolute' },
});
