import Link from 'next/link';
import styles from './auth.module.css';

export function AuthShell({
  title,
  description,
  centered = false,
  hideTitle = false,
  children,
}: {
  title: string;
  description?: string;
  centered?: boolean;
  hideTitle?: boolean;
  children: React.ReactNode;
}) {
  return (
    <main className={centered ? `${styles.page} ${styles.centered}` : styles.page}>
      <section className={styles.card} aria-labelledby="auth-title">
        <Link className={styles.brand} href="/">
          careely
        </Link>
        <h1 id="auth-title" className={hideTitle ? styles.visuallyHidden : undefined}>
          {title}
        </h1>
        {description ? <p className={styles.description}>{description}</p> : null}
        {children}
      </section>
    </main>
  );
}
