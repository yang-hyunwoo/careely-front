import { useId, useState, type ReactNode } from 'react';
import styles from './auth.module.css';

type AuthFieldProps = {
  label: string;
  name: string;
  type: 'email' | 'password' | 'text';
  placeholder: string;
  autoComplete: string;
  allowReveal?: boolean;
  showRequiredMark?: boolean;
  description?: ReactNode;
  error?: string;
  maxLength?: number;
  pattern?: string;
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
  showRequiredMark = false,
  description,
  error,
  maxLength,
  pattern,
  value,
  onChange,
}: AuthFieldProps) {
  const inputId = useId();
  const [revealed, setRevealed] = useState(false);
  const canReveal = type === 'password' && allowReveal;

  return (
    <div className={styles.field}>
      <label htmlFor={inputId}>
        {label}
        {showRequiredMark && (
          <span className={styles.requiredMark} aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      <div className={canReveal ? styles.revealField : undefined}>
        <input
          id={inputId}
          name={name}
          type={revealed ? 'text' : type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          maxLength={maxLength}
          pattern={pattern}
          value={value}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            [error && `${inputId}-error`, description && `${inputId}-description`]
              .filter(Boolean)
              .join(' ') || undefined
          }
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
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
              <circle cx="12" cy="12" r="2.5" />
              {revealed && <path d="m3 3 18 18" />}
            </svg>
          </button>
        ) : null}
      </div>
      {error && (
        <p id={`${inputId}-error`} className={styles.error} role="alert">
          {error}
        </p>
      )}
      {description && <div id={`${inputId}-description`}>{description}</div>}
    </div>
  );
}
