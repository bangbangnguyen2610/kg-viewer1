/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  // For Cloudflare Pages deployment via @cloudflare/next-on-pages
};

export default nextConfig;
