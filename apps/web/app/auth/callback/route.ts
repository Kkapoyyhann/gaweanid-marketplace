import { NextResponse, type NextRequest } from 'next/server';

import { getSupabaseServerClient } from '@/lib/auth/server';

/**
 * Auth callback — exchanges the `code` from the email confirmation /
 * magic link for a session cookie, then redirects.
 *
 * Supabase appends `?code=...` (PKCE) to the configured redirect URL.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/dashboard';

  if (code) {
    const supabase = await getSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // No code or exchange failed → send back to login with an error flag.
  return NextResponse.redirect(`${origin}/masuk?error=auth_callback`);
}
