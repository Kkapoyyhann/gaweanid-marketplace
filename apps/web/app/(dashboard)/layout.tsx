import { redirect } from 'next/navigation';
import { Toaster } from 'sonner';

import { AppShell } from './_components/app-shell';
import { getProfile, getUser } from '@/lib/auth/server';

export default async function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  if (!user) {
    redirect('/masuk');
  }
  const profile = await getProfile();
  if (!profile) {
    redirect('/masuk');
  }

  if (profile.role === 'ADMIN') {
    redirect('/admin');
  }

  return (
    <AppShell profile={profile} email={user.email ?? null}>
      {children}
      <Toaster position="top-center" richColors closeButton />
    </AppShell>
  );
}
