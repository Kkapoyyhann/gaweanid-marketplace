import { redirect } from 'next/navigation';

import type { Profile } from '@gaweanid/db';

import { getServerSupabase } from './supabase';

/**
 * Require an authenticated ADMIN for an admin-app server component.
 * Redirects unauthenticated users (and non-admins) to the login page.
 * Returns the admin profile + email.
 */
export async function requireAdmin(): Promise<{ profile: Profile; email: string | null }> {
  const supabase = await getServerSupabase();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/masuk');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single<Profile>();

  if (!profile || profile.role !== 'ADMIN') {
    redirect('/masuk');
  }

  return { profile, email: user.email ?? null };
}
