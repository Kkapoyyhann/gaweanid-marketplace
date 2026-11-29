/**
 * Tiny env reader so callers can fail loudly when an env var is missing,
 * instead of getting "Invalid URL" deep inside @supabase/supabase-js.
 */
const isBrowser = typeof globalThis !== 'undefined' && typeof (globalThis as { window?: unknown }).window !== 'undefined';

function readEnv(key: string): string | undefined {
  if (typeof process === 'undefined') return undefined;
  return process.env?.[key];
}

export function requireEnv(key: string): string {
  const value = readEnv(key);
  if (!value || value.length === 0) {
    throw new Error(
      `[gaweanid/db] Missing required environment variable: ${key}. ` +
        `Copy .env.example to .env.local and fill it in.`,
    );
  }
  return value;
}

export function optionalEnv(key: string): string | undefined {
  return readEnv(key);
}

export function getSupabaseUrl(): string {
  return requireEnv('NEXT_PUBLIC_SUPABASE_URL');
}

export function getSupabaseAnonKey(): string {
  return requireEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY');
}

export function getSupabaseServiceRoleKey(): string {
  if (isBrowser) {
    throw new Error(
      '[gaweanid/db] Service role key must never be requested from the browser.',
    );
  }
  return requireEnv('SUPABASE_SERVICE_ROLE_KEY');
}
