import type { Metadata } from 'next';

import '@gaweanid/ui/styles.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'GaweanID Admin',
  description: 'Panel admin GaweanID — kelola pengguna, pekerjaan, dan kategori.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
