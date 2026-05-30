import Link from 'next/link';

import { Card, CardContent, CardHeader, CardTitle, buttonVariants } from '@gaweanid/ui';

import { getProfile, requireAuth } from '@/lib/auth/server';

/**
 * Client home (Beranda) — landing surface inside the authenticated app shell.
 * Full client dashboard arrives in T18; this is the role-aware placeholder
 * that uses the shared layout (T13).
 */
export default async function ClientHomePage() {
  await requireAuth();
  const profile = await getProfile();

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Halo, {profile?.full_name?.split(' ')[0] ?? 'Pengguna'}
        </h1>
        <p className="text-sm text-muted-foreground">
          Cari pekerja terdekat atau buat permintaan jasa baru.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Buat pekerjaan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Posting kebutuhan Anda dan dapatkan pekerja yang siap membantu.
            </p>
            <Link href="/pekerjaan/baru" className={buttonVariants()}>
              Mulai sekarang
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pekerjaan saya</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Pantau status pekerjaan yang sedang berjalan.
            </p>
            <Link href="/pekerjaan" className={buttonVariants({ variant: 'outline' })}>
              Lihat daftar
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
