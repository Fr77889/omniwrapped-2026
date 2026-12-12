"use client";

import React from "react";
import { Plane } from "lucide-react";
import { PLATFORMS } from "@/types/music";
import { SharedPosterDataProps } from "@/types/poster";
import { PosterQrBadge } from "@/components/PosterQrBadge";

export type BoardingPassTheme = "jal" | "ana" | "first";

export interface BoardingPassThemeConfig {
  name: string;
  dotColor: string;
  isDarkPass: boolean;
  exportBg: string;
  deskBg: string;
  passBg: string;
  stubBg: string;
  headerBg: string;
  headerText: string;
  ink: string;
  inkMuted: string;
  inkSubtle: string;
  rule: string;
  accentTracks: string;
  accentArtists: string;
  seatBg: string;
  qrBg: string;
  qrFg: string;
}

export const BOARDING_THEMES: Record<BoardingPassTheme, BoardingPassThemeConfig> = {
  jal: {
    name: "航司白红",
    dotColor: "#C8102E",
    isDarkPass: false,
    exportBg: "#16181D",
    deskBg:
      "radial-gradient(circle at 50% 14%, #272B34 0%, #15171C 74%, #0E1014 100%)",
    passBg: "#FAF9F6",
    stubBg: "#F4F2EC",
    headerBg: "#C8102E",
    headerText: "#FFFFFF",
    ink: "#14161A",
    inkMuted: "#555B66",
    inkSubtle: "#828894",
    rule: "rgba(20, 22, 26, 0.14)",
    accentTracks: "#C8102E",
    accentArtists: "#C8102E",
    seatBg: "rgba(200, 16, 46, 0.055)",
    qrBg: "#F4F2EC",
    qrFg: "#14161A",
  },
  ana: {
    name: "国际蓝白",
    dotColor: "#143A7B",
    isDarkPass: false,
    exportBg: "#101724",
    deskBg:
      "radial-gradient(circle at 50% 14%, #1F2D46 0%, #101724 74%, #0A0F18 100%)",
    passBg: "#F8FAFC",
    stubBg: "#F1F5F9",
    headerBg: "#123572",
    headerText: "#FFFFFF",
    ink: "#0F172A",
    inkMuted: "#475569",
    inkSubtle: "#7A899E",
    rule: "rgba(15, 23, 42, 0.14)",
    accentTracks: "#123572",
    accentArtists: "#1D4ED8",
    seatBg: "rgba(18, 53, 114, 0.055)",
    qrBg: "#F1F5F9",
    qrFg: "#0F172A",
  },
  first: {
    name: "头等舱黑",
    dotColor: "#1F2229",
    isDarkPass: true,
    exportBg: "#D2D5DC",
    deskBg:
      "radial-gradient(circle at 50% 14%, #E6E8EE 0%, #D0D4DC 74%, #C0C5CF 100%)",
    passBg: "#17191E",
    stubBg: "#131519",
    headerBg: "#23262E",
    headerText: "#F3F3EE",
    ink: "#F3F3EE",
    inkMuted: "#A2A6B0",
    inkSubtle: "#727783",
    rule: "rgba(243, 243, 238, 0.14)",
    accentTracks: "#D4F06A",
    accentArtists: "#A9ABFF",
    seatBg: "rgba(255, 255, 255, 0.045)",
    qrBg: "#F3F3EE",
    qrFg: "#14161A",
  },
};

export interface BoardingPassPosterProps extends SharedPosterDataProps {
  boardingTheme: BoardingPassTheme;
}

// Compact boarding-stub barcode widths inside viewBox 0 0 166 18
const STUB_BARCODE: [number, number][] = [
  [0, 2], [4, 1], [7, 3], [12, 1], [15, 2], [19, 2], [23, 1], [26, 3],
  [31, 1], [34, 2], [38, 1], [41, 2], [45, 3], [50, 1], [53, 2], [57, 1],
  [60, 2], [64, 3], [69, 1], [72, 1], [75, 2], [79, 3], [84, 1], [87, 2],
  [91, 1], [94, 3], [99, 2], [103, 1], [106, 2], [110, 1], [113, 3], [118, 1],
  [121, 2], [125, 2], [129, 1], [132, 3], [137, 1], [140, 2], [144, 1], [147, 2],
  [151, 3], [156, 1], [159, 2], [163, 2],
];

/**
 * True transparent concave semicircular notch bridge between main ticket and stub.
 * Allows any gradient tabletop background to show cleanly through both cutouts.
 */
function PerforationNotchBridge({
  topColor,
  bottomColor,
  dashColor,
}: {
  topColor: string;
  bottomColor: string;
  dashColor: string;
}) {
  return (
    <svg
      viewBox="0 0 400 18"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="block w-full h-[18px] shrink-0 -my-[0.5px]"
    >
      {/* Upper half matching main ticket paper with top half of concave notches */}
      <path
        d="M0,0 L400,0 A9,9 0 0,0 391,9 L9,9 A9,9 0 0,0 0,0 Z"
        fill={topColor}
      />
      {/* Lower half matching stub paper with bottom half of concave notches */}
      <path
        d="M9,9 L391,9 A9,9 0 0,0 400,18 L0,18 A9,9 0 0,0 9,9 Z"
        fill={bottomColor}
      />
      {/* Crisp perforated tear line across the center */}
      <line
        x1="16"
        y1="9"
        x2="384"
        y2="9"
        stroke={dashColor}
        strokeWidth="1.25"
        strokeDasharray="4.5 4"
      />
    </svg>
  );
}

export const BoardingPassPoster = React.forwardRef<
  HTMLDivElement,
  BoardingPassPosterProps
>(function BoardingPassPoster(
  {
    mode,
    boardingTheme,
    ratio,
    userName,
    totalMinutes,
    totalHours,
    activePlatformCount,
    uniqueCount,
    platformBreakdown,
    items,
    hideStats = false,
  },
  ref
) {
  const cfg = BOARDING_THEMES[boardingTheme];
  const isStory = ratio === "story";
  const accent = mode === "artists" ? cfg.accentArtists : cfg.accentTracks;

  const topItems = items.slice(0, 10);
  const champion = topItems[0];
  const runnerUps = topItems.slice(1);

  const cleanUserName =
    userName.trim() && userName.trim() !== "我的" ? userName.trim() : "";
  const defaultTitle =
    mode === "tracks" ? "2026 年度歌曲总榜" : "2026 年度歌手总榜";
  const boardTag = mode === "tracks" ? "歌曲总榜" : "歌手总榜";
  const unitLabel = mode === "tracks" ? "首" : "位";
  const championLabel = mode === "tracks" ? "年度单曲" : "年度歌手";

  const championSizeClass = (() => {
    const len = champion?.primaryText.length || 0;
    if (isStory) {
      if (len <= 8) return "text-[25px] sm:text-[28px]";
      if (len <= 14) return "text-[20.5px] sm:text-[23px]";
      return "text-[17.5px] sm:text-[19.5px]";
    }
    if (len <= 8) return "text-[22px] sm:text-[25px]";
    if (len <= 14) return "text-[18.5px] sm:text-[20.5px]";
    return "text-[16px] sm:text-[17.5px]";
  })();

  return (
    <div
      ref={ref}
      style={{
        background: cfg.deskBg,
        maxWidth: isStory ? 410 : 440,
        minHeight: isStory ? 732 : 588,
      }}
      className={`relative w-full rounded-[22px] overflow-hidden select-none flex flex-col justify-center items-center ${
        isStory ? "px-4 py-5 sm:px-5 sm:py-6" : "px-3.5 py-3.5 sm:px-4 sm:py-4"
      }`}
    >
      {/* BOARDING PASS + STUB CONTAINER WITH CONTINUOUS DROP SHADOW AROUND NOTCHES */}
      <div
        className="relative z-10 w-full flex-1 flex flex-col"
        style={{
          filter: cfg.isDarkPass
            ? "drop-shadow(0 18px 28px rgba(15, 16, 22, 0.34))"
            : "drop-shadow(0 20px 34px rgba(0, 0, 0, 0.52))",
        }}
      >
        {/* TOP MAIN TICKET SECTION */}
        <div
          style={{
            backgroundColor: cfg.passBg,
            color: cfg.ink,
          }}
          className="w-full flex-1 rounded-t-[14px] overflow-hidden flex flex-col justify-between"
        >
          {/* Airline Colored Top Strip */}
          <div
            style={{
              backgroundColor: cfg.headerBg,
              color: cfg.headerText,
            }}
            className="px-4 sm:px-5 py-2 flex items-center justify-between gap-2"
          >
            <div className="inline-flex items-center gap-1.5 min-w-0">
              <Plane
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: cfg.isDarkPass ? accent : cfg.headerText }}
              />
              <span className="text-[10px] font-mono font-black tracking-[0.16em] uppercase truncate">
                OMNIWRAPPED AIR · BOARDING PASS
              </span>
            </div>
            <span
              className="text-[9.5px] font-mono font-bold tracking-[0.12em] shrink-0 opacity-90"
              style={{ color: cfg.isDarkPass ? accent : cfg.headerText }}
            >
              OW-2026
            </span>
          </div>

          {/* Main Ticket Body */}
          <div
            className={`flex-1 flex flex-col justify-between ${
              isStory ? "px-5 py-3.5 sm:px-[22px] sm:py-4" : "px-4 py-2.5 sm:px-5 sm:py-3"
            }`}
          >
            {/* 1. PASSENGER / TITLE + ROUTE HEADER + ENLARGED MINUTES */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[8.5px] font-mono font-bold tracking-[0.16em] uppercase"
                  style={{ color: cfg.inkSubtle }}
                >
                  {cleanUserName ? `PASSENGER · ${boardTag}` : "ANNUAL FLIGHT LOG"}
                </span>
                <div
                  className="inline-flex items-center gap-1.5 text-[9.5px] font-mono font-extrabold tracking-[0.08em]"
                  style={{ color: cfg.inkMuted }}
                >
                  <span>2026.01</span>
                  <Plane className="w-2.5 h-2.5" style={{ color: accent }} />
                  <span>2026.12</span>
                </div>
              </div>

              <div className="mt-1 flex items-center justify-between gap-2">
                {cleanUserName ? (
                  <div
                    className="flex items-baseline min-w-0 text-[15px] sm:text-[17px] font-black tracking-tight"
                    style={{ color: cfg.ink }}
                  >
                    <span className="truncate">{cleanUserName}</span>
                    <span className="shrink-0">的 2026 年度报告</span>
                  </div>
                ) : (
                  <div
                    className="text-[15.5px] sm:text-[17px] font-black tracking-tight truncate"
                    style={{ color: cfg.ink }}
                  >
                    {defaultTitle}
                  </div>
                )}
              </div>

              {/* Aviation Metric Strip */}
              <div className="mt-2 flex items-baseline justify-between gap-2 flex-wrap">
                {hideStats ? (
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span
                      className={`font-black tracking-tight leading-none ${
                        isStory ? "text-[26px] sm:text-[29px]" : "text-[23px] sm:text-[26px]"
                      }`}
                      style={{ color: accent }}
                    >
                      TOP {topItems.length}
                    </span>
                    <span className="text-[11px] font-bold" style={{ color: cfg.inkMuted }}>
                      精选航程
                    </span>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-[11px] font-medium" style={{ color: cfg.inkMuted }}>
                      听了
                    </span>
                    <span
                      className={`font-black tracking-tight leading-none ${
                        isStory ? "text-[29px] sm:text-[33px]" : "text-[26px] sm:text-[29px]"
                      }`}
                      style={{ color: accent }}
                    >
                      {totalMinutes.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-bold" style={{ color: cfg.inkMuted }}>
                      分钟
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-3 font-mono tabular-nums text-right">
                  {hideStats ? (
                    <div>
                      <div className="text-[7.5px] tracking-[0.14em]" style={{ color: cfg.inkSubtle }}>
                        CLASS
                      </div>
                      <div className="text-[11px] font-extrabold leading-tight" style={{ color: cfg.ink }}>
                        FIRST
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-[7.5px] tracking-[0.14em]" style={{ color: cfg.inkSubtle }}>
                        FLIGHT HRS
                      </div>
                      <div className="text-[11px] font-extrabold leading-tight" style={{ color: cfg.ink }}>
                        {totalHours}H
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="text-[7.5px] tracking-[0.14em]" style={{ color: cfg.inkSubtle }}>
                      GATES
                    </div>
                    <div className="text-[11px] font-extrabold leading-tight" style={{ color: cfg.ink }}>
                      {activePlatformCount} 平台
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. SEAT 1A · NO.1 PRIORITY SPOTLIGHT */}
            {champion && (
              <div
                className={`rounded-lg border ${
                  isStory ? "mt-3 px-3 py-2.5" : "mt-2 px-3 py-2"
                }`}
                style={{
                  borderColor: cfg.isDarkPass ? `${accent}40` : `${accent}35`,
                  backgroundColor: cfg.seatBg,
                }}
              >
                <div className="flex items-center gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5">
                        <span
                          className="px-1.5 py-[1px] rounded-[3px] text-[9px] font-mono font-black tracking-[0.12em]"
                          style={{
                            backgroundColor: accent,
                            color: cfg.isDarkPass ? "#111214" : "#FFFFFF",
                          }}
                        >
                          SEAT 1A · NO.1
                        </span>
                        <span
                          className="text-[10px] font-bold tracking-[0.1em]"
                          style={{ color: cfg.inkMuted }}
                        >
                          {championLabel}
                        </span>
                      </div>
                      {!hideStats && (
                        <div className="font-mono tabular-nums text-right">
                          <span className="text-[11.5px] font-extrabold" style={{ color: cfg.ink }}>
                            {champion.totalMinutes.toLocaleString()}分
                          </span>
                          <span className="text-[9.5px] ml-1.5" style={{ color: cfg.inkSubtle }}>
                            {champion.totalPlays}次
                          </span>
                        </div>
                      )}
                    </div>

                    <div
                      className={`mt-1 font-black tracking-tight leading-[1.14] truncate ${championSizeClass}`}
                      style={{ color: cfg.ink }}
                    >
                      {champion.primaryText}
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold truncate" style={{ color: cfg.inkMuted }}>
                        {champion.secondaryText ||
                          (champion.crossPlatformCount >= 2
                            ? `跨 ${champion.crossPlatformCount} 平台登机`
                            : "头等舱首选")}
                      </span>
                      <div className="inline-flex items-center gap-1.5 shrink-0">
                        <span className="inline-flex items-center gap-0.5">
                          {champion.distinctPlatforms.map((pid) => (
                            <span
                              key={pid}
                              className="w-1.5 h-1.5 rounded-full inline-block"
                              style={{ backgroundColor: PLATFORMS[pid].color }}
                            />
                          ))}
                        </span>
                        <span className="text-[9.5px] font-mono" style={{ color: cfg.inkSubtle }}>
                          {champion.distinctPlatforms
                            .map((pid) => PLATFORMS[pid].shortName)
                            .join(" · ")}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 3. CABIN MANIFEST (#2 - #10) */}
            {runnerUps.length > 0 && (
              <div className={isStory ? "mt-3" : "mt-2"}>
                <div
                  className="flex items-center justify-between text-[8.5px] font-mono font-bold tracking-[0.14em] uppercase pb-1 border-b"
                  style={{ color: cfg.inkSubtle, borderColor: cfg.rule }}
                >
                  <span>MANIFEST · 02–{String(topItems.length).padStart(2, "0")}</span>
                  <span>共 {uniqueCount} {unitLabel}上榜</span>
                </div>

                <div>
                  {runnerUps.map((item, idx) => {
                    const rank = idx + 2;
                    const isPodium = rank <= 3;

                    return (
                      <div
                        key={item.id}
                        style={{
                          borderTopWidth: idx === 0 ? 0 : 1,
                          borderColor: cfg.rule,
                        }}
                        className={`flex items-center justify-between gap-2 ${
                          isStory ? "py-[6px]" : "py-[4px]"
                        }`}
                      >
                        <div className="flex items-baseline gap-2 min-w-0 flex-1">
                          <span
                            className={`font-mono tabular-nums w-4 shrink-0 ${
                              isPodium ? "text-[11px] font-black" : "text-[10px] font-semibold"
                            }`}
                            style={{ color: isPodium ? accent : cfg.inkSubtle }}
                          >
                            {String(rank).padStart(2, "0")}
                          </span>

                          {!isStory ? (
                            <div className="flex items-baseline gap-1.5 min-w-0 flex-1">
                              <span
                                className={`font-extrabold tracking-tight truncate ${
                                  isPodium ? "text-[13.5px]" : "text-[12.5px]"
                                }`}
                                style={{ color: cfg.ink }}
                              >
                                {item.primaryText}
                              </span>
                              {item.secondaryText && (
                                <span
                                  className="text-[10px] truncate shrink-0 max-w-[30%]"
                                  style={{ color: cfg.inkMuted }}
                                >
                                  {item.secondaryText}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-0.5 shrink-0 self-center">
                                {item.distinctPlatforms.map((pid) => (
                                  <span
                                    key={pid}
                                    className="w-1.5 h-1.5 rounded-full inline-block"
                                    style={{ backgroundColor: PLATFORMS[pid].color }}
                                  />
                                ))}
                              </span>
                            </div>
                          ) : (
                            <div className="min-w-0 flex-1">
                              <div
                                className={`font-extrabold tracking-tight leading-snug truncate ${
                                  isPodium ? "text-[14.5px]" : "text-[13px]"
                                }`}
                                style={{ color: cfg.ink }}
                              >
                                {item.primaryText}
                              </div>
                              <div
                                className="text-[9.5px] leading-tight mt-0.5 truncate flex items-center gap-1.5"
                                style={{ color: cfg.inkMuted }}
                              >
                                <span className="inline-flex items-center gap-0.5 shrink-0">
                                  {item.distinctPlatforms.map((pid) => (
                                    <span
                                      key={pid}
                                      className="w-1.5 h-1.5 rounded-full inline-block"
                                      style={{ backgroundColor: PLATFORMS[pid].color }}
                                    />
                                  ))}
                                </span>
                                <span className="truncate">
                                  {item.secondaryText ||
                                    item.distinctPlatforms
                                      .map((pid) => PLATFORMS[pid].shortName)
                                      .join(" · ")}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        {!hideStats && (
                          <div className="text-right shrink-0 font-mono tabular-nums leading-tight">
                            <span className="text-[10.5px] font-bold" style={{ color: cfg.ink }}>
                              {item.totalMinutes.toLocaleString()}分
                            </span>
                            <span className="text-[9px] ml-1.5" style={{ color: cfg.inkSubtle }}>
                              {item.totalPlays}次
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* REAL CONCAVE SEMICIRCULAR TEAR-OFF PERFORATION BRIDGE */}
        <PerforationNotchBridge
          topColor={cfg.passBg}
          bottomColor={cfg.stubBg}
          dashColor={cfg.isDarkPass ? "rgba(243,243,238,0.26)" : "rgba(20,22,26,0.24)"}
        />

        {/* BOTTOM TEAR-OFF BOARDING STUB */}
        <div
          style={{
            backgroundColor: cfg.stubBg,
            color: cfg.ink,
          }}
          className={`w-full rounded-b-[14px] ${
            isStory ? "px-5 pt-2 pb-4 sm:px-[22px]" : "px-4 pt-1.5 pb-3 sm:px-5"
          }`}
        >
          {/* 4-Platform Proportion Bar inside Stub */}
          <div className="mb-2.5">
            <div
              className="h-[3.5px] w-full rounded-full overflow-hidden flex"
              style={{
                backgroundColor: cfg.isDarkPass
                  ? "rgba(255,255,255,0.12)"
                  : "rgba(15,23,42,0.1)",
              }}
            >
              {platformBreakdown.map((p) =>
                p.percentage > 0 ? (
                  <div
                    key={p.platform}
                    style={{
                      width: `${p.percentage}%`,
                      backgroundColor: PLATFORMS[p.platform].color,
                    }}
                    className="h-full"
                  />
                ) : null
              )}
            </div>
            <div
              className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[9px] font-mono tabular-nums"
              style={{ color: cfg.inkMuted }}
            >
              {platformBreakdown
                .filter((p) => p.minutes > 0)
                .map((p) => (
                  <span key={p.platform} className="inline-flex items-center gap-1">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: PLATFORMS[p.platform].color }}
                    />
                    {PLATFORMS[p.platform].shortName} {p.percentage.toFixed(0)}%
                  </span>
                ))}
            </div>
          </div>

          {/* Stub Barcode + QR */}
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <svg
                viewBox="0 0 166 18"
                aria-hidden="true"
                className="w-full max-w-[154px] h-[17px] block"
                preserveAspectRatio="none"
              >
                {STUB_BARCODE.map(([x, w], i) => (
                  <rect
                    key={i}
                    x={x}
                    y={0}
                    width={w}
                    height={18}
                    fill={cfg.ink}
                    opacity={0.86}
                  />
                ))}
              </svg>
              <div
                className="mt-1 text-[8.5px] font-mono tracking-[0.16em] uppercase truncate"
                style={{ color: cfg.inkSubtle }}
              >
                OW2026 · GATE 0{Math.max(1, activePlatformCount)} · 音轨合一
              </div>
              <div
                className="mt-0.5 text-[9px] truncate"
                style={{ color: cfg.inkMuted }}
              >
                扫码领取你的 2026 年度登机牌
              </div>
            </div>

            <PosterQrBadge
              variant="receipt"
              fgColor={cfg.qrFg}
              bgColor={cfg.qrBg}
              size={isStory ? 48 : 44}
            />
          </div>
        </div>
      </div>
    </div>
  );
});
