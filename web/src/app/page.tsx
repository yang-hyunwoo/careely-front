import { AccountLinks } from '@/features/auth/components/AccountLinks';

export default function Home() {
  return (
    <main className="home">
      <span className="brand">careely</span>
      <div className="home-intro">
        <h1>면접에서 할 답변을 미리 말해 보세요</h1>
        <p>이력서를 바탕으로 질문을 받고, 답변마다 피드백을 확인하며 연습하세요.</p>
        <AccountLinks />
      </div>
      <figure className="home-question">
        <figcaption>면접 질문 예시</figcaption>
        <blockquote>프로젝트에서 어려웠던 문제를 어떻게 해결했나요?</blockquote>
      </figure>
    </main>
  );
}
