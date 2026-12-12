import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Always emit static Open Graph / Twitter <meta> tags inside <head> (not streamed into <body>),
  // so WeChat, Weibo, QQ, and Xiaohongshu link crawlers reliably render the dark soundwave OG card.
  htmlLimitedBots: /.*/,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
