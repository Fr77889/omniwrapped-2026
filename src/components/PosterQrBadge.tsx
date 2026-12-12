"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";

interface PosterQrBadgeProps {
  isLight?: boolean;
  size?: number;
  variant?: "default" | "receipt";
  fgColor?: string;
  bgColor?: string;
}

/**
 * Generates an inline PNG QR code pointing to the site homepage so exported posters
 * (via html-to-image) work reliably on mobile & WeChat long-press recognition with zero external requests.
 */
export function PosterQrBadge({
  isLight = false,
  size = 46,
  variant = "default",
  fgColor,
  bgColor,
}: PosterQrBadgeProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const darkHex = fgColor || (isLight ? "#0F172A" : "#121314");
  const lightHex = bgColor || "#FFFFFF";

  useEffect(() => {
    let active = true;
    const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
    const targetUrl =
      configuredUrl || (typeof window !== "undefined" ? window.location.origin : "");

    if (!targetUrl) return;

    QRCode.toDataURL(targetUrl, {
      width: 180,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: darkHex,
        light: lightHex,
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // ignore generation errors
      });

    return () => {
      active = false;
    };
  }, [darkHex, lightHex]);

  if (!qrDataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`shrink-0 ${
          variant === "receipt"
            ? "rounded-[3px] bg-black/10"
            : `rounded-lg ${isLight ? "bg-slate-200/70" : "bg-white/10"}`
        }`}
      />
    );
  }

  if (variant === "receipt") {
    return (
      <div
        style={{
          width: size,
          height: size,
          backgroundColor: lightHex,
          borderColor: `${darkHex}38`,
        }}
        className="rounded-[3px] p-[2px] border shrink-0"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={qrDataUrl}
          alt="扫码直达音轨合一"
          className="w-full h-full block"
        />
      </div>
    );
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`rounded-lg p-[3px] shrink-0 ${
        isLight
          ? "bg-white border border-slate-200/90 shadow-sm"
          : "bg-[#F5F6F2] shadow-[0_6px_18px_-6px_rgba(0,0,0,0.65)]"
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qrDataUrl}
        alt="扫码直达音轨合一"
        className="w-full h-full block rounded-[4px]"
      />
    </div>
  );
}
