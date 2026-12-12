import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';

const production = process.env.NODE_ENV === 'production';
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (production ? '' : " 'unsafe-eval'"),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  "connect-src 'self'" + (production ? '' : ' ws:'),
  "frame-ancestors 'self'",
  "form-action 'self'",
  "base-uri 'none'",
].join('; ');

const offerCsp = csp
  .replace("script-src 'self'", "script-src 'self' https://connect.facebook.net")
  .replace("img-src 'self' data:", "img-src 'self' data: https://www.facebook.com")
  .replace("connect-src 'self'", "connect-src 'self' https://www.facebook.com https://connect.facebook.net");

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  async redirects() {
    return [{ source: '/', destination: '/offer', permanent: true }];
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'same-origin' },
        { key: 'Content-Security-Policy', value: csp },
      ],
    }, {
      source: '/offer',
      headers: [{ key: 'Content-Security-Policy', value: offerCsp }],
    }];
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
