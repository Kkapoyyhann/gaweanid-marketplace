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

export function createBrowserSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url) {
    throw new Error('Missing environment variable: NEXT_PUBLIC_SUPABASE_URL');
  }
  if (!anonKey) {
    throw new Error('Missing environment variable: NEXT_PUBLIC_SUPABASE_ANON_KEY');
  }

  return createBrowserClient<Database>(url, anonKey);
}

export type SupabaseBrowserClient = ReturnType<typeof createBrowserSupabaseClient>;
