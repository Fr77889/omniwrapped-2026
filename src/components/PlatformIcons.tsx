"use client";

import React from "react";
import { PLATFORMS, PlatformId } from "@/types/music";

interface PlatformAppIconProps {
  platform: PlatformId;
  size?: number;
  className?: string;
}

const ICON_SRC: Record<PlatformId, string> = {
  netease: "/icons/netease.png",
  qq: "/icons/qq.png",
  spotify: "/icons/spotify.png",
  apple: "/icons/apple.png",
};

/**
 * Official 512x512 HD App Store icons downloaded locally under /public/icons/
 */
export function PlatformAppIcon({
  platform,
  size = 68,
  className = "",
}: PlatformAppIconProps) {
  const meta = PLATFORMS[platform];

  return (
    <span
      style={{ width: size, height: size }}
      className={`relative inline-flex items-center justify-center rounded-[23%] overflow-hidden select-none shrink-0 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.35)] ring-1 ring-black/10 ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={ICON_SRC[platform]}
        alt={meta.name}
        width={size}
        height={size}
        draggable={false}
        className="w-full h-full object-cover block"
      />
    </span>
  );
}
