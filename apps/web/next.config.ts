import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';
const config: NextConfig = {
  allowedDevOrigins: (process.env.DEV_ALLOWED_ORIGINS ?? '')
    .split(',')
    .filter(Boolean)
    .map((v) => new URL(v.trim()).hostname),
  transpilePackages: ['@scholara/shared'],
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: process.env.SUPABASE_URL
      ? [
          {
            protocol: 'https',
            hostname: new URL(process.env.SUPABASE_URL).hostname,
            pathname: '/storage/v1/object/public/**',
          },
        ]
      : [],
  },
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${process.env.API_URL ?? 'http://localhost:4000'}/api/v1/:path*`,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/:portal(admin|staff)/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Referrer-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
};
export default (phase: string): NextConfig => ({
  ...config,
  distDir:
    process.env.SCHOLARA_DIST_DIR ??
    (phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next'),
});
