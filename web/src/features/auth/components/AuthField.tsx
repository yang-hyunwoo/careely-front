import styles from './auth.module.css';

type AuthFieldProps = {
  label: string;
  name: string;
  type: 'email' | 'password' | 'text';
  placeholder: string;
  autoComplete: string;
  value?: string;
  onChange?: (value: string) => void;
};

export function AuthField({
  label,
  name,
  type,
  placeholder,
  autoComplete,
  value,
  onChange,
}: AuthFieldProps) {
  return (
    <label className={styles.field}>
      {label}
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        required
      />
    </label>
  );
}
