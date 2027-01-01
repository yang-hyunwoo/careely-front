import { Link, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { authStyles as styles } from './authStyles';

export function AuthScreen({
  title,
  description,
  showHomeButton = true,
  children,
}: {
  title?: string;
  description?: string;
  showHomeButton?: boolean;
  children: React.ReactNode;
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          {showHomeButton ? (
            <Pressable
              style={styles.backTarget}
              accessibilityRole="button"
              accessibilityLabel="홈으로 돌아가기"
              onPress={() => router.replace('/')}
            >
              <Text style={styles.back}>‹</Text>
            </Pressable>
          ) : null}
          <Link href="/" replace asChild>
            <Pressable
              style={styles.brandTarget}
              accessibilityRole="link"
              accessibilityLabel="careely 홈으로 돌아가기"
            >
              <Text style={styles.brand}>careely</Text>
            </Pressable>
          </Link>
        </View>
        {title ? (
          <Text accessibilityRole="header" style={[styles.title, !description && styles.titleOnly]}>
            {title}
          </Text>
        ) : null}
        {description ? <Text style={styles.description}>{description}</Text> : null}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
