import type { NextConfig } from 'next';

/**
 * Baseline hardening headers applied to every route. Same shape as
 * usaceg-web/next.config.ts (which is the design reference for this site),
 * minus the Cloudflare wiring — this project is a plain static-first Next 16
 * app. The headers below are passive controls: they shrink the blast radius
 * of any residual XSS / clickjack / MIME-sniff quirk and cost nothing.
 */
const SECURITY_HEADERS: Array<{ key: string; value: string }> = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: [
      'accelerometer=()',
      'autoplay=()',
      'camera=()',
      'display-capture=()',
      'encrypted-media=()',
      'fullscreen=(self)',
      'geolocation=()',
      'gyroscope=()',
      'magnetometer=()',
      'microphone=()',
      'midi=()',
      'payment=()',
      'picture-in-picture=()',
      'publickey-credentials-get=()',
      'usb=()',
      'xr-spatial-tracking=()',
    ].join(', '),
  },
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
];

if (process.env.NODE_ENV === 'production') {
  SECURITY_HEADERS.push({
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  });
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  typedRoutes: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: SECURITY_HEADERS,
      },
    ];
  },
  // The 2026 market-intelligence infographic is a self-contained HTML page
  // (Tailwind + Chart.js via CDN) that lives in /public. Expose it under a
  // clean /infographics URL so it sits naturally alongside /kb, /curriculum,
  // and /examples in the main nav.
  async rewrites() {
    return [
      { source: '/infographics', destination: '/infographics.html' },
    ];
  },
};

export default nextConfig;
