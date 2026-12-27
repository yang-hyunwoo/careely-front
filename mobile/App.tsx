import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.brand}>careely</Text>
      <Text style={styles.title}>내 경험을 면접의 자신감으로</Text>
      <Text style={styles.description}>
        이력서를 바탕으로 질문을 받고, 답변마다 피드백을 확인하며 연습하세요.
      </Text>
      <Text style={styles.status}>Android 앱 프로젝트가 준비되었습니다.</Text>
      <StatusBar style="dark" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#F8FAFC' },
  brand: { color: '#6366F1', fontSize: 24, fontWeight: '800' },
  title: { color: '#0F172A', fontSize: 32, fontWeight: '700', marginTop: 48 },
  description: { color: '#334155', fontSize: 16, lineHeight: 26, marginTop: 16 },
  status: { color: '#64748B', fontSize: 14, marginTop: 32 },
});
