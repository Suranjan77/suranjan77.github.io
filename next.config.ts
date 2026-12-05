import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  turbopack: {
    root: __dirname,
  },
  // Dev server only: let phones and other machines on the same private network
  // load the dev scripts and live reload (the dev script listens on 0.0.0.0).
  allowedDevOrigins: ["127.0.0.1", "localhost", "192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  images: {
    unoptimized: true,
  },
  experimental: {
    // Two root layouts (the site and the classroom quiz) need a global 404 page.
    globalNotFound: true,
  },
};

export default nextConfig;
