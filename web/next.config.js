/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';

function csp() {
  const parts = [];
  parts.push("default-src 'self'");
  // Next dev needs 'unsafe-eval' for Fast Refresh; also allow blob: sources for HMR bundling
  parts.push(`script-src 'self' 'unsafe-inline' 'unsafe-eval'${isProd ? '' : " blob:"}`);
  parts.push("style-src 'self' 'unsafe-inline' https://fonts.googleapis.com");
  const imgSrc = ["'self'", 'data:'];
  if (!isProd) { imgSrc.push('http://localhost:4000', 'http://127.0.0.1:4000'); }
  parts.push(`img-src ${imgSrc.join(' ')}`);
  // Allow API + websockets in dev
  const connect = ["'self'"].concat(isProd ? [] : ['http://localhost:4000', 'ws:', 'ws://localhost:3000']);
  parts.push(`connect-src ${connect.join(' ')}`);
  parts.push("font-src 'self' data: https://fonts.gstatic.com");
  parts.push("frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com");
  parts.push("frame-ancestors 'none'");
  return parts.join('; ');
}

const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Content-Security-Policy', value: csp() },
];

const nextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
};

module.exports = nextConfig;
