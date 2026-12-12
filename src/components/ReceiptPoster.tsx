"use client";

import React from "react";
import { PLATFORMS, PlatformId } from "@/types/music";
import { PosterQrBadge } from "@/components/PosterQrBadge";

export type ReceiptPaperTheme = "cream" | "crisp" | "carbon";

export interface ReceiptPaperConfig {
  name: string;
  dotColor: string;
  isDarkPaper: boolean;
  exportBg: string;
  deskBg: string;
  paperBg: string;
  ink: string;
  inkMuted: string;
  inkSubtle: string;
  rule: string;
  highlightBg: string;
  qrBg: string;
  qrFg: string;
}

export const RECEIPT_THEMES: Record<ReceiptPaperTheme, ReceiptPaperConfig> = {
  cream: {
    name: "暖白热敏",
    dotColor: "#F2ECE0",
    isDarkPaper: false,
    exportBg: "#17181B",
    deskBg:
      "radial-gradient(circle at 50% 16%, #2C2D32 0%, #18191C 72%, #111214 100%)",
    paperBg: "#F4F0E6",
    ink: "#18181B",
    inkMuted: "#5E5B52",
    inkSubtle: "#8A867A",
    rule: "rgba(24, 24, 27, 0.24)",
    highlightBg: "rgba(24, 24, 27, 0.04)",
    qrBg: "#F4F0E6",
    qrFg: "#18181B",
  },
  crisp: {
    name: "便利店白",
    dotColor: "#FFFFFF",
    isDarkPaper: false,
    exportBg: "#151A23",
    deskBg:
      "radial-gradient(circle at 50% 16%, #273142 0%, #151B24 72%, #0E131B 100%)",
    paperBg: "#F8FAFC",
    ink: "#0F172A",
    inkMuted: "#475569",
    inkSubtle: "#7B8798",
    rule: "rgba(15, 23, 42, 0.22)",
    highlightBg: "rgba(15, 23, 42, 0.035)",
    qrBg: "#F8FAFC",
    qrFg: "#0F172A",
  },
  carbon: {
    name: "暗黑票根",
    dotColor: "#2B2D33",
    isDarkPaper: true,
    exportBg: "#D2CEC4",
    deskBg:
      "radial-gradient(circle at 50% 16%, #E5E1D8 0%, #D1CDC3 74%, #C2BEB4 100%)",
    paperBg: "#17181B",
    ink: "#F2F1EB",
    inkMuted: "#A1A19A",
    inkSubtle: "#73736C",
    rule: "rgba(242, 241, 235, 0.22)",
    highlightBg: "rgba(255, 255, 255, 0.045)",
    // Always keep dark modules on light quiet zone for fast WeChat QR scanning
    qrBg: "#F2F1EB",
    qrFg: "#151618",
  },
};

export interface ReceiptPosterItem {
  id: string;
  primaryText: string;
  secondaryText?: string;
  totalMinutes: number;
  totalPlays: number;
  distinctPlatforms: PlatformId[];
  crossPlatformCount: number;
}

export interface ReceiptPosterProps {
  mode: "tracks" | "artists";
  paperTheme: ReceiptPaperTheme;
  ratio: "xhs" | "story";
  userName: string;
  totalMinutes: number;
  totalHours: number;
  activePlatformCount: number;
  uniqueCount: number;
  platformBreakdown: {
    platform: PlatformId;
    minutes: number;
    percentage: number;
  }[];
  items: ReceiptPosterItem[];
  hideStats?: boolean;
}

// Deterministic Code-128 style barcode widths (x, width) inside viewBox 0 0 184 24
const BARCODE_BARS: [number, number][] = [
  [0, 2], [4, 1], [7, 3], [12, 1], [15, 2], [19, 1], [22, 1], [25, 3],
  [30, 1], [33, 2], [37, 2], [41, 1], [44, 3], [49, 1], [52, 1], [55, 2],
  [59, 3], [64, 1], [67, 2], [71, 1], [74, 2], [78, 1], [81, 3], [86, 2],
  [90, 1], [93, 2], [97, 1], [100, 3], [105, 1], [108, 2], [112, 1], [115, 2],
  [119, 3], [124, 1], [127, 1], [130, 2], [134, 1], [137, 3], [142, 2], [146, 1],
  [149, 2], [153, 1], [156, 3], [161, 1], [164, 2], [168, 1], [171, 2], [175, 1],
  [178, 3], [182, 2],
];

function SawtoothEdge({
  color,
  flip = false,
}: {
  color: string;
  flip?: boolean;
}) {
  const teeth = 28;
  const width = 364;
  const step = width / teeth; // 13px each
  const height = 8;

  const points: string[] = [];
  if (!flip) {
    // Top serrated edge: flat at bottom (y=height), zig-zag peaks up to y=0
    points.push(`M0,${height}`);
    for (let i = 0; i < teeth; i++) {
      const midX = i * step + step / 2;
      const endX = (i + 1) * step;
      points.push(`L${midX},0 L${endX},${height}`);
    }
    points.push(`Z`);
  } else {
    // Bottom serrated edge: flat at top (y=0), zig-zag tips down to y=height
    points.push(`M0,0`);
    for (let i = 0; i < teeth; i++) {
      const midX = i * step + step / 2;
      const endX = (i + 1) * step;
      points.push(`L${midX},${height} L${endX},0`);
    }
    points.push(`Z`);
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block w-full h-[8px] shrink-0 ${flip ? "-mt-[0.5px]" : "-mb-[0.5px]"}`}
    >
      <path d={points.join(" ")} fill={color} />
    </svg>
  );
}

export const ReceiptPoster = React.forwardRef<HTMLDivElement, ReceiptPosterProps>(
  function ReceiptPoster(
    {
      mode,
      paperTheme,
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
  const cfg = RECEIPT_THEMES[paperTheme];
  const isStory = ratio === "story";
  const topItems = items.slice(0, 10);
  const champion = topItems[0];
  const runnerUps = topItems.slice(1);

  const accentInk = cfg.isDarkPaper
    ? mode === "artists"
      ? "#A9ABFF"
      : "#D4F06A"
    : cfg.ink;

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

  const cleanUserName =
    userName.trim() && userName.trim() !== "我的" ? userName.trim() : "";

  const defaultBoardTitle =
    mode === "tracks" ? "2026 年度歌曲总榜" : "2026 年度歌手总榜";
  const boardTag = mode === "tracks" ? "歌曲总榜" : "歌手总榜";

  const unitLabel = mode === "tracks" ? "首" : "位";
  const championLabel = mode === "tracks" ? "年度单曲" : "年度歌手";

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
      {/* Subtle matte studio vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 0%, rgba(255,255,255,0.06) 0%, transparent 60%)",
        }}
      />

      {/* RECEIPT PAPER SHEET */}
      <div
        className="relative z-10 w-full flex flex-col"
        style={{
          filter: cfg.isDarkPaper
            ? "drop-shadow(0 18px 28px rgba(15, 16, 20, 0.34))"
            : "drop-shadow(0 20px 34px rgba(0, 0, 0, 0.52))",
        }}
      >
        <SawtoothEdge color={cfg.paperBg} />

        <div
          style={{
            backgroundColor: cfg.paperBg,
            color: cfg.ink,
          }}
          className={`relative w-full overflow-hidden flex flex-col justify-between font-receipt ${
            isStory ? "px-5 py-4 sm:px-[22px] sm:py-5" : "px-4 py-3 sm:px-5 sm:py-3.5"
          }`}
        >
          {/* Subtle paper folds & thermal sheen */}
          <div
            aria-hidden="true"
            className={`absolute inset-0 pointer-events-none ${
              cfg.isDarkPaper ? "receipt-fold-dark" : "receipt-fold-light"
            }`}
          />

          {/* 1. RECEIPT HEADER */}
          <div className="relative z-10">
            <div
              className="flex items-center justify-between text-[9px] tracking-[0.14em] uppercase"
              style={{ color: cfg.inkSubtle }}
            >
              <span>NO. 2026-OW{mode === "tracks" ? "01" : "02"}</span>
              <span>
                {cleanUserName ? `${boardTag} · RECEIPT` : "OMNIWRAPPED RECEIPT"}
              </span>
            </div>

            <div className="mt-1.5 flex items-center justify-between gap-2">
              {cleanUserName ? (
                <div
                  className="flex items-baseline min-w-0 text-[15px] sm:text-[16.5px] font-black tracking-tight"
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
                  {defaultBoardTitle}
                </div>
              )}
              <span
                className="px-1.5 py-[1px] text-[9px] font-extrabold tracking-[0.12em] border shrink-0"
                style={{
                  borderColor: cfg.ink,
                  color: cfg.ink,
                }}
              >
                音轨合一
              </span>
            </div>

            {/* Double dashed thermal divider */}
            <div
              className="mt-2 h-[3px] border-t border-b border-dashed"
              style={{ borderColor: cfg.rule }}
            />

            {/* 2. TOTAL LISTENING SUMMARY + 4-PLATFORM BAR */}
            <div className={isStory ? "mt-3" : "mt-2"}>
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                {hideStats ? (
                  <>
                    <div className="flex items-baseline gap-1.5 tabular-nums">
                      <span
                        className={`font-black tracking-tight leading-none ${
                          isStory
                            ? "text-[26px] sm:text-[30px]"
                            : "text-[23px] sm:text-[26px]"
                        }`}
                        style={{ color: accentInk }}
                      >
                        TOP {topItems.length}
                      </span>
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: cfg.inkMuted }}
                      >
                        年度精选
                      </span>
                    </div>
                    <span
                      className="text-[10px] tabular-nums font-medium"
                      style={{ color: cfg.inkSubtle }}
                    >
                      {activePlatformCount} 平台合算
                    </span>
                  </>
                ) : (
                  <>
                    <div className="flex items-baseline gap-1.5 tabular-nums">
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: cfg.inkMuted }}
                      >
                        听了
                      </span>
                      <span
                        className={`font-black tracking-tight leading-none ${
                          isStory
                            ? "text-[30px] sm:text-[34px]"
                            : "text-[26px] sm:text-[30px]"
                        }`}
                        style={{ color: accentInk }}
                      >
                        {totalMinutes.toLocaleString()}
                      </span>
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: cfg.inkMuted }}
                      >
                        分钟
                      </span>
                    </div>

                    <span
                      className="text-[10px] tabular-nums font-medium"
                      style={{ color: cfg.inkSubtle }}
                    >
                      {totalHours} 小时 · {activePlatformCount} 平台
                    </span>
                  </>
                )}
              </div>

              {/* 4-platform proportion stripe */}
              <div className="mt-2">
                <div
                  className="h-[3.5px] w-full overflow-hidden flex"
                  style={{
                    backgroundColor: cfg.isDarkPaper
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
            </div>
          </div>

          {/* 3. NO.1 CHAMPION STAMP BOX */}
          {champion && (
            <div
              className={`relative z-10 border border-dashed ${
                isStory ? "mt-3.5 px-3 py-3" : "mt-2.5 px-3 py-2"
              }`}
              style={{
                borderColor: cfg.rule,
                backgroundColor: cfg.highlightBg,
              }}
            >
              <div className="flex items-center gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5">
                      <span
                        className="px-1.5 py-[1px] text-[9px] font-black tracking-[0.14em]"
                        style={{
                          backgroundColor: accentInk,
                          color: cfg.paperBg,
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
                    style={{ color: accentInk }}
                  >
                    {champion.primaryText}
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-2">
                    {champion.secondaryText ? (
                      <span
                        className="text-[11px] font-semibold truncate"
                        style={{ color: cfg.inkMuted }}
                      >
                        {champion.secondaryText}
                      </span>
                    ) : (
                      <span
                        className="text-[10px] font-medium"
                        style={{ color: cfg.inkMuted }}
                      >
                        {champion.crossPlatformCount >= 2
                          ? `跨 ${champion.crossPlatformCount} 平台常听`
                          : "年度收听第一"}
                      </span>
                    )}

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

          {/* 4. ITEMIZED TOP 02 - 10 LEDGER */}
          {runnerUps.length > 0 && (
            <div className={`relative z-10 ${isStory ? "my-3" : "my-2"}`}>
              {/* Column header */}
              <div
                className="flex items-center justify-between text-[9px] font-bold tracking-[0.12em] uppercase pb-1 border-b border-dashed"
                style={{
                  color: cfg.inkSubtle,
                  borderColor: cfg.rule,
                }}
              >
                <span>
                  QTY &nbsp;{mode === "tracks" ? "曲目明细" : "歌手明细"}
                </span>
                <span>{hideStats ? "平台" : "时长 / 次数"}</span>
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
                        borderTopStyle: "dashed",
                        borderColor: cfg.rule,
                      }}
                      className={`flex items-center justify-between gap-2 ${
                        isStory ? "py-[6px]" : "py-[4.5px]"
                      }`}
                    >
                      <div className="flex items-baseline gap-2 min-w-0 flex-1">
                        <span
                          className={`tabular-nums w-4 shrink-0 ${
                            isPodium ? "text-[11px] font-extrabold" : "text-[10px] font-semibold"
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

                      {!hideStats ? (
                        <div className="text-right shrink-0 tabular-nums leading-tight">
                          <span
                            className="text-[10.5px] font-bold"
                            style={{ color: cfg.ink }}
                          >
                            {item.totalMinutes.toLocaleString()}分
                          </span>
                          <span
                            className="text-[9px] ml-1.5"
                            style={{ color: cfg.inkSubtle }}
                          >
                            {item.totalPlays}次
                          </span>
                        </div>
                      ) : (
                        <div
                          className="text-right shrink-0 text-[9.5px]"
                          style={{ color: cfg.inkSubtle }}
                        >
                          {item.distinctPlatforms
                            .map((pid) => PLATFORMS[pid].shortName)
                            .join("·")}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 5. SUBTOTAL + BARCODE & QR FOOTER */}
          <div className="relative z-10">
            <div
              className="flex items-center justify-between text-[9.5px] py-1.5 border-t border-b border-dashed tabular-nums"
              style={{
                borderColor: cfg.rule,
                color: cfg.inkMuted,
              }}
            >
              <span>
                共 {uniqueCount} {unitLabel}上榜 · TOP {topItems.length}
              </span>
              <span className="font-bold" style={{ color: cfg.ink }}>
                {hideStats
                  ? `${activePlatformCount} 平台合算`
                  : `合计 ${totalMinutes.toLocaleString()} 分`}
              </span>
            </div>

            <div className="pt-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                {/* Crisp Vector Barcode */}
                <svg
                  viewBox="0 0 184 22"
                  aria-hidden="true"
                  className="w-full max-w-[168px] h-[20px] block"
                  preserveAspectRatio="none"
                >
                  {BARCODE_BARS.map(([x, w], i) => (
                    <rect
                      key={i}
                      x={x}
                      y={0}
                      width={w}
                      height={22}
                      fill={cfg.ink}
                      opacity={0.88}
                    />
                  ))}
                </svg>
                <div
                  className="mt-1 text-[8.5px] tracking-[0.18em] uppercase truncate"
                  style={{ color: cfg.inkSubtle }}
                >
                  * 2026 · OMNIWRAPPED · 音轨合一 *
                </div>
                <div
                  className="mt-0.5 text-[9px] truncate"
                  style={{ color: cfg.inkMuted }}
                >
                  扫码生成你的年度多平台合账单
                </div>
              </div>

              <PosterQrBadge
                variant="receipt"
                fgColor={cfg.qrFg}
                bgColor={cfg.qrBg}
                size={isStory ? 50 : 46}
              />
            </div>
          </div>
        </div>

        <SawtoothEdge color={cfg.paperBg} flip />
      </div>
    </div>
  );
});
