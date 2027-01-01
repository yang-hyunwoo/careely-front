import { AccountLinks } from '@/features/auth/components/AccountLinks';

export default function Home() {
  return (
    <main className="home">
      <span className="brand">careely</span>
      <AccountLinks>
        <p className="eyebrow">AI 면접 연습</p>
        <h1>내 경험을 면접의 자신감으로</h1>
        <p>이력서를 바탕으로 질문을 받고, 답변마다 피드백을 확인하며 연습하세요.</p>
        <p className="status">사용자 웹 프로젝트가 준비되었습니다.</p>
      </AccountLinks>
    </main>
  );
}
