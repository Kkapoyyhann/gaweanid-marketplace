import 'server-only';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { createServerSupabaseClient, type Profile, type UserRole } from '@gaweanid/db';

/**
 * Server-side Supabase client bound to the current request's cookies.
 * Use inside Server Components, Route Handlers, and Server Actions.
 */
export async function getSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerSupabaseClient({
    getAll: () => cookieStore.getAll(),
    setAll: (cookiesToSet) => {
      for (const { name, value, options } of cookiesToSet) {
        cookieStore.set(name, value, options);
      }
    },
  });
}

/** Current Supabase session (or null). */
export async function getSession() {
  const supabase = await getSupabaseServerClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session;
}

/**
 * Authenticated user, verified against the Supabase Auth server.
 * Prefer this over getSession() for trust decisions.
 */
export async function getUser() {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/** The current user's profile row (or null if unauthenticated). */
export async function getProfile(): Promise<Profile | null> {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
  return data ?? null;
}

/**
 * Require an authenticated user. Redirects to /masuk if none.
 * Returns the verified auth user.
 */
export async function requireAuth() {
  const user = await getUser();
  if (!user) {
    redirect('/masuk');
  }
  return user;
}

/**
 * Require an ADMIN user. Redirects unauthenticated users to /masuk and
 * non-admins to the home page.
 */
export async function requireAdmin(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) {
    redirect('/masuk');
  }
  if (profile.role !== ('ADMIN' satisfies UserRole)) {
    redirect('/');
  }
  return profile;
}
