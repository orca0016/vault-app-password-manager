import type { NextConfig } from "next";

/**
 * Two build targets:
 *  - NEXT_OUTPUT=export  -> fully static bundle in ./out (used by Capacitor / GitHub Actions)
 *  - default             -> regular Next.js server build (used by the web preview)
 */
const isStaticExport = process.env.NEXT_OUTPUT === "export";

const nextConfig: NextConfig = {
  ...(isStaticExport ? { output: "export" as const } : {}),
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
};

export default nextConfig;
