import type { Metadata } from 'next';

import './globals.css';

export const metadata: Metadata = {
  title: 'GaweanID — Temukan Jasa Terpercaya di Sekitarmu',
  description:
    'Marketplace yang menghubungkan pekerja informal terpercaya dengan klien di seluruh Indonesia.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
