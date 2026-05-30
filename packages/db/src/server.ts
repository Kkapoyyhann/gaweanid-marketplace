/**
 * Server-side Supabase client helpers.
 *
 * These helpers are framework-agnostic: callers pass in a cookies adapter that
 * exposes `get`, `set`, and `remove`. In a Next.js App Router route this maps
 * directly to `cookies()` from `next/headers`. The full integration code lives
 * inside `apps/web/lib/supabase` (T9) — this file only provides the primitives.
 */
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';

import type { Database } from './database.types';
import {
  getSupabaseAnonKey,
  getSupabaseServiceRoleKey,
  getSupabaseUrl,
} from './env';

export interface CookieAdapter {
  get(name: string): string | undefined;
  set(name: string, value: string, options: CookieOptions): void;
  remove(name: string, options: CookieOptions): void;
}

export type GaweanIdServerClient = ReturnType<typeof createServerClient<Database>>;
export type GaweanIdServiceRoleClient = ReturnType<typeof createClient<Database>>;

export function createSupabaseServerClient(cookies: CookieAdapter): GaweanIdServerClient {
  return createServerClient<Database>(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      get: (name: string) => cookies.get(name),
      set: (name: string, value: string, options: CookieOptions) =>
        cookies.set(name, value, options),
      remove: (name: string, options: CookieOptions) => cookies.remove(name, options),
    },
  });
}

/**
 * Service-role client. Bypasses RLS — only ever use server-side, never expose to
 * the browser. Use sparingly: webhooks, background jobs, seed scripts, admin RPCs.
 */
export function createSupabaseServiceRoleClient(): GaweanIdServiceRoleClient {
  return createClient<Database>(getSupabaseUrl(), getSupabaseServiceRoleKey(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
