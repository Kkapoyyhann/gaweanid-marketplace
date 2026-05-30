import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'GaweanID Admin',
  description: 'Admin panel internal GaweanID.',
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
