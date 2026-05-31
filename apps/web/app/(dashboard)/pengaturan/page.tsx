import Link from 'next/link';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  buttonVariants,
} from '@gaweanid/ui';

import { getProfile } from '@/lib/auth/server';

/**
 * /pengaturan — Settings hub. Lists the available setting areas based on role.
 * Sub-pages own the actual edit forms.
 */
export default async function PengaturanIndexPage() {
  const profile = await getProfile();
  const isWorker = profile?.role === 'WORKER';

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Pengaturan</h1>
        <p className="text-sm text-muted-foreground">Kelola akun dan preferensi Anda.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profil</CardTitle>
            <CardDescription>Nama, foto, nomor telepon, dan alamat.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/pengaturan/profil"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Atur profil
            </Link>
          </CardContent>
        </Card>

        {isWorker && (
          <Card>
            <CardHeader>
              <CardTitle>Profil Pekerja</CardTitle>
              <CardDescription>
                Bio, kategori layanan, radius, dan tarif per jam.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link
                href="/pengaturan/pekerja"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                Atur profil pekerja
              </Link>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Keamanan Akun</CardTitle>
            <CardDescription>Ubah kata sandi dan keluar dari akun.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href="/lupa-sandi"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Ubah kata sandi
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
