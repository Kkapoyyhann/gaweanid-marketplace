import 'server-only';

import type { Profile, UserRole } from '@gaweanid/db';

import { getSupabaseServerClient } from '@/lib/auth/server';

export interface AuthedContext {
  userId: string;
  profile: Profile;
  supabase: Awaited<ReturnType<typeof getSupabaseServerClient>>;
}

/**
 * Resolve the authenticated user + profile for a Route Handler.
 * Returns null when there is no valid session (caller responds 401).
 */
export async function getAuthedContext(): Promise<AuthedContext | null> {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single<Profile>();

  if (!profile) return null;

  return { userId: user.id, profile, supabase };
}

/** True if the profile holds the given role. */
export function hasRole(profile: Profile, role: UserRole): boolean {
  return profile.role === role;
}
