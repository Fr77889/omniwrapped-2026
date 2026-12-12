import type { Metadata } from "next";
import React from "react";

export const metadata: Metadata = {
  title: "制作我的 2026 多平台总榜 | 音轨合一 · OmniWrapped 2026",
  description:
    "上传网易云、QQ音乐、Spotify、Apple Music 年度报告截图，生成你的 2026 歌曲与歌手 TOP 10 海报。",
  openGraph: {
    title: "制作我的 2026 多平台听歌总榜 · 音轨合一",
    description:
      "支持声波海报、合账小票、黑胶封底、复古磁带、登机牌 5 种风格，一键导出分享。",
    url: "/studio",
    images: [
      {
        url: "/og-cover.jpg",
        width: 1200,
        height: 630,
        alt: "音轨合一 · 2026 多平台年度听歌总榜",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "制作我的 2026 多平台听歌总榜 · 音轨合一",
    description:
      "支持声波海报、合账小票、黑胶封底、复古磁带、登机牌 5 种风格，一键导出分享。",
    images: ["/og-cover.jpg"],
  },
};

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
