import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GaweanID — Marketplace Jasa Informal Indonesia',
  description:
    'Temukan tukang, teknisi, dan jasa terpercaya di sekitar Anda. Untuk rumah tangga maupun bisnis.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans text-foreground">{children}</body>
    </html>
  );
}
