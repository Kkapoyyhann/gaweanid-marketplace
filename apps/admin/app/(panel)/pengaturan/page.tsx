import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@gaweanid/ui';

import { requireAdmin } from '@/lib/auth';
import { AdminProfileForm } from '../../_components/admin-profile-form';

/**
 * /pengaturan (admin) — Settings hub for admins.
 *  - Admin profile (name, phone) → reuses /api/profiles/me
 *  - Platform info: read-only counts (handy reference for support).
 */
export default async function AdminPengaturanPage() {
  const { profile, email } = await requireAdmin();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Pengaturan Admin</h1>
        <p className="text-sm text-muted-foreground">
          Kelola informasi akun admin dan lihat ringkasan platform.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Profil Admin</CardTitle>
            <CardDescription>
              Nama dan nomor telepon ini ditampilkan di log audit dan riwayat moderasi.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AdminProfileForm
              initial={{
                full_name: profile.full_name ?? '',
                phone: profile.phone ?? '',
              }}
              email={email ?? ''}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Akses & Keamanan</CardTitle>
            <CardDescription>
              Informasi sesi admin saat ini. Untuk mengubah kata sandi, gunakan flow lupa
              kata sandi.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium">{email ?? '—'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Peran</span>
              <span className="font-medium">{profile.role}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Status</span>
              <span className="font-medium">{profile.is_active ? 'Aktif' : 'Dinonaktifkan'}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
