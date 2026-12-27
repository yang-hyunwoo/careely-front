import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'careely | AI 면접 연습',
  description: '내 경험을 면접의 자신감으로',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
