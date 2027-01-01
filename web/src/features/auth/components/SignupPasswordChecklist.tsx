import type { getSignupPasswordRules } from './signupPasswordRules';
import styles from './auth.module.css';

export function SignupPasswordChecklist({
  rules,
}: {
  rules: ReturnType<typeof getSignupPasswordRules>;
}) {
  return (
    <ul className={styles.passwordChecklist} role="list" aria-label="비밀번호 규칙">
      {rules.map(({ label, met }) => (
        <li key={label} className={met ? styles.passwordRuleMet : undefined}>
          <span className={styles.passwordRuleIndicator} aria-hidden="true" />
          {label}
          <span className={styles.visuallyHidden}>{met ? ' 충족' : ' 미충족'}</span>
        </li>
      ))}
    </ul>
  );
}
