import type { Metadata } from 'next';
import { TermsLinks } from '@/features/terms/TermsLinks';
import termsStyles from '@/features/terms/terms.module.css';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'careely | AI 면접 연습',
  description: '내 경험을 면접의 자신감으로',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko">
      <body>
        {children}
        <footer className={termsStyles.footer}>
          <TermsLinks />
        </footer>
      </body>
    </html>
  );
}
