import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

function getSiteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return new URL(configured.startsWith("http") ? configured : `https://${configured}`);
  }
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return new URL(`https://${vercelProd}`);
  }
  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return new URL(`https://${vercelUrl}`);
  }
  return new URL("http://localhost:3000");
}

const SITE_TITLE = "音轨合一 · OmniWrapped 2026 | 全平台年度听歌报告汇总";
const SHARE_TITLE = "音轨合一 · 2026 多平台年度听歌总榜";
const SITE_DESCRIPTION =
  "整合网易云音乐、QQ音乐、Spotify 与 Apple Music 年度听歌数据，自动合并跨平台重复歌曲与歌手，一键生成 2026 TOP 10 分享海报。";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#121314",
};

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: "音轨合一 · OmniWrapped 2026",
  authors: [{ name: "ISO7", url: "https://github.com/Fr77889" }],
  creator: "ISO7",
  icons: {
    icon: [{ url: "/icon-512.png", sizes: "512x512", type: "image/png" }],
    apple: [{ url: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "音轨合一",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: "/",
    siteName: "音轨合一 · OmniWrapped 2026",
    title: SHARE_TITLE,
    description: SITE_DESCRIPTION,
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
    title: SHARE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/og-cover.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="min-h-screen bg-[#121314] text-[#F2F3EE] selection:bg-[#D4F06A]/30 selection:text-[#D4F06A]">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
