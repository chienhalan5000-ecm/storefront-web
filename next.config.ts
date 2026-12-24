import type { NextConfig } from 'next';

// Next.js calls this while it builds, so nothing here may depend on the environment the image runs in.
// Headers that do are set in src/proxy.ts.
const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  // `next dev` only: open it by address instead of localhost, and do not let it write an AGENTS.md.
  allowedDevOrigins: ['100.73.139.102', '127.0.0.1'],
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { rules: { '*.css': { loaders: ['@tailwindcss/turbopack'] } } },
  // No page shows images yet. This switches off /_next/image, which spends CPU for anyone who asks, and leaves its
  // library out of the image.
  images: { unoptimized: true },
  outputFileTracingExcludes: {
    'next-server': ['node_modules/sharp/**', 'node_modules/@img/**', 'node_modules/@next/safe-image-*/**'],
  },
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ],
    },
  ],
};

export default config;
