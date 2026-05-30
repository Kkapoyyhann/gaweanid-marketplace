/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@gaweanid/ui', '@gaweanid/db', '@gaweanid/types'],
  experimental: {
    typedRoutes: false,
  },
};

export default nextConfig;
