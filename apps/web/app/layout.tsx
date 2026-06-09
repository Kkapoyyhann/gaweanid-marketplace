import type { Metadata } from 'next';
import { Outfit, Fraunces, JetBrains_Mono } from 'next/font/google';

import '@gaweanid/ui/styles.css';
import './globals.css';

const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-outfit',
  display: 'swap',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  axes: ['opsz', 'SOFT', 'WONK'],
  weight: 'variable',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'GaweanID — Temukan Jasa Terpercaya di Sekitarmu',
  description:
    'Marketplace yang menghubungkan pekerja informal terpercaya dengan klien di seluruh Indonesia.',
  icons: {
    icon: '/favicon.ico',
  },
  openGraph: {
    title: 'GaweanID — Temukan Jasa Terpercaya di Sekitarmu',
    description:
      'Cari pekerja informal terpercaya, posting pekerjaan, dan bayar aman setelah pekerjaan selesai.',
    type: 'website',
    locale: 'id_ID',
    siteName: 'GaweanID',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${outfit.variable} ${fraunces.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased bg-background text-foreground min-h-[100dvh] selection:bg-primary/20 selection:text-primary">
        {children}
      </body>
    </html>
  );
}
