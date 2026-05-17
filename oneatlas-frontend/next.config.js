/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true, // Required for Cloudflare Pages (no Node.js image optimizer)
  },
};

module.exports = nextConfig;
