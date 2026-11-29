/**
 * Origin of the web app (apps/web), which owns the real API route handlers.
 * The admin panel has no `app/api` directory of its own; instead it proxies
 * every `/api/*` call to the web app via Next rewrites (below) so that client
 * components can use plain relative `fetch('/api/...')`. The browser attaches
 * the Supabase auth cookie (scoped to the shared `localhost` host in dev), and
 * the rewrite forwards request headers — including Cookie — to the web origin,
 * where `requireAdminApi()` enforces the admin gate.
 *
 * Production note: when admin and web live on different subdomains, the
 * Supabase auth cookie domain must be widened (e.g. `.gaweanid.com`) for the
 * forwarded cookie to authenticate.
 */
const WEB_ORIGIN = process.env.NEXT_PUBLIC_WEB_ORIGIN ?? 'http://localhost:3000';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@gaweanid/ui', '@gaweanid/db', '@gaweanid/types'],
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${WEB_ORIGIN}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
