"use client";

import React from "react";
import { PLATFORMS, PlatformBreakdownItem } from "@/types/music";

interface VinylDiscProps {
  size?: number;
  spinning?: boolean;
  centerTopText?: string;
  centerMainText?: string;
  centerSubText?: string;
  platformBreakdown?: PlatformBreakdownItem[];
  accentColor?: string;
}

export function VinylDisc({
  size = 216,
  spinning = true,
  centerTopText = "OMNIWRAPPED",
  centerMainText = "2026",
  centerSubText = "HI-RES",
  platformBreakdown = [],
  accentColor = "#F5C563",
}: VinylDiscProps) {
  // Build a subtle conic ring representing the 4 platforms' listening proportions
  const active = platformBreakdown.filter((p) => p.percentage > 0);
  let currentDeg = 0;
  const stops = active.map((p) => {
    const start = currentDeg;
    const end = currentDeg + (p.percentage / 100) * 360;
    currentDeg = end;
    return `${PLATFORMS[p.platform].color} ${start.toFixed(1)}deg ${end.toFixed(1)}deg`;
  });

  const ringGradient =
    stops.length > 0
      ? `conic-gradient(${stops.join(", ")})`
      : `conic-gradient(${accentColor} 0deg 360deg)`;

  const isCompact = size < 140;
  const normalizedAccent = accentColor.toLowerCase();
  const isFrostLabel = normalizedAccent === "#e2e8f0";
  const isGoldLabel = normalizedAccent === "#f5c563";
  const isLimeLabel = normalizedAccent === "#d4f06a";
  const isVioletLabel = normalizedAccent === "#a9abff";
  const isArcticLabel = normalizedAccent === "#7be4f8";
  const isEmberLabel = normalizedAccent === "#ff8368";
  const isDarkText =
    isFrostLabel ||
    isGoldLabel ||
    isLimeLabel ||
    isVioletLabel ||
    isArcticLabel ||
    isEmberLabel ||
    normalizedAccent === "#1db954" ||
    normalizedAccent === "#2ee86c" ||
    normalizedAccent === "#00b894" ||
    normalizedAccent === "#18c97e";

  const labelBackground = isFrostLabel
    ? "radial-gradient(circle at 30% 30%, #FFFFFF, #DCE7F5 68%, #A5B8D0 100%)"
    : isGoldLabel
    ? "radial-gradient(circle at 30% 30%, #F5C563, #B98322 78%, #6D480B 100%)"
    : isLimeLabel
    ? "radial-gradient(circle at 30% 30%, #ECFF9C, #C4E84A 68%, #587216 125%)"
    : isVioletLabel
    ? "radial-gradient(circle at 30% 30%, #D5D7FF, #9B9EFF 68%, #3B368A 125%)"
    : isArcticLabel
    ? "radial-gradient(circle at 30% 30%, #D9F9FF, #67DDF5 68%, #1C5A7A 125%)"
    : isEmberLabel
    ? "radial-gradient(circle at 30% 30%, #FFC3B4, #FF7357 68%, #7E241C 125%)"
    : `radial-gradient(circle at 30% 30%, ${accentColor}, ${accentColor} 64%, #111116 125%)`;

  return (
    <div
      className="relative flex items-center justify-center select-none shrink-0"
      style={{ width: size, height: size }}
    >
      {/* Ambient Outer Glow */}
      <div
        className="absolute -inset-3 rounded-full opacity-35 blur-2xl pointer-events-none"
        style={{ background: ringGradient }}
      />

      {/* Outer Proportion Rim */}
      <div
        className="relative w-full h-full rounded-full p-[3px] shadow-vinyl"
        style={{ background: ringGradient }}
      >
        {/* Spinning Vinyl Body */}
        <div
          className={`relative w-full h-full rounded-full vinyl-grooves overflow-hidden flex items-center justify-center ${
            spinning ? "animate-spin-slow" : ""
          }`}
        >
          {/* Specular Light Reflection */}
          <div className="absolute inset-0 vinyl-sheen pointer-events-none" />

          {/* Subtle Inner Grooves */}
          <div className="absolute inset-[14%] rounded-full border border-white/[0.06]" />
          <div className="absolute inset-[26%] rounded-full border border-white/[0.05]" />

          {/* Center Record Label — authentic LP layout: title above spindle hole, metric below */}
          <div
            className={`relative z-10 rounded-full flex flex-col items-center justify-between text-center shadow-inner border border-black/50 ${
              isCompact ? "py-[10%]" : "py-[13%]"
            }`}
            style={{
              width: isCompact ? "46%" : "44%",
              height: isCompact ? "46%" : "44%",
              background: labelBackground,
            }}
          >
            <span
              className={`font-extrabold leading-none uppercase ${
                isDarkText ? "text-black/80" : "text-white/90"
              } ${
                isCompact ? "text-[6px] tracking-[0.12em]" : "text-[8px] tracking-[0.18em]"
              }`}
            >
              {centerTopText}
            </span>

            {/* Center Spindle Hole */}
            <div
              className={`rounded-full bg-[#070709] border border-white/25 shadow-inner shrink-0 ${
                isCompact ? "w-2 h-2" : "w-3 h-3"
              }`}
            />

            <div className="flex flex-col items-center leading-none">
              <span
                className={`font-black tracking-tight tabular-nums leading-none ${
                  isDarkText ? "text-black" : "text-white"
                } ${
                  isCompact ? "text-[9px]" : "text-sm"
                }`}
              >
                {centerMainText}
              </span>
              {!isCompact && (
                <span
                  className={`text-[7px] font-bold tracking-[0.14em] leading-none mt-0.5 uppercase ${
                    isDarkText ? "text-black/75" : "text-white/85"
                  }`}
                >
                  {centerSubText}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
