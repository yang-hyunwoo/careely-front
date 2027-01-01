import Link from 'next/link';
import { useEffect, useRef } from 'react';
import styles from './auth.module.css';

export function SignupComplete() {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <section className={styles.signupComplete} aria-labelledby="signup-complete-title">
      <span className={styles.completeMark} aria-hidden="true">
        ✓
      </span>
      <h2 id="signup-complete-title" ref={heading} tabIndex={-1}>
        회원가입이 완료되었습니다
      </h2>
      <p>가입한 이메일로 로그인해 면접 연습을 시작해 보세요.</p>
      <Link className={`${styles.primary} ${styles.completeAction}`} href="/login" replace>
        로그인하기
      </Link>
    </section>
  );
}
