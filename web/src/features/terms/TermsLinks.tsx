import Link from 'next/link';
import { termsDocuments } from './termsDocuments';
import styles from './terms.module.css';

export function TermsLinks({ openInNewTab = false }: { openInNewTab?: boolean }) {
  return (
    <nav aria-label="약관 및 개인정보 문서">
      <ul className={styles.links}>
        {termsDocuments.map(({ slug, title }) => (
          <li key={slug}>
            <Link
              href={`/terms/${slug}`}
              target={openInNewTab ? '_blank' : undefined}
              rel={openInNewTab ? 'noopener' : undefined}
              aria-label={openInNewTab ? `${title} (새 탭)` : undefined}
            >
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
