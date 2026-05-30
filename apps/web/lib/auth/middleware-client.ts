import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

import type { Database } from '@gaweanid/db';

import { requireEnv, SUPABASE_URL_ENV, SUPABASE_ANON_KEY_ENV } from '@/lib/env';

/**
 * Build a Supabase client wired to the middleware request/response cookies.
 * Returns both the client and the response so the caller can keep refreshed
 * auth cookies in sync.
 */
export function createMiddlewareSupabaseClient(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    requireEnv(SUPABASE_URL_ENV),
    requireEnv(SUPABASE_ANON_KEY_ENV),
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (
          cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]
        ) => {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    }
  );

  return { supabase, response };
}
