import { redirect } from 'next/navigation';

import { Card, CardContent, CardHeader, CardTitle } from '@gaweanid/ui';

import { getProfile } from '@/lib/auth/server';
import { ProfileForm } from './_components/profile-form';

/**
 * /pengaturan/profil — Edit own base profile (any role).
 * Backed by GET/PUT /api/profiles/me.
 */
export default async function PengaturanProfilPage() {
  const profile = await getProfile();
  if (!profile) redirect('/masuk');

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Profil</h1>
        <p className="text-sm text-muted-foreground">
          Informasi ini dipakai di kartu pekerjaan dan profil publik Anda.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Informasi Akun</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileForm
            initial={{
              full_name: profile.full_name ?? '',
              phone: profile.phone ?? '',
              address: profile.address ?? '',
              avatar_url: profile.avatar_url ?? '',
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
