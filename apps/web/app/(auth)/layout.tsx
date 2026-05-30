import Link from 'next/link';

/** Shared centered card layout for auth pages. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-muted px-4 py-10">
      <Link href="/" className="text-2xl font-bold text-primary">
        GaweanID
      </Link>
      <div className="w-full max-w-md">{children}</div>
      <Link href="/" className="text-sm text-muted-foreground hover:underline">
        ← Kembali ke beranda
      </Link>
    </main>
  );
}
