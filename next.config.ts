import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// Pages that have a Markdown version for AI agents (lib/agent-pages.tsx).
const PAGES = "guides|guides/.*|shipyard|shipyard/.*|work/.*|resume|achievements|infra";
const wantsMarkdown = [{ type: "header" as const, key: "accept", value: "(.*)text/markdown(.*)" }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"] },
  // Inline the CSS into the HTML so the first paint does not wait on a stylesheet request.
  experimental: { agentUpgrade: "security", inlineCss: true },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // The Markdown copies are for agents to read, not for search engines to list beside the real page.
      { source: "/:path*.md", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      { source: "/md/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/index.md", destination: "/md/home" },
        { source: "/:path*.md", destination: "/md/:path*" },
        { source: "/", has: wantsMarkdown, destination: "/md/home" },
        { source: `/:path((?!.*\\.md$)(?:${PAGES}))`, has: wantsMarkdown, destination: "/md/:path" },
      ],
      afterFiles: [],
      fallback: [],
    };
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
