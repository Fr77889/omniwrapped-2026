"use client";

import React from "react";
import { PLATFORMS } from "@/types/music";
import { PosterPlatformShare, SharedPosterDataProps } from "@/types/poster";
import { PosterQrBadge } from "@/components/PosterQrBadge";

export type VinylSleeveTheme = "kraft" | "obsidian" | "ivory";

export interface VinylThemeConfig {
  name: string;
  dotColor: string;
  isDarkSleeve: boolean;
  exportBg: string;
  deskBg: string;
  sleeveBg: string;
  sleeveBorder: string;
  ink: string;
  inkMuted: string;
  inkSubtle: string;
  rule: string;
  accentLight: string;
  accentTracks: string;
  accentArtists: string;
  qrBg: string;
  qrFg: string;
}

export const VINYL_THEMES: Record<VinylSleeveTheme, VinylThemeConfig> = {
  kraft: {
    name: "牛皮纸套",
    dotColor: "#D8C8AE",
    isDarkSleeve: false,
    exportBg: "#171614",
    deskBg:
      "radial-gradient(circle at 50% 10%, #2C2924 0%, #171614 72%, #100F0D 100%)",
    sleeveBg:
      "linear-gradient(155deg, #E5DAC5 0%, #DDD0B9 52%, #D4C5AA 100%)",
    sleeveBorder: "rgba(68, 52, 34, 0.25)",
    ink: "#1E1915",
    inkMuted: "#5B4F43",
    inkSubtle: "#7E7060",
    rule: "rgba(30, 25, 21, 0.2)",
    accentLight: "#B63A2C",
    accentTracks: "#B63A2C",
    accentArtists: "#B63A2C",
    qrBg: "#EAE1CF",
    qrFg: "#1E1915",
  },
  obsidian: {
    name: "雾面黑胶",
    dotColor: "#23252A",
    isDarkSleeve: true,
    exportBg: "#D0CCC3",
    deskBg:
      "radial-gradient(circle at 50% 10%, #E3DFD6 0%, #CEC9BF 74%, #BDB8AD 100%)",
    sleeveBg:
      "linear-gradient(155deg, #1B1C20 0%, #151619 55%, #111215 100%)",
    sleeveBorder: "rgba(255, 255, 255, 0.14)",
    ink: "#F3F2EC",
    inkMuted: "#A5A59D",
    inkSubtle: "#76766F",
    rule: "rgba(243, 242, 236, 0.16)",
    accentLight: "#D4F06A",
    accentTracks: "#D4F06A",
    accentArtists: "#A9ABFF",
    qrBg: "#F3F2EC",
    qrFg: "#151619",
  },
  ivory: {
    name: "奶白初版",
    dotColor: "#F3EFE6",
    isDarkSleeve: false,
    exportBg: "#141821",
    deskBg:
      "radial-gradient(circle at 50% 10%, #242C3D 0%, #141821 74%, #0E1118 100%)",
    sleeveBg:
      "linear-gradient(155deg, #F7F4EC 0%, #F1EDE2 52%, #EAE4D7 100%)",
    sleeveBorder: "rgba(15, 23, 42, 0.16)",
    ink: "#141821",
    inkMuted: "#4B5565",
    inkSubtle: "#7C8594",
    rule: "rgba(20, 24, 33, 0.16)",
    accentLight: "#1D4ED8",
    accentTracks: "#1D4ED8",
    accentArtists: "#4338CA",
    qrBg: "#F7F4EC",
    qrFg: "#141821",
  },
};

export interface VinylPosterProps extends SharedPosterDataProps {
  vinylTheme: VinylSleeveTheme;
}

/**
 * Vector upper half of a 12-inch vinyl LP peeking out of the top sleeve opening,
 * with a real 4-platform segmented center label showing listening share.
 */
function PeekingVinylDisc({
  breakdown,
  isStory,
}: {
  breakdown: PosterPlatformShare[];
  isStory: boolean;
}) {
  const cx = 120;
  const cy = 98;
  const labelRadius = 42;
  const circumference = 2 * Math.PI * labelRadius;
  // Visible arc above sleeve lip (y = 82): from -158deg to -22deg = 136deg
  const visibleArc = (136 / 360) * circumference;

  const activeSegments = breakdown.filter((p) => p.percentage > 0);
  let cumulative = 0;

  return (
    <div className="relative w-full flex items-end justify-center pointer-events-none select-none -mb-[1px]">
      <svg
        viewBox="0 0 240 82"
        className={`h-auto block ${
          isStory ? "w-[74%] max-w-[258px]" : "w-[62%] max-w-[214px]"
        }`}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="lpBodyGrad" cx="50%" cy="100%" r="90%">
            <stop offset="0%" stopColor="#2A2C33" />
            <stop offset="48%" stopColor="#121317" />
            <stop offset="86%" stopColor="#1D1F25" />
            <stop offset="100%" stopColor="#0A0B0D" />
          </radialGradient>
          <linearGradient id="lpSheen" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.24)" />
            <stop offset="30%" stopColor="rgba(255,255,255,0)" />
            <stop offset="70%" stopColor="rgba(255,255,255,0)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.16)" />
          </linearGradient>
        </defs>

        {/* Main black vinyl body (top edge sits cleanly at y=6, fully unclipped) */}
        <circle cx={cx} cy={cy} r={92} fill="url(#lpBodyGrad)" stroke="#383B44" strokeWidth="1" />
        {/* Specular highlight sweep */}
        <circle cx={cx} cy={cy} r={91} fill="url(#lpSheen)" />

        {/* Micro-groove concentric tracks */}
        {[85, 79, 73, 67, 61, 55].map((r) => (
          <circle
            key={r}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.09)"
            strokeWidth="0.7"
          />
        ))}

        {/* Inner dark label backing */}
        <circle cx={cx} cy={cy} r={50} fill="#141518" stroke="rgba(255,255,255,0.14)" strokeWidth="0.9" />

        {/* 4-Platform Proportional Arc spanning exact visible 136deg sleeve opening */}
        {activeSegments.length > 0 ? (
          activeSegments.map((seg) => {
            const len = (seg.percentage / 100) * visibleArc;
            const offset = -cumulative;
            cumulative += len;
            return (
              <circle
                key={seg.platform}
                cx={cx}
                cy={cy}
                r={labelRadius}
                fill="none"
                stroke={PLATFORMS[seg.platform].color}
                strokeWidth="10.5"
                strokeDasharray={`${Math.max(len - 1.1, 0.5)} ${circumference}`}
                strokeDashoffset={offset}
                transform={`rotate(-158 ${cx} ${cy})`}
              />
            );
          })
        ) : (
          <circle
            cx={cx}
            cy={cy}
            r={labelRadius}
            fill="none"
            stroke="#D4F06A"
            strokeWidth="10.5"
          />
        )}

        {/* Inner label paper core */}
        <circle cx={cx} cy={cy} r={31} fill="#18191D" />
        <text
          x={cx}
          y={77}
          textAnchor="middle"
          fill="rgba(255,255,255,0.78)"
          fontSize="7"
          fontWeight="800"
          letterSpacing="1.8"
        >
          LP · 2026
        </text>
      </svg>
    </div>
  );
}

export const VinylPoster = React.forwardRef<HTMLDivElement, VinylPosterProps>(
  function VinylPoster(
    {
      mode,
      vinylTheme,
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
    const cfg = VINYL_THEMES[vinylTheme];
    const isStory = ratio === "story";
    const accent = mode === "artists" ? cfg.accentArtists : cfg.accentTracks;

    const topItems = items.slice(0, 10);
    const champion = topItems[0];
    const sideA = topItems.slice(1, 5); // #2 - #5
    const sideB = topItems.slice(5, 10); // #6 - #10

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
        if (len <= 8) return "text-[26px] sm:text-[29px]";
        if (len <= 14) return "text-[21px] sm:text-[24px]";
        return "text-[18px] sm:text-[20px]";
      }
      if (len <= 8) return "text-[22px] sm:text-[25px]";
      if (len <= 14) return "text-[18.5px] sm:text-[21px]";
      return "text-[16px] sm:text-[18px]";
    })();

    const renderTrackRow = (item: SharedPosterDataProps["items"][number], rank: number, isFirstInSide: boolean) => {
      const isPodium = rank <= 3;
      return (
        <div
          key={item.id}
          style={{
            borderTopWidth: isFirstInSide ? 0 : 1,
            borderColor: cfg.rule,
          }}
          className={`flex items-center justify-between gap-2 ${
            isStory ? "py-[6px]" : "py-[4px]"
          }`}
        >
          <div className="flex items-baseline gap-2 min-w-0 flex-1">
            <span
              className={`tabular-nums font-mono w-5 shrink-0 ${
                isPodium ? "text-[11px] font-black" : "text-[10px] font-semibold"
              }`}
              style={{ color: isPodium ? accent : cfg.inkSubtle }}
            >
              {rank <= 5 ? `A${rank}` : `B${rank - 5}`}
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
            <div className="text-right shrink-0 tabular-nums leading-tight">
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
    };

    return (
      <div
        ref={ref}
        style={{
          background: cfg.deskBg,
          maxWidth: isStory ? 410 : 440,
          minHeight: isStory ? 732 : 588,
        }}
        className={`relative w-full rounded-[22px] overflow-hidden select-none flex flex-col justify-end items-center ${
          isStory ? "px-4 pt-4 pb-5 sm:px-5 sm:pb-6" : "px-3.5 pt-2.5 pb-3.5 sm:px-4 sm:pb-4"
        }`}
      >
        {/* PEEKING 12-INCH VINYL LP WITH 4-PLATFORM RING */}
        <PeekingVinylDisc breakdown={platformBreakdown} isStory={isStory} />

        {/* CARDBOARD LP SLEEVE JACKET */}
        <div
          style={{
            background: cfg.sleeveBg,
            borderColor: cfg.sleeveBorder,
            color: cfg.ink,
            boxShadow: cfg.isDarkSleeve
              ? "0 -8px 20px rgba(0,0,0,0.38), 0 18px 34px rgba(15,16,20,0.34)"
              : "0 -8px 22px rgba(0,0,0,0.45), 0 20px 36px rgba(0,0,0,0.52)",
          }}
          className={`relative z-10 w-full flex-1 rounded-[10px] border flex flex-col justify-between overflow-hidden ${
            isStory ? "px-5 py-4 sm:px-[22px] sm:py-5" : "px-4 py-3 sm:px-5 sm:py-3.5"
          }`}
        >
          {/* Subtle top cardboard sleeve opening lip & sheen */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[3px] pointer-events-none"
            style={{
              background: cfg.isDarkSleeve
                ? "linear-gradient(90deg, rgba(255,255,255,0.06), rgba(255,255,255,0.2), rgba(255,255,255,0.06))"
                : "linear-gradient(90deg, rgba(255,255,255,0.3), rgba(255,255,255,0.75), rgba(255,255,255,0.3))",
            }}
          />

          {/* 1. SLEEVE HEADER */}
          <div className="relative z-10">
            <div
              className="flex items-center justify-between text-[8.5px] font-mono tracking-[0.16em] uppercase"
              style={{ color: cfg.inkSubtle }}
            >
              <span>OW-LP2026 · STEREO 33⅓ RPM</span>
              <span>{cleanUserName ? boardTag : "LIMITED EDITION"}</span>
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

              <span
                className="text-[9px] font-mono font-bold px-1.5 py-[1px] rounded-[3px] border shrink-0"
                style={{ borderColor: cfg.rule, color: cfg.inkMuted }}
              >
                {activePlatformCount} 平台
              </span>
            </div>

            {/* Minutes + 4-Platform Legend */}
            <div className="mt-1.5 flex items-baseline justify-between gap-2 flex-wrap">
              {hideStats ? (
                <>
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span
                      className={`font-black tracking-tight leading-none ${
                        isStory ? "text-[25px] sm:text-[28px]" : "text-[22px] sm:text-[25px]"
                      }`}
                      style={{ color: accent }}
                    >
                      TOP {topItems.length}
                    </span>
                    <span className="text-[11px] font-semibold" style={{ color: cfg.inkMuted }}>
                      年度收录
                    </span>
                  </div>
                  <span className="text-[10px] font-mono tabular-nums" style={{ color: cfg.inkSubtle }}>
                    LP 2026 · 共 {uniqueCount} {unitLabel}
                  </span>
                </>
              ) : (
                <>
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-[11px] font-medium" style={{ color: cfg.inkMuted }}>
                      听了
                    </span>
                    <span
                      className={`font-black tracking-tight leading-none ${
                        isStory ? "text-[28px] sm:text-[32px]" : "text-[25px] sm:text-[28px]"
                      }`}
                      style={{ color: accent }}
                    >
                      {totalMinutes.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-semibold" style={{ color: cfg.inkMuted }}>
                      分钟
                    </span>
                  </div>
                  <span className="text-[10px] font-mono tabular-nums" style={{ color: cfg.inkSubtle }}>
                    {totalHours} HRS · 共 {uniqueCount} {unitLabel}
                  </span>
                </>
              )}
            </div>

            <div
              className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[9.5px] tabular-nums"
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

          {/* 2. A1 LEAD TRACK / FEATURED ARTIST */}
          {champion && (
            <div
              className={`relative z-10 border-y ${
                isStory ? "mt-3 py-2.5" : "mt-2 py-2"
              }`}
              style={{ borderColor: cfg.rule }}
            >
              <div className="flex items-center gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5">
                      <span
                        className="px-1.5 py-[1px] rounded-[3px] text-[9px] font-mono font-black tracking-[0.12em]"
                        style={{
                          backgroundColor: accent,
                          color: cfg.isDarkSleeve ? "#111214" : "#FFFFFF",
                        }}
                      >
                        A1 · NO.1
                      </span>
                      <span
                        className="text-[10px] font-bold tracking-[0.12em]"
                        style={{ color: cfg.inkMuted }}
                      >
                        {championLabel}
                      </span>
                    </div>
                    {!hideStats && (
                      <div className="tabular-nums text-right">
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
                          ? `跨 ${champion.crossPlatformCount} 平台常听`
                          : "主打收录")}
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
                      <span className="text-[9.5px]" style={{ color: cfg.inkSubtle }}>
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

          {/* 3. SIDE A & SIDE B LP TRACKLIST */}
          <div className={`relative z-10 ${isStory ? "my-2.5 space-y-2.5" : "my-1.5 space-y-1.5"}`}>
            {sideA.length > 0 && (
              <div>
                <div
                  className="text-[8.5px] font-mono font-bold tracking-[0.18em] uppercase mb-0.5 flex items-center justify-between"
                  style={{ color: cfg.inkSubtle }}
                >
                  <span>SIDE A · 02–{String(sideA.length + 1).padStart(2, "0")}</span>
                  <span>TRACKLIST</span>
                </div>
                <div className="border-t" style={{ borderColor: cfg.rule }}>
                  {sideA.map((item, idx) => renderTrackRow(item, idx + 2, idx === 0))}
                </div>
              </div>
            )}

            {sideB.length > 0 && (
              <div>
                <div
                  className="text-[8.5px] font-mono font-bold tracking-[0.18em] uppercase mb-0.5 flex items-center justify-between"
                  style={{ color: cfg.inkSubtle }}
                >
                  <span>SIDE B · 06–{String(sideB.length + 5).padStart(2, "0")}</span>
                  <span>LONG PLAY</span>
                </div>
                <div className="border-t border-b" style={{ borderColor: cfg.rule }}>
                  {sideB.map((item, idx) => renderTrackRow(item, idx + 6, idx === 0))}
                </div>
              </div>
            )}
          </div>

          {/* 4. SLEEVE RECORD LABEL FOOTER + QR */}
          <div className="relative z-10 pt-1.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div
                className="text-[10.5px] font-black font-mono tracking-[0.14em] uppercase truncate"
                style={{ color: accent }}
              >
                OMNIWRAPPED RECORDS · 2026
              </div>
              <div
                className="text-[8.5px] font-mono mt-0.5 truncate"
                style={{ color: cfg.inkSubtle }}
              >
                ℗ &amp; © 2026 音轨合一 · 扫码刻录你的年度黑胶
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
    );
  }
);
