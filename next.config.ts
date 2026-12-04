/*
 * Author: Hardy Ahuja
 * Student ID: 000978668
 * Date: December 2026
 * Description: This file configures the Next.js build and runtime for the
 * IMR movie catalog. It takes no runtime input and is read once by the Next.js
 * CLI when the dev server starts or when "next build" runs. It processes that
 * input by enabling React strict mode, so hooks are double-invoked in
 * development and side effect bugs surface early. It also sets a small set of security
 * response headers that every page inherits, and it quiets webpack's build
 * cache performance notices so the build log only shows real problems. The
 * output is a typed NextConfig object exported as the default module value.
 */

import type { NextConfig } from "next";

// ---------------------------------------------------------------------------
// Security headers applied to every route
// ---------------------------------------------------------------------------
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // The bundled catalog snapshot makes webpack's cache print "Serializing big
  // strings" performance hints on a cold build. They are not errors, so only
  // genuine errors from webpack's internal logger are shown.
  webpack(config) {
    config.infrastructureLogging = { ...config.infrastructureLogging, level: "error" };
    return config;
  },
};

export default nextConfig;
