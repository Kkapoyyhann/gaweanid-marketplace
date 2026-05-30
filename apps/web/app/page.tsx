import { Button, Card, CardContent, CardHeader, CardTitle } from '@gaweanid/ui';

/**
 * Phase 0 placeholder landing page.
 * The full landing page (hero, kategori, cara kerja) is built in T12.
 */
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-8 px-6 text-center">
      <div className="space-y-3">
        <h1 className="text-4xl font-bold text-primary">GaweanID</h1>
        <p className="text-lg text-muted-foreground">
          Temukan Jasa Terpercaya di Sekitarmu
        </p>
      </div>

      <Card className="w-full max-w-md text-left">
        <CardHeader>
          <CardTitle>Fondasi siap (Phase 0)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Monorepo, skema database, tipe bersama, dan pustaka UI sudah terpasang.
            Halaman dan fitur inti akan dibangun pada Phase 1.
          </p>
          <div className="flex gap-3">
            <Button>Cari Jasa</Button>
            <Button variant="accent">Daftar Jadi Pekerja</Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
