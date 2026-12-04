import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  turbopack: {
    root: __dirname,
  },
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  images: {
    unoptimized: true,
  },
  experimental: {
    // Two root layouts (the site and the classroom quiz) need a global 404 page.
    globalNotFound: true,
  },
};

export default nextConfig;
