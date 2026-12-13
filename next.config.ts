import { randomUUID } from "node:crypto";
import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

// Serwist generates the service worker (src/app/sw.ts -> public/sw.js) for the PWA.
// It is disabled in development so hot reload stays fast and predictable.
const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
  reloadOnOnline: false,
  additionalPrecacheEntries: [{ url: "/~offline", revision: randomUUID() }],
});

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.pexels.com" }],
  },
  // An empty turbopack config keeps `next dev` (Turbopack) and `next build --webpack` (Serwist) side by side.
  turbopack: {},
};

export default withSerwist(nextConfig);
