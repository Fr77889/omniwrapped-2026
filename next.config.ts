import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Always emit static Open Graph / Twitter <meta> tags inside <head> (not streamed into <body>),
  // so WeChat, Weibo, QQ, and Xiaohongshu link crawlers reliably render the dark soundwave OG card.
  htmlLimitedBots: /.*/,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/art/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/icons/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
