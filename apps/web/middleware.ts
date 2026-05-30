import { NextResponse, type NextRequest } from 'next/server';

import { createMiddlewareSupabaseClient } from '@/lib/auth/middleware-client';

/** Route prefixes that require an authenticated session. */
const PROTECTED_PREFIXES = ['/dashboard', '/admin', '/worker', '/profile', '/jobs', '/pekerjaan'];

/** API prefixes that require auth (everything under /api except the allowlist). */
const PUBLIC_API_PATHS = ['/api/health'];

function isProtectedPage(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isProtectedApi(pathname: string): boolean {
  if (!pathname.startsWith('/api')) return false;
  return !PUBLIC_API_PATHS.includes(pathname);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Refresh the session on every request and capture cookie updates.
  const { supabase, response } = createMiddlewareSupabaseClient(request);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const needsAuth = isProtectedPage(pathname) || isProtectedApi(pathname);

  if (needsAuth && !user) {
    if (pathname.startsWith('/api')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const loginUrl = new URL('/masuk', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Admin-only routes: must have ADMIN role.
  if (user && (pathname === '/admin' || pathname.startsWith('/admin/'))) {
    const { data } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    const role = (data as { role?: string } | null)?.role;
    if (role !== 'ADMIN') {
      return NextResponse.redirect(new URL('/', request.url));
    }
  }

  return response;
}

export const config = {
  // Run on everything except Next internals and static assets.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
