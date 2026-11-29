import Link from 'next/link';

import { Card, CardContent, CardHeader, CardTitle, buttonVariants } from '@gaweanid/ui';

import { getProfile, requireAuth } from '@/lib/auth/server';

/**
 * Worker home (Beranda) — landing surface for workers inside the app shell.
 * Full worker dashboard with earnings + active jobs arrives in T21.
 */
export default async function WorkerHomePage() {
  await requireAuth();
  const profile = await getProfile();

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Halo, {profile?.full_name?.split(' ')[0] ?? 'Pekerja'}
        </h1>
        <p className="text-sm text-muted-foreground">
          Cari pekerjaan baru atau pantau pekerjaan yang sedang berjalan.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Cari pekerjaan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Lihat pekerjaan terdekat yang sesuai dengan keahlian Anda.
            </p>
            <Link href="/jobs" className={buttonVariants()}>
              Telusuri pekerjaan
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Penghasilan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Pantau pendapatan dan riwayat pembayaran Anda.
            </p>
            <Link
              href="/worker/earnings"
              className={buttonVariants({ variant: 'outline' })}
            >
              Lihat ringkasan
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
