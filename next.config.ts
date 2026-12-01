import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"] },
  // Inline the CSS into the HTML so the first paint does not wait on a stylesheet request.
  experimental: { agentUpgrade: "security", inlineCss: true },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  async redirects() {
    return [
      { source: "/windows-apps", destination: "/shipyard", permanent: true },
      { source: "/winstore", destination: "/shipyard", permanent: true },
      { source: "/store", destination: "/shipyard", permanent: true },
    ];
  },
};

export default nextConfig;
