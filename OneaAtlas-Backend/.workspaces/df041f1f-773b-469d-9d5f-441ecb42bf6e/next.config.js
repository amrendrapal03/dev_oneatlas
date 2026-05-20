
const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  outputFileTracingRoot: path.resolve(__dirname, '../..'),
  experimental: {
    externalDir: true,
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      'react$': require.resolve('react'),
      'react-dom$': require.resolve('react-dom'),
      'react/jsx-runtime$': require.resolve('react/jsx-runtime'),
      'react/jsx-dev-runtime$': require.resolve('react/jsx-dev-runtime'),
      '@tanstack/react-query': path.resolve(__dirname, 'lib/mock-query.tsx'),
      '@clerk/nextjs': path.resolve(__dirname, 'lib/mock-clerk.tsx'),
      'next-themes': path.resolve(__dirname, 'lib/mock-themes.tsx'),
    };
    return config;
  },
};
module.exports = nextConfig;
