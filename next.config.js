/** @type {import('next').NextConfig} */
const nextConfig = {
  compress: true,
  env: {
    NEXT_PUBLIC_THIRDWEB_CLIENT_ID:
      process.env.NEXT_PUBLIC_THIRDWEB_CLIENT_ID || '205cd9697fbdc0fdb1471470f584f7ef',
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
        pathname: '/**',
      },
    ],
    formats: ['image/avif', 'image/webp'],
  },
};

module.exports = nextConfig;
