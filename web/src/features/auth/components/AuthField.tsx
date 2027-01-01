import { useId, useState } from 'react';
import styles from './auth.module.css';

type AuthFieldProps = {
  label: string;
  name: string;
  type: 'email' | 'password' | 'text';
  placeholder: string;
  autoComplete: string;
  allowReveal?: boolean;
  value?: string;
  onChange?: (value: string) => void;
};

export function AuthField({
  label,
  name,
  type,
  placeholder,
  autoComplete,
  allowReveal = false,
  value,
  onChange,
}: AuthFieldProps) {
  const inputId = useId();
  const [revealed, setRevealed] = useState(false);
  const canReveal = type === 'password' && allowReveal;

  return (
    <div className={styles.field}>
      <label htmlFor={inputId}>{label}</label>
      <div className={canReveal ? styles.revealField : undefined}>
        <input
          id={inputId}
          name={name}
          type={revealed ? 'text' : type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          value={value}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
          required
        />
        {canReveal ? (
          <button
            className={styles.revealButton}
            type="button"
            aria-controls={inputId}
            aria-label={revealed ? '비밀번호 숨기기' : '비밀번호 보기'}
            onClick={() => setRevealed((visible) => !visible)}
          >
            {revealed ? '숨기기' : '보기'}
          </button>
        ) : null}
      </div>
    </div>
  );
}
