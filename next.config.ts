import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  allowedDevOrigins: ["10.204.36.69"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
   logging: {
    browserToTerminal: false, // Tắt in cảnh báo [browser] ra terminal
  },
   serverExternalPackages: ["firebase-admin"],
};


export default nextConfig;
