import type { UserRole } from '@gaweanid/db';
import type { SupabaseServerClient } from '@gaweanid/db';

import { getServerSupabase } from '../supabase/server';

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
