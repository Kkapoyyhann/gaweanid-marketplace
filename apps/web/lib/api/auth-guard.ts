import 'server-only';

import type { User } from '@supabase/supabase-js';

import { getSupabaseServerClient } from '@/lib/auth/server';
import { unauthorized } from './errors';

export interface ApiAuthOk {
  ok: true;
  user: User;
}

export interface ApiAuthFail {
  ok: false;
  response: ReturnType<typeof unauthorized>;
}

/**
 * Route-handler-flavored auth guard.
 *
 * Unlike `requireAuth()` (Server Components — which redirects), this returns
 * a structured result so route handlers can short-circuit with a 401 JSON
 * response instead of a redirect.
 *
 * The Supabase client is intentionally NOT included in the return value:
 * exposing it through the discriminated union has been observed to break
 * TypeScript's row-type inference downstream. Route handlers should call
 * `getSupabaseServerClient()` themselves once auth has succeeded.
 *
 * Usage:
 *
 *   const auth = await requireApiAuth();
 *   if (!auth.ok) return auth.response;
 *   const supabase = await getSupabaseServerClient();
 */
export async function requireApiAuth(): Promise<ApiAuthOk | ApiAuthFail> {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { ok: false, response: unauthorized() };
  }
  return { ok: true, user };
}
