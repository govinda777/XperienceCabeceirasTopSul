const isGithubPages = process.env.GITHUB_PAGES === 'true';

/** @type {import('next').NextConfig} */
const nextConfig = {
  compress: true,
  ...(isGithubPages
    ? {
        output: 'export',
        basePath: '/XperienceCabeceirasTopSul',
        assetPrefix: '/XperienceCabeceirasTopSul/',
        trailingSlash: true,
      }
    : {}),
  images: {
    ...(isGithubPages ? { unoptimized: true } : {}),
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
