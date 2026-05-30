/**
 * Browser-side Supabase client.
 *
 * Use this from React Client Components. For Route Handlers / Server Components,
 * import the helpers from `./server` instead so cookies are forwarded.
 */
import { createBrowserClient } from '@supabase/ssr';

import type { Database } from './database.types';
import { getSupabaseAnonKey, getSupabaseUrl } from './env';

export type GaweanIdSupabaseClient = ReturnType<typeof createBrowserClient<Database>>;

let cached: GaweanIdSupabaseClient | undefined;

export function createSupabaseBrowserClient(): GaweanIdSupabaseClient {
  if (cached) return cached;
  cached = createBrowserClient<Database>(getSupabaseUrl(), getSupabaseAnonKey());
  return cached;
}
