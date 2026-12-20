import type { NextConfig } from 'next';

const backendOrigin = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_AUTH_URL ||
  'http://localhost:5000'
).replace(/\/+$/, '');

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/api/auth/:path*',
        destination: `${backendOrigin}/api/auth/:path*`,
      },
    ];
  },
};

export default nextConfig;
