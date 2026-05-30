/**
 * Server-side Supabase clients (T7).
 *
 *  - createServerSupabaseClient(cookieStore): request-scoped, cookie-based.
 *    Pass Next.js `cookies()` from a Server Component / Route Handler.
 *  - createServiceRoleClient(): bypasses RLS. Server-only (seeding, admin
 *    jobs). NEVER import this into client code.
 */
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';

import type { Database } from './database.types';

function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

/**
 * Minimal cookie adapter shape — matches the object returned by Next.js
 * `cookies()` closely enough without importing next here.
 */
export interface CookieMethods {
  getAll: () => { name: string; value: string }[];
  setAll: (cookies: { name: string; value: string; options?: Record<string, unknown> }[]) => void;
}

export function createServerSupabaseClient(cookies: CookieMethods) {
  return createServerClient<Database>(
    getEnv('NEXT_PUBLIC_SUPABASE_URL'),
    getEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
    {
      cookies: {
        getAll: () => cookies.getAll(),
        setAll: (cookiesToSet: {
          name: string;
          value: string;
          options?: Record<string, unknown>;
        }[]) => {
          try {
            cookies.setAll(cookiesToSet);
          } catch {
            // Called from a Server Component without a mutable cookie store.
            // Safe to ignore when middleware refreshes the session.
          }
        },
      },
    }
  );
}

/**
 * Service-role client — bypasses RLS. Server-only.
 */
export function createServiceRoleClient() {
  return createClient<Database>(
    getEnv('NEXT_PUBLIC_SUPABASE_URL'),
    getEnv('SUPABASE_SERVICE_ROLE_KEY'),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

export type SupabaseServerClient = ReturnType<typeof createServerSupabaseClient>;
