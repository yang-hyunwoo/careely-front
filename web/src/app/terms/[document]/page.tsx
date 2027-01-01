import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { termsDocuments, type TermsDocument } from '@/features/terms/termsDocuments';
import { readApiResponse } from '@/lib/api/apiResponse';
import styles from '@/features/terms/terms.module.css';

type PublishedTerm = {
  documentType: TermsDocument['type'];
  version: string;
  effectiveDate: string;
  bodyHtml: string;
};

export function generateStaticParams() {
  return termsDocuments.map(({ slug }) => ({ document: slug }));
}

export default async function TermsPage({ params }: PageProps<'/terms/[document]'>) {
  const { document: slug } = await params;
  const document = termsDocuments.find((item) => item.slug === slug);
  if (!document) notFound();

  return (
    <main className={styles.document}>
      <h1>{document.title}</h1>
      <Suspense fallback={<p role="status">약관을 불러오는 중입니다.</p>}>
        <PublishedTermsBody type={document.type} />
      </Suspense>
    </main>
  );
}

async function PublishedTermsBody({ type }: { type: TermsDocument['type'] }) {
  let term: PublishedTerm | null;
  try {
    const apiBaseUrl = (process.env.API_BASE_URL ?? 'http://localhost:8080').replace(/\/$/, '');
    const response = await fetch(`${apiBaseUrl}/api/support/v1/terms/${type}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    term =
      response.status === 404
        ? null
        : readApiResponse<PublishedTerm>(await response.json(), response.status);
  } catch {
    return <p role="alert">약관을 불러올 수 없습니다. 잠시 후 다시 시도해 주세요.</p>;
  }

  if (!term) return <p>아직 게시된 문서가 없습니다.</p>;

  return (
    <>
      <p className={styles.metadata}>
        {term.version} · 시행일 <time dateTime={term.effectiveDate}>{term.effectiveDate}</time>
      </p>
      {/* Support의 공개 약관 API에서 정제한 HTML을 표시합니다. */}
      <article className={styles.body} dangerouslySetInnerHTML={{ __html: term.bodyHtml }} />
    </>
  );
}
