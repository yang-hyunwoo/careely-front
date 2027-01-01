import { Link } from 'expo-router';
import { useEffect } from 'react';
import { restoreAppSession } from '@/lib/auth/appSession';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppSession } from '@/lib/auth/appSessionStore';
import { useProfileReadiness } from '@/features/auth/useProfileReadiness';

export default function HomeScreen() {
  const signedIn = useAppSession((state) => Boolean(state.accessToken));
  const revision = useAppSession((state) => state.revision);
  const restoring = useAppSession((state) => state.restoring);
  const error = useAppSession((state) => state.restoreError);
  const profile = useProfileReadiness(signedIn, revision);

  useEffect(() => {
    void restoreAppSession();
  }, []);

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
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <Text style={styles.brand}>careely</Text>
        <Text style={styles.title}>내 경험을 면접의 자신감으로</Text>
        <Text style={styles.description}>
          이력서를 바탕으로 질문을 받고, 답변마다 피드백을 확인하며 연습하세요.
        </Text>
        <View style={styles.sample}>
          <Text style={styles.sampleLabel}>샘플 질문</Text>
          <Text style={styles.sampleText}>프로젝트에서 어려웠던 문제를 어떻게 해결했나요?</Text>
        </View>
        {restoring ? (
          <View accessible accessibilityLabel="로그인 상태 확인 중">
            <View style={styles.skeleton} />
            <View style={styles.skeleton} />
          </View>
        ) : signedIn ? (
          <Text style={styles.signedIn}>
            로그인되었습니다. 면접 연습을 이어서 시작할 수 있습니다.
          </Text>
        ) : (
          <>
            {error && (
              <>
                <Text accessibilityRole="alert">{error}</Text>
                <Pressable accessibilityRole="button" onPress={() => void restoreAppSession()}>
                  <Text style={styles.signup}>다시 시도</Text>
                </Pressable>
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
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#ffffff' },
  content: { flex: 1, padding: 24, paddingTop: 36 },
  brand: { color: '#625ff3', fontSize: 24, fontWeight: '800', marginBottom: 48 },
  title: { color: '#111a30', fontSize: 28, fontWeight: '700', lineHeight: 38 },
  description: { color: '#8190aa', fontSize: 14, lineHeight: 22, marginTop: 16 },
  sample: {
    padding: 18,
    borderRadius: 14,
    backgroundColor: '#eef1ff',
    marginTop: 28,
    marginBottom: 32,
  },
  sampleLabel: { color: '#625ff3', fontSize: 13, fontWeight: '700' },
  sampleText: { color: '#111a30', fontSize: 15, fontWeight: '700', lineHeight: 23, marginTop: 10 },
  login: {
    overflow: 'hidden',
    backgroundColor: '#625ff3',
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    padding: 18,
    borderRadius: 10,
  },
  signup: { color: '#625ff3', fontSize: 15, fontWeight: '700', textAlign: 'center', padding: 18 },
  skeleton: { height: 52, borderRadius: 10, backgroundColor: '#eef1ff', marginBottom: 4 },
  signedIn: { color: '#354161', fontSize: 15, lineHeight: 24 },
});
