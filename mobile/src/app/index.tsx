import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { logoutApp, restoreAppSession } from '@/lib/auth/appSession';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAppSession } from '@/lib/auth/appSessionStore';
import { useProfileReadiness } from '@/features/auth/useProfileReadiness';

export default function HomeScreen() {
  const signedIn = useAppSession((state) => Boolean(state.accessToken));
  const revision = useAppSession((state) => state.revision);
  const restoring = useAppSession((state) => state.restoring);
  const error = useAppSession((state) => state.restoreError);
  const profile = useProfileReadiness(signedIn, revision);

  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError(false);
    try {
      await logoutApp();
    } catch {
      setLogoutError(true);
    } finally {
      setLoggingOut(false);
    }
  }

  useEffect(() => {
    void restoreAppSession();
  }, []);

  const logoutControl = (
    <View>
      {logoutError && (
        <Text accessibilityRole="alert">로그아웃하지 못했습니다. 다시 시도해 주세요.</Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: loggingOut, busy: loggingOut }}
        disabled={loggingOut}
        style={styles.logout}
        onPress={() => void handleLogout()}
      >
        <Text style={styles.logoutText}>{loggingOut ? '로그아웃 중…' : '로그아웃'}</Text>
      </Pressable>
    </View>
  );

  if (signedIn && profile.status !== 'ready') {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.content}>
          <Text style={styles.brand}>careely</Text>
          {profile.status === 'error' || profile.status === 'timeout' ? (
            <>
              <Text accessibilityRole="alert">
                {profile.status === 'timeout'
                  ? '프로필 준비에 시간이 걸리고 있습니다.'
                  : '프로필 상태를 확인하지 못했습니다.'}
              </Text>
              <Pressable accessibilityRole="button" onPress={profile.retry}>
                <Text style={styles.signup}>다시 시도</Text>
              </Pressable>
            </>
          ) : (
            <Text accessibilityRole="alert">
              {profile.status === 'pending'
                ? '프로필을 준비 중입니다.'
                : '프로필 상태를 확인 중입니다.'}
            </Text>
          )}
          {logoutControl}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand}>careely</Text>
        <Text accessibilityRole="header" style={styles.title}>
          면접에서 할 답변을 미리 말해 보세요
        </Text>
        <Text style={styles.description}>
          이력서를 바탕으로 질문을 받고, 답변마다 피드백을 확인하며 연습하세요.
        </Text>
        <View style={styles.sample}>
          <Text style={styles.sampleLabel}>면접 질문 예시</Text>
          <Text style={styles.sampleText}>프로젝트에서 어려웠던 문제를 어떻게 해결했나요?</Text>
        </View>
        {restoring ? (
          <View accessible accessibilityLabel="로그인 상태 확인 중">
            <View style={styles.skeleton} />
            <View style={styles.skeleton} />
          </View>
        ) : signedIn ? (
          <View>
            <Text style={styles.signedIn}>
              로그인되었습니다. 면접 연습을 이어서 시작할 수 있습니다.
            </Text>
            {logoutControl}
          </View>
        ) : (
          <>
            {error && (
              <>
                <Text accessibilityRole="alert">{error}</Text>
                <Pressable accessibilityRole="button" onPress={() => void restoreAppSession()}>
                  <Text style={styles.signup}>다시 시도</Text>
                </Pressable>
                {logoutControl}
              </>
            )}
            <Link href="/login" style={styles.login}>
              로그인
            </Link>
            <Link href="/signup" style={styles.signup}>
              회원가입
            </Link>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff' },
  content: { flexGrow: 1, padding: 24, paddingTop: 36 },
  brand: { color: '#5148d7', fontSize: 26, fontWeight: '800', marginBottom: 32 },
  title: { color: '#111a30', fontSize: 28, fontWeight: '700', lineHeight: 38 },
  description: { color: '#52617a', fontSize: 15, lineHeight: 24, marginTop: 12 },
  sample: {
    paddingStart: 16,
    paddingVertical: 12,
    borderStartWidth: 2,
    borderColor: '#bcb6ed',
    marginTop: 24,
    marginBottom: 24,
  },
  sampleLabel: { color: '#52617a', fontSize: 14 },
  sampleText: { color: '#111a30', fontSize: 15, fontWeight: '700', lineHeight: 23, marginTop: 10 },
  login: {
    overflow: 'hidden',
    backgroundColor: '#5148d7',
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    padding: 18,
    borderRadius: 10,
  },
  signup: { color: '#5148d7', fontSize: 15, fontWeight: '700', textAlign: 'center', padding: 18 },
  logout: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#d5ddea',
    borderRadius: 8,
  },
  logoutText: { color: '#5148d7', fontSize: 15, fontWeight: '700' },
  skeleton: { height: 52, borderRadius: 10, backgroundColor: '#eef1ff', marginBottom: 4 },
  signedIn: { color: '#354161', fontSize: 15, lineHeight: 24 },
});
