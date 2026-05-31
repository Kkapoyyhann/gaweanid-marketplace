import { NextResponse, type NextRequest } from 'next/server';

import { createMiddlewareSupabaseClient } from '@/lib/auth/middleware-client';

/** Route prefixes that require an authenticated session. */
const PROTECTED_PREFIXES = [
  '/dashboard',
  '/admin',
  '/worker',
  '/profile',
  '/pengaturan',
  '/jobs',
  '/pekerjaan',
];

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

function dashboardPathForRole(role: string | undefined): string {
  switch (role) {
    case 'WORKER':
      return '/dashboard/pekerja';
    case 'ADMIN':
      return '/admin';
    default:
      return '/dashboard';
  }
}

/** The worker dashboard lives under /dashboard but is WORKER-only (T21). */
function isWorkerDashboard(pathname: string): boolean {
  return (
    pathname === '/dashboard/pekerja' || pathname.startsWith('/dashboard/pekerja/')
  );
}

function isWrongRoleForRoute(pathname: string, role: string | undefined): boolean {
  // /dashboard/pekerja is the worker dashboard — WORKER (and ADMIN) only.
  if (isWorkerDashboard(pathname)) {
    return role !== 'WORKER' && role !== 'ADMIN';
  }
  // The rest of the /dashboard surface is the client dashboard.
  if (
    (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) &&
    role !== 'CLIENT' &&
    role !== 'ADMIN'
  ) {
    return true;
  }
  // Non-workers shouldn't enter worker pages.
  if (
    (pathname === '/worker' || pathname.startsWith('/worker/')) &&
    role !== 'WORKER' &&
    role !== 'ADMIN'
  ) {
    return true;
  }
  return false;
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

  // Role-aware redirects only matter once we have an authenticated user
  // and only for page routes (not API).
  if (user && !pathname.startsWith('/api')) {
    const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
    const isWorkerRoute = pathname === '/worker' || pathname.startsWith('/worker/');
    const isClientRoute = pathname === '/dashboard' || pathname.startsWith('/dashboard/');

    if (isAdminRoute || isWorkerRoute || isClientRoute) {
      const { data } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      const role = (data as { role?: string } | null)?.role;

      if (isAdminRoute && role !== 'ADMIN') {
        return NextResponse.redirect(new URL(dashboardPathForRole(role), request.url));
      }
      if (isWrongRoleForRoute(pathname, role)) {
        return NextResponse.redirect(new URL(dashboardPathForRole(role), request.url));
      }
    }
  }

  return response;
}

export const config = {
  // Run on everything except Next internals and static assets.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
