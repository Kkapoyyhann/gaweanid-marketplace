/**
 * Browser-side Supabase client (T7).
 * Cookie-based sessions via @supabase/ssr — NOT localStorage.
 *
 * Usage (client components):
 *   import { createBrowserSupabaseClient } from '@gaweanid/db/client';
 *   const supabase = createBrowserSupabaseClient();
 */
import { createBrowserClient } from '@supabase/ssr';

import type { Database } from './database.types';

function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

export function createBrowserSupabaseClient() {
  return createBrowserClient<Database>(
    getEnv('NEXT_PUBLIC_SUPABASE_URL'),
    getEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY')
  );
}

export type SupabaseBrowserClient = ReturnType<typeof createBrowserSupabaseClient>;
