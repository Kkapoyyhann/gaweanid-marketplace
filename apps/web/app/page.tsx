import Link from 'next/link';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@gaweanid/ui';

/**
 * Phase 0 placeholder landing page.
 * The full marketing landing page is implemented in T12.
 */
export default function HomePage(): React.ReactElement {
  return (
    <main className="container mx-auto flex min-h-screen flex-col items-center justify-center gap-10 px-4 py-16">
      <header className="max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-primary">
          GaweanID — Phase 0
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-5xl">
          Temukan Jasa Terpercaya di Sekitarmu
        </h1>
        <p className="mt-4 text-base text-muted-foreground md:text-lg">
          Marketplace jasa informal Indonesia. Halaman ini adalah placeholder Phase 0 — landing
          page lengkap akan dibangun di Task T12.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/api/health">
            <Button variant="primary">Cek API Health</Button>
          </Link>
          <Link href="https://github.com/" target="_blank" rel="noreferrer">
            <Button variant="outline">Repo di GitHub</Button>
          </Link>
        </div>
      </header>

      <section className="grid w-full max-w-4xl gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Phase 1</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Marketplace inti: auth, posting job, geo-matching, review, admin panel.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Phase 2</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Chat real-time, escrow Xendit, verifikasi KTP, dispute resolution.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Phase 3</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Akun B2B, GPS attendance, shift scheduling, payroll otomatis.
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
