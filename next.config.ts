import type { NextConfig } from 'next';

/**
 * Type errors now fail the build (the pre-migration config ignored them, which is how several
 * runtime crashes shipped). Lint runs separately via `npm run lint` (Next 16 removed `next lint`).
 */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  // Optional separate build folder (e.g. a QA build pointing at another API) without touching `.next`.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Add the host here if site.companyLogoUrl points to a remote logo.
    remotePatterns: [],
  },
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
