import { redirect } from 'next/navigation';
import type { User } from '@supabase/supabase-js';

import type { Profile, UserRole } from '@gaweanid/db';
import type { SupabaseServerClient } from '@gaweanid/db';

import { getServerSupabase } from '../supabase/server';

/**
 * Alias kept for the T9/T12/T13/T14 contract. The canonical request-scoped
 * client lives in lib/supabase/server.ts as getServerSupabase(); this name is
 * re-exported here so existing imports from '@/lib/auth/server' keep working.
 */
export const getSupabaseServerClient = getServerSupabase;

/**
 * Server-side auth helpers.
 *
 * NOTE: T9 (Auth System) owns the full auth surface (signup, OTP, middleware,
 * client hooks). This module provides the minimal server-side guards that T10's
 * job APIs depend on — `requireAuth()` / `requireRole()` — so the two can be
 * developed in parallel. T9 can extend this file without breaking the contract.
 */

export interface AuthedUser {
  id: string;
  email: string | null;
  role: UserRole;
  full_name: string;
}

/** Thrown by the guards; mapped to an HTTP response by `toErrorResponse`. */
export class AuthError extends Error {
  constructor(
    public status: 401 | 403,
    message: string
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

/**
 * Resolve the current user + profile, or null if not authenticated.
 * Uses `getUser()` (validates the JWT with Supabase), not just the session.
 */
export async function getSessionUser(
  client?: SupabaseServerClient
): Promise<AuthedUser | null> {
  const supabase = client ?? (await getServerSupabase());

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .single();

  return {
    id: user.id,
    email: user.email ?? null,
    role: (profile?.role ?? 'CLIENT') as UserRole,
    full_name: profile?.full_name ?? '',
  };
}

/** Require an authenticated user. Throws AuthError(401) otherwise. */
export async function requireAuth(client?: SupabaseServerClient): Promise<AuthedUser> {
  const user = await getSessionUser(client);
  if (!user) {
    throw new AuthError(401, 'Anda harus masuk untuk melakukan tindakan ini');
  }
  return user;
}

/** Require an authenticated user with one of the given roles. */
export async function requireRole(
  roles: UserRole | UserRole[],
  client?: SupabaseServerClient
): Promise<AuthedUser> {
  const allowed = Array.isArray(roles) ? roles : [roles];
  const user = await requireAuth(client);
  if (!allowed.includes(user.role)) {
    throw new AuthError(403, 'Anda tidak memiliki izin untuk tindakan ini');
  }
  return user;
}

/**
 * Require an ADMIN user in an API route. Throws AuthError(401/403) so it maps
 * to a JSON error via toErrorResponse() — unlike requireAdmin() below, which
 * redirects and is meant for Server Components/pages.
 */
export async function requireAdminApi(client?: SupabaseServerClient): Promise<AuthedUser> {
  const user = await requireAuth(client);
  if (user.role !== ('ADMIN' satisfies UserRole)) {
    throw new AuthError(403, 'Admin access required');
  }
  return user;
}

// ─────────────────────────────────────────────────────────────
// T9 contract helpers (used by middleware, auth actions, dashboard
// layout/pages, and the profiles/workers APIs). Additive — these sit
// alongside the AuthError-based requireAuth/requireRole guards above.
// ─────────────────────────────────────────────────────────────

/** Current Supabase session (or null). */
export async function getSession() {
  const supabase = await getServerSupabase();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session;
}

/** Authenticated user verified against the Supabase Auth server (or null). */
export async function getUser(): Promise<User | null> {
  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/** The current user's profile row (or null if unauthenticated). */
export async function getProfile(): Promise<Profile | null> {
  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single<Profile>();
  return data ?? null;
}

/**
 * Require an ADMIN user (server components). Redirects unauthenticated users
 * to /masuk and non-admins to the home page.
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
