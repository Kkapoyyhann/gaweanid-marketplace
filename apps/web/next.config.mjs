/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@gaweanid/ui', '@gaweanid/db', '@gaweanid/types'],
  // We use plain string Link hrefs across the app. Next.js 15.5 enabled
  // `typedRoutes` by default; opt out so dynamic redirect/push targets and
  // shared href props don't need RouteImpl casts.
  typedRoutes: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
