"use client";

import React from "react";
import { PLATFORMS, PLATFORM_ORDER } from "@/types/music";
import { SharedPosterDataProps } from "@/types/poster";
import { PosterQrBadge } from "@/components/PosterQrBadge";

export type CassetteTheme = "tdk" | "sony" | "chrome";

export interface CassetteThemeConfig {
  name: string;
  dotColor: string;
  isDarkCard: boolean;
  exportBg: string;
  deskBg: string;
  cardBg: string;
  cardBorder: string;
  ink: string;
  inkMuted: string;
  inkSubtle: string;
  ruledLine: string;
  foldShadow: string;
  highlighterBg: string;
  modelAccentTracks: string;
  modelAccentArtists: string;
  qrBg: string;
  qrFg: string;
}

export const CASSETTE_THEMES: Record<CassetteTheme, CassetteThemeConfig> = {
  tdk: {
    name: "TDK 暖白",
    dotColor: "#F6EFE0",
    isDarkCard: false,
    exportBg: "#191E22",
    deskBg:
      "radial-gradient(circle at 50% 14%, #283038 0%, #171C21 74%, #101418 100%)",
    cardBg: "#F7F2E7",
    cardBorder: "rgba(20, 21, 24, 0.22)",
    ink: "#15161A",
    inkMuted: "#54555C",
    inkSubtle: "#7E8088",
    ruledLine: "rgba(37, 99, 235, 0.2)",
    foldShadow: "rgba(20, 21, 24, 0.14)",
    highlighterBg: "rgba(250, 232, 74, 0.56)",
    modelAccentTracks: "#15161A",
    modelAccentArtists: "#15161A",
    qrBg: "#F7F2E7",
    qrFg: "#15161A",
  },
  sony: {
    name: "Sony 银灰",
    dotColor: "#E5ECF4",
    isDarkCard: false,
    exportBg: "#151A24",
    deskBg:
      "radial-gradient(circle at 50% 14%, #252E42 0%, #141924 74%, #0E121B 100%)",
    cardBg: "#EEF2F7",
    cardBorder: "rgba(15, 23, 42, 0.2)",
    ink: "#0F172A",
    inkMuted: "#475569",
    inkSubtle: "#75849B",
    ruledLine: "rgba(14, 116, 144, 0.22)",
    foldShadow: "rgba(15, 23, 42, 0.14)",
    highlighterBg: "rgba(110, 231, 183, 0.45)",
    modelAccentTracks: "#0F172A",
    modelAccentArtists: "#1E3A8A",
    qrBg: "#EEF2F7",
    qrFg: "#0F172A",
  },
  chrome: {
    name: "暗黑铬带",
    dotColor: "#24262C",
    isDarkCard: true,
    exportBg: "#CDD2DA",
    deskBg:
      "radial-gradient(circle at 50% 14%, #E2E6EC 0%, #CCD1DA 74%, #BCC2CD 100%)",
    cardBg: "#17181C",
    cardBorder: "rgba(255, 255, 255, 0.14)",
    ink: "#F2F2EC",
    inkMuted: "#A4A6AE",
    inkSubtle: "#72757E",
    ruledLine: "rgba(255, 255, 255, 0.13)",
    foldShadow: "rgba(0, 0, 0, 0.55)",
    highlighterBg: "rgba(212, 240, 106, 0.18)",
    modelAccentTracks: "#D4F06A",
    modelAccentArtists: "#A9ABFF",
    qrBg: "#F2F2EC",
    qrFg: "#15161A",
  },
};

export interface CassettePosterProps extends SharedPosterDataProps {
  cassetteTheme: CassetteTheme;
}

/** Minimalist retro cassette tape reel emblem for the bottom index stamp */
function MiniCassetteEmblem({ ink, muted }: { ink: string; muted: string }) {
  return (
    <svg
      viewBox="0 0 62 34"
      className="w-[50px] h-[28px] shrink-0"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="60"
        height="32"
        rx="4"
        fill="none"
        stroke={ink}
        strokeWidth="1.6"
      />
      {/* Top label strip */}
      <line x1="6" y1="8" x2="56" y2="8" stroke={muted} strokeWidth="1" opacity="0.6" />
      {/* Center tape window */}
      <rect
        x="12"
        y="12"
        width="38"
        height="13"
        rx="6.5"
        fill="none"
        stroke={ink}
        strokeWidth="1.3"
      />
      {/* Left reel */}
      <circle cx="20" cy="18.5" r="4" fill="none" stroke={ink} strokeWidth="1.3" />
      <circle cx="20" cy="18.5" r="1.2" fill={ink} />
      {/* Right reel */}
      <circle cx="42" cy="18.5" r="4" fill="none" stroke={ink} strokeWidth="1.3" />
      <circle cx="42" cy="18.5" r="1.2" fill={ink} />
      {/* Magnetic tape bridge */}
      <line x1="25" y1="16.5" x2="37" y2="16.5" stroke={muted} strokeWidth="1.2" />
      <line x1="25" y1="20.5" x2="37" y2="20.5" stroke={muted} strokeWidth="1.2" />
      {/* Bottom trapezoid capstan notch */}
      <path d="M16 33 L19 28.5 L43 28.5 L46 33" fill="none" stroke={ink} strokeWidth="1.2" />
    </svg>
  );
}

export const CassettePoster = React.forwardRef<HTMLDivElement, CassettePosterProps>(
  function CassettePoster(
    {
      mode,
      cassetteTheme,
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
    const cfg = CASSETTE_THEMES[cassetteTheme];
    const isStory = ratio === "story";
    const modelAccent =
      mode === "artists" ? cfg.modelAccentArtists : cfg.modelAccentTracks;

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

    const tapeCode = hideStats
      ? "OW-2026"
      : `OW-${Math.max(1, Math.round(totalHours))}`;

    const championSizeClass = (() => {
      const len = champion?.primaryText.length || 0;
      if (isStory) {
        if (len <= 8) return "text-[26px] sm:text-[29px]";
        if (len <= 14) return "text-[21px] sm:text-[24px]";
        return "text-[18px] sm:text-[20px]";
      }
      if (len <= 8) return "text-[23px] sm:text-[26px]";
      if (len <= 14) return "text-[19px] sm:text-[21px]";
      return "text-[16.5px] sm:text-[18px]";
    })();

    // Use active platforms for top iconic TDK stripes (fallback to all 4 so stripes stay vivid)
    const activePlatformIds = platformBreakdown
      .filter((p) => p.minutes > 0)
      .map((p) => p.platform);
    const stripePlatforms =
      activePlatformIds.length > 0 ? activePlatformIds : PLATFORM_ORDER;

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
        {/* RETRO J-CARD PAPER INSERT */}
        <div
          style={{
            backgroundColor: cfg.cardBg,
            borderColor: cfg.cardBorder,
            color: cfg.ink,
            boxShadow: cfg.isDarkCard
              ? "0 20px 34px rgba(15, 16, 22, 0.34)"
              : "0 20px 38px rgba(0, 0, 0, 0.52)",
          }}
          className="relative z-10 w-full flex-1 rounded-[12px] border flex flex-col justify-between overflow-hidden"
        >
          {/* ICONIC 90s 4-PLATFORM HORIZONTAL COLOR STRIPES */}
          <div className="w-full shrink-0">
            <div className="flex flex-col">
              {stripePlatforms.map((pid) => (
                <div
                  key={pid}
                  style={{ backgroundColor: PLATFORMS[pid].color }}
                  className={isStory ? "h-[5px] w-full" : "h-[4px] w-full"}
                />
              ))}
            </div>
            {/* Authentic J-Card top fold crease line */}
            <div
              className="h-[1px] w-full"
              style={{
                background: `linear-gradient(90deg, transparent, ${cfg.foldShadow}, transparent)`,
              }}
            />
          </div>

          {/* CARD BODY */}
          <div
            className={`relative flex-1 flex flex-col justify-between ${
              isStory ? "px-5 py-4 sm:px-[22px] sm:py-4" : "px-4 py-3 sm:px-5 sm:py-3"
            }`}
          >
            {/* 1. HEADER + BIG CASSETTE SPEC CODE (OW-675) */}
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div
                    className="text-[8.5px] font-mono font-bold tracking-[0.16em] uppercase"
                    style={{ color: cfg.inkSubtle }}
                  >
                    TYPE II · HIGH BIAS · {cleanUserName ? boardTag : "2026 MIXTAPE"}
                  </div>

                  {cleanUserName ? (
                    <div
                      className="mt-1 flex items-baseline min-w-0 text-[15px] sm:text-[16.5px] font-black tracking-tight"
                      style={{ color: cfg.ink }}
                    >
                      <span className="truncate">{cleanUserName}</span>
                      <span className="shrink-0">的 2026 年度报告</span>
                    </div>
                  ) : (
                    <div
                      className="mt-1 text-[15.5px] sm:text-[17px] font-black tracking-tight truncate"
                      style={{ color: cfg.ink }}
                    >
                      {defaultTitle}
                    </div>
                  )}
                </div>

                {/* Iconic Oversized Cassette Spec Stamp e.g. OW-675 */}
                <div className="text-right shrink-0 leading-none">
                  <div
                    className="text-[22px] sm:text-[24px] font-black tracking-tighter font-mono tabular-nums"
                    style={{ color: modelAccent }}
                  >
                    {tapeCode}
                  </div>
                  <div
                    className="text-[8px] font-mono tracking-[0.14em] uppercase mt-0.5"
                    style={{ color: cfg.inkSubtle }}
                  >
                    {hideStats
                      ? `${activePlatformCount} APPS · MIX`
                      : `${activePlatformCount} APPS · HRS`}
                  </div>
                </div>
              </div>

              {/* Enlarged Listening Minutes + 4-Platform Percentage Strip */}
              <div className="mt-2 flex items-baseline justify-between gap-2 flex-wrap">
                {hideStats ? (
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span
                      className={`font-black tracking-tight leading-none ${
                        isStory ? "text-[26px] sm:text-[29px]" : "text-[23px] sm:text-[26px]"
                      }`}
                      style={{ color: modelAccent }}
                    >
                      TOP {topItems.length}
                    </span>
                    <span className="text-[11px] font-bold" style={{ color: cfg.inkMuted }}>
                      精选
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
                      style={{ color: modelAccent }}
                    >
                      {totalMinutes.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-bold" style={{ color: cfg.inkMuted }}>
                      分钟
                    </span>
                  </div>
                )}

                <div
                  className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9.5px] font-mono tabular-nums"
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
            </div>

            {/* 2. NO.1 CHAMPION WITH RETRO HIGHLIGHTER SWASH */}
            {champion && (
              <div
                className={`border-y ${isStory ? "mt-3 py-2.5" : "mt-2 py-2"}`}
                style={{ borderColor: cfg.ruledLine }}
              >
                <div className="flex items-center gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5">
                        <span
                          className="px-1.5 py-[1px] rounded-[2px] text-[9px] font-mono font-black tracking-[0.14em]"
                          style={{
                            backgroundColor: cfg.ink,
                            color: cfg.cardBg,
                          }}
                        >
                          NO.1
                        </span>
                        <span
                          className="text-[10px] font-bold tracking-[0.12em]"
                          style={{ color: cfg.inkMuted }}
                        >
                          {championLabel}
                        </span>
                      </div>
                      {!hideStats && (
                        <div className="tabular-nums text-right font-mono">
                          <span className="text-[11.5px] font-extrabold" style={{ color: cfg.ink }}>
                            {champion.totalMinutes.toLocaleString()}分
                          </span>
                          <span className="text-[9.5px] ml-1.5" style={{ color: cfg.inkSubtle }}>
                            {champion.totalPlays}次
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-1.5">
                      <span
                        className={`inline-block max-w-full font-black tracking-tight leading-[1.15] truncate px-1.5 py-[1px] -mx-1 rounded-[3px] ${championSizeClass}`}
                        style={{
                          backgroundColor: cfg.highlighterBg,
                          color: cfg.ink,
                        }}
                      >
                        {champion.primaryText}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold truncate" style={{ color: cfg.inkMuted }}>
                        {champion.secondaryText ||
                          (champion.crossPlatformCount >= 2
                            ? `跨 ${champion.crossPlatformCount} 平台常听`
                            : "A面头号主打")}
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

            {/* 3. CLASSIC RULED J-CARD INDEX LINES (#2 - #10) */}
            {runnerUps.length > 0 && (
              <div className={isStory ? "my-2.5" : "my-1.5"}>
                <div
                  className="flex items-center justify-between text-[8.5px] font-mono font-bold tracking-[0.16em] uppercase pb-1 border-b"
                  style={{ color: cfg.inkSubtle, borderColor: cfg.ruledLine }}
                >
                  <span>INDEX · 02–{String(topItems.length).padStart(2, "0")}</span>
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
                          borderBottomWidth: 1,
                          borderBottomStyle: "solid",
                          borderColor: cfg.ruledLine,
                        }}
                        className={`flex items-center justify-between gap-2 ${
                          isStory ? "py-[6px]" : "py-[4.5px]"
                        }`}
                      >
                        <div className="flex items-baseline gap-2 min-w-0 flex-1">
                          <span
                            className={`font-mono tabular-nums w-4 shrink-0 ${
                              isPodium ? "text-[11px] font-black" : "text-[10px] font-semibold"
                            }`}
                            style={{ color: isPodium ? cfg.ink : cfg.inkSubtle }}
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
                                  isPodium ? "text-[14.5px]" : "text-[13.5px]"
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

            {/* 4. BOTTOM CASSETTE EMBLEM + QR */}
            <div className="pt-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <MiniCassetteEmblem ink={cfg.ink} muted={cfg.inkMuted} />
                <div className="min-w-0">
                  <div
                    className="text-[10px] font-mono font-black tracking-[0.14em] uppercase truncate"
                    style={{ color: cfg.ink }}
                  >
                    OMNIWRAPPED · {tapeCode}
                  </div>
                  <div
                    className="text-[9px] mt-0.5 truncate"
                    style={{ color: cfg.inkMuted }}
                  >
                    音轨合一 · 扫码录下你的年度磁带
                  </div>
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
  }
);
