import { Card, CardContent, CardHeader, CardTitle } from '@gaweanid/ui';

import { getProfile, requireAuth } from '@/lib/auth/server';
import { SignOutButton } from './_components/sign-out-button';

/**
 * Protected dashboard (Phase 1 placeholder).
 * Full role-based dashboards are built in T18/T21. This validates the T9
 * auth gate: requireAuth() redirects unauthenticated users to /masuk.
 */
export default async function DashboardPage() {
  await requireAuth();
  const profile = await getProfile();

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Selamat datang, {profile?.full_name || 'Pengguna'}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Peran Anda: <span className="font-medium text-foreground">{profile?.role}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            Halaman dashboard lengkap akan dibangun pada T18/T21.
          </p>
          <SignOutButton />
        </CardContent>
      </Card>
    </main>
  );
}
