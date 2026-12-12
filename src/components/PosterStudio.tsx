"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PLATFORMS, UnifiedReport } from "@/types/music";
import {
  BoardCustomizationState,
  EMPTY_BOARD_CUSTOMIZATION,
  PosterBoardItem,
  PosterRatio,
  PosterStyle,
} from "@/types/poster";
import { BoardEditorModal } from "@/components/BoardEditorModal";
import { PosterQrBadge } from "@/components/PosterQrBadge";
import {
  RECEIPT_THEMES,
  ReceiptPaperTheme,
  ReceiptPoster,
} from "@/components/ReceiptPoster";
import {
  VINYL_THEMES,
  VinylPoster,
  VinylSleeveTheme,
} from "@/components/VinylPoster";
import {
  CASSETTE_THEMES,
  CassettePoster,
  CassetteTheme,
} from "@/components/CassettePoster";
import {
  BOARDING_THEMES,
  BoardingPassPoster,
  BoardingPassTheme,
} from "@/components/BoardingPassPoster";
import { exportPosterToPng } from "@/lib/poster-export";
import {
  canNativeShareFile,
  dataUrlToPngFile,
  isMobileBrowser,
  sharePosterImageFile,
} from "@/lib/poster-share";
import { VinylDisc } from "@/components/VinylDisc";
import {
  ArrowRight,
  AudioWaveform,
  CassetteTape,
  Disc3,
  Download,
  Info,
  Loader2,
  Pencil,
  Plane,
  ReceiptText,
  Share2,
  SlidersHorizontal,
  Smartphone,
  UploadCloud,
  X,
} from "lucide-react";

interface PosterStudioProps {
  isWinter?: boolean;
  report: UnifiedReport;
  userName: string;
  customization?: BoardCustomizationState;
  onChangeCustomization?: (next: BoardCustomizationState) => void;
  onEditUserName?: () => void;
  onGoToImport?: () => void;
}

type PosterTheme = "vortex" | "ripple" | "ember" | "arctic" | "snow";

interface PosterThemeConfig {
  name: string;
  isLight: boolean;
  artSrc?: string;
  accent: string;
  titleColor: string;
  dotColor: string;
  glowClass: string;
  exportBg: string;
  hairline: string;
  border: string;
}

const THEMES: Record<PosterTheme, PosterThemeConfig> = {
  vortex: {
    name: "酸橙漩涡",
    isLight: false,
    artSrc: "/art/vortex-acid.jpg",
    accent: "#D4F06A",
    titleColor: "#D8F272",
    dotColor: "#D4F06A",
    glowClass: "text-glow-lime",
    exportBg: "#131412",
    hairline: "rgba(255, 255, 255, 0.16)",
    border: "rgba(255, 255, 255, 0.12)",
  },
  ripple: {
    name: "紫电声波",
    isLight: false,
    artSrc: "/art/ripple-violet.jpg",
    accent: "#A9ABFF",
    titleColor: "#B7B9FF",
    dotColor: "#A9ABFF",
    glowClass: "text-glow-violet",
    exportBg: "#141417",
    hairline: "rgba(255, 255, 255, 0.16)",
    border: "rgba(255, 255, 255, 0.12)",
  },
  ember: {
    name: "赤热余晖",
    isLight: false,
    artSrc: "/art/thermal-ember.jpg",
    accent: "#FF866B",
    titleColor: "#FF9B84",
    dotColor: "#FF7648",
    glowClass: "text-glow-ember",
    exportBg: "#151112",
    hairline: "rgba(255, 255, 255, 0.16)",
    border: "rgba(255, 255, 255, 0.12)",
  },
  arctic: {
    name: "冰川声纹",
    isLight: false,
    artSrc: "/art/arctic-wave.jpg",
    accent: "#7CE8FA",
    titleColor: "#9AEFFD",
    dotColor: "#6EE7F9",
    glowClass: "text-glow-arctic",
    exportBg: "#0E1319",
    hairline: "rgba(255, 255, 255, 0.16)",
    border: "rgba(255, 255, 255, 0.12)",
  },
  snow: {
    name: "冬日落雪",
    isLight: true,
    accent: "#0284C7",
    titleColor: "#0F172A",
    dotColor: "#BAE6FD",
    glowClass: "",
    exportBg: "#F0F6FD",
    hairline: "rgba(148, 163, 184, 0.32)",
    border: "rgba(148, 163, 184, 0.35)",
  },
};

export function PosterStudio({
  isWinter = false,
  report,
  userName,
  customization = EMPTY_BOARD_CUSTOMIZATION,
  onChangeCustomization,
  onEditUserName,
  onGoToImport,
}: PosterStudioProps) {
  const posterRef = useRef<HTMLDivElement>(null);
  const [posterStyle, setPosterStyle] = useState<PosterStyle>("editorial");
  const [theme, setTheme] = useState<PosterTheme>(isWinter ? "snow" : "vortex");
  const [receiptTheme, setReceiptTheme] = useState<ReceiptPaperTheme>("cream");
  const [vinylTheme, setVinylTheme] = useState<VinylSleeveTheme>("kraft");
  const [cassetteTheme, setCassetteTheme] = useState<CassetteTheme>("tdk");
  const [boardingTheme, setBoardingTheme] = useState<BoardingPassTheme>("jal");
  const [ratio, setRatio] = useState<PosterRatio>("xhs");
  const [exporting, setExporting] = useState(false);
  const [sharingNative, setSharingNative] = useState(false);
  const [generatedPngUrl, setGeneratedPngUrl] = useState<string | null>(null);
  const [generatedFile, setGeneratedFile] = useState<File | null>(null);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [preferNativeSharePrimary, setPreferNativeSharePrimary] = useState(false);
  const [showBoardEditor, setShowBoardEditor] = useState(false);
  const [rankHintDismissed, setRankHintDismissed] = useState(false);

  useEffect(() => {
    setTheme((prev) => {
      if (isWinter && prev === "vortex") return "snow";
      if (!isWinter && prev === "snow") return "vortex";
      return prev;
    });
  }, [isWinter]);

  useEffect(() => {
    if (!generatedPngUrl) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setGeneratedPngUrl(null);
        setGeneratedFile(null);
        setCanNativeShare(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [generatedPngUrl]);

  const activeTheme = THEMES[theme];
  const isPosterLight = activeTheme.isLight;
  const cleanUserName =
    userName.trim() && userName.trim() !== "我的" ? userName.trim() : "";

  const allEditableItems = useMemo<PosterBoardItem[]>(() => {
    const base: PosterBoardItem[] = report.mergedTracks.map((t) => {
      const ov = customization.overrides[t.id];
      const platforms = ov?.distinctPlatforms?.length
        ? ov.distinctPlatforms
        : t.distinctPlatforms;
      return {
        id: t.id,
        primaryText: ov?.primaryText ?? t.displayTitle,
        secondaryText: ov?.secondaryText ?? t.displayArtist,
        totalMinutes: ov?.totalMinutes ?? t.totalMinutes,
        totalPlays: ov?.totalPlays ?? t.totalPlays,
        distinctPlatforms: platforms,
        crossPlatformCount: platforms.length,
        isCustom: false,
      };
    });
    const naturalSorted = [...base, ...customization.customItems].sort(
      (a, b) => b.totalMinutes - a.totalMinutes || b.totalPlays - a.totalPlays
    );
    if (!customization.customOrder || customization.customOrder.length === 0) {
      return naturalSorted;
    }
    const orderIndex = new Map<string, number>();
    customization.customOrder.forEach((id, idx) => orderIndex.set(id, idx));
    return [...naturalSorted].sort((a, b) => {
      const ia = orderIndex.has(a.id) ? orderIndex.get(a.id)! : Number.MAX_SAFE_INTEGER;
      const ib = orderIndex.has(b.id) ? orderIndex.get(b.id)! : Number.MAX_SAFE_INTEGER;
      if (ia !== ib) return ia - ib;
      return b.totalMinutes - a.totalMinutes || b.totalPlays - a.totalPlays;
    });
  }, [
    report.mergedTracks,
    customization.overrides,
    customization.customItems,
    customization.customOrder,
  ]);

  const visiblePoolItems = useMemo(() => {
    const hiddenSet = new Set(customization.hiddenIds);
    return allEditableItems.filter((item) => !hiddenSet.has(item.id));
  }, [allEditableItems, customization.hiddenIds]);

  const posterItems = useMemo(
    () => visiblePoolItems.slice(0, customization.displayLimit),
    [visiblePoolItems, customization.displayLimit]
  );

  const visibleUniqueCount = visiblePoolItems.length;
  const championTrack = posterItems[0];
  const runnerUpTracks = posterItems.slice(1);

  const hideStats = Boolean(customization.hideStats);

  const hasCustomEdits =
    customization.hiddenIds.length > 0 ||
    Object.keys(customization.overrides).length > 0 ||
    customization.customItems.length > 0 ||
    (customization.customOrder?.length ?? 0) > 0 ||
    customization.displayLimit !== 10 ||
    hideStats;

  const showRankOnlyNotice =
    report.rankOnlyEntryCount > 0 && !rankHintDismissed && Boolean(onChangeCustomization);

  const championTitleSizeClass = (() => {
    const len = championTrack?.primaryText.length || 0;
    if (ratio === "story") {
      if (len <= 8) return "text-[30px] sm:text-[34px]";
      if (len <= 14) return "text-[24px] sm:text-[27px]";
      return "text-[20px] sm:text-[22px]";
    }
    if (len <= 8) return "text-[26px] sm:text-[30px]";
    if (len <= 14) return "text-[21px] sm:text-[24px]";
    return "text-[18px] sm:text-[20px]";
  })();

  const cardCls = isWinter
    ? "bg-white/82 backdrop-blur-xl border border-slate-200/80 shadow-[0_18px_46px_-22px_rgba(30,58,100,0.14)]"
    : "editorial-panel";
  const primaryBtnCls = isWinter
    ? "bg-slate-900 text-white hover:bg-slate-800 shadow-[0_14px_30px_-10px_rgba(15,23,42,0.4)]"
    : "bg-[#D4F06A] text-[#111214] hover:bg-[#e1f887]";

  const buildPosterFilename = () => {
    const styleSuffix = posterStyle === "editorial" ? "" : `-${posterStyle}`;
    return `OmniWrapped-2026-tracks${styleSuffix}-${ratio}.png`;
  };

  const buildShareTitle = () =>
    cleanUserName
      ? `${cleanUserName}的 2026 年度报告 · 歌曲总榜`
      : "2026 年度歌曲总榜 · 音轨合一";

  const handleClosePreviewModal = () => {
    setGeneratedPngUrl(null);
    setGeneratedFile(null);
    setCanNativeShare(false);
  };

  const handleGeneratePoster = async () => {
    if (!posterRef.current) return;
    setExporting(true);
    try {
      const exportBg =
        posterStyle === "receipt"
          ? RECEIPT_THEMES[receiptTheme].exportBg
          : posterStyle === "vinyl"
          ? VINYL_THEMES[vinylTheme].exportBg
          : posterStyle === "cassette"
          ? CASSETTE_THEMES[cassetteTheme].exportBg
          : posterStyle === "boarding"
          ? BOARDING_THEMES[boardingTheme].exportBg
          : activeTheme.exportBg;
      const dataUrl = await exportPosterToPng({
        node: posterRef.current,
        exportBg,
        artSrc: posterStyle === "editorial" ? activeTheme.artSrc : undefined,
        pixelRatio: 2.5,
      });
      const filename = buildPosterFilename();
      const pngFile = dataUrlToPngFile(dataUrl, filename);
      const supportsShare = canNativeShareFile(pngFile);
      const isMobile = isMobileBrowser();

      setGeneratedPngUrl(dataUrl);
      setGeneratedFile(pngFile);
      setCanNativeShare(supportsShare);
      setPreferNativeSharePrimary(isMobile && supportsShare);

      // On mobile browsers supporting file share, try invoking the OS share sheet immediately;
      // if dismissed or blocked by async gesture timeout, the preview modal remains ready for direct tap or long-press.
      if (isMobile && supportsShare && pngFile) {
        setSharingNative(true);
        await sharePosterImageFile(pngFile, buildShareTitle());
        setSharingNative(false);
      }
    } catch (err) {
      console.error("Poster export error:", err);
      alert("生成海报失败，请重试或直接使用手机截屏保存。");
    } finally {
      setExporting(false);
      setSharingNative(false);
    }
  };

  const handleNativeShare = async () => {
    if (!generatedFile) return;
    setSharingNative(true);
    const result = await sharePosterImageFile(generatedFile, buildShareTitle());
    setSharingNative(false);
    if (result === "failed" || result === "unsupported") {
      setCanNativeShare(false);
    }
  };

  const handleDirectDownload = () => {
    if (!generatedPngUrl) return;
    const link = document.createElement("a");
    link.download = buildPosterFilename();
    link.href = generatedPngUrl;
    link.click();
  };

  if (report.totalMinutes === 0 && report.rawTrackCount === 0) {
    return (
      <div className={`rounded-3xl p-10 sm:p-12 text-center transition-colors ${cardCls}`}>
        <div className="flex justify-center mb-6">
          <VinylDisc
            size={156}
            spinning={false}
            centerTopText="2026"
            centerMainText="EMPTY"
            accentColor={isWinter ? "#E2E8F0" : "#D4F06A"}
          />
        </div>
        <h2 className={`text-lg sm:text-xl font-bold ${isWinter ? "text-slate-900" : "text-white"}`}>
          先导入数据，即可生成年度歌曲总榜海报
        </h2>
        <p
          className={`text-xs sm:text-sm mt-2 max-w-md mx-auto ${
            isWinter ? "text-slate-500" : "text-zinc-400"
          }`}
        >
          上传你在网易云、QQ音乐、Spotify 或 Apple Music 的年度听歌报告截图，一键合成分享图。
        </p>
        {onGoToImport && (
          <button
            type="button"
            onClick={onGoToImport}
            className={`mt-6 px-6 py-3 rounded-full text-sm font-bold inline-flex items-center gap-2 transition ${primaryBtnCls}`}
          >
            <UploadCloud className="w-4 h-4" />
            前往传图导入
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col items-center w-full">
        {/* Row 1: 5-Style Poster Template Switcher */}
        <div className="w-full max-w-[440px] mb-2 px-0.5">
          <div
            role="tablist"
            aria-label="选择海报版式"
            className={`grid grid-cols-5 rounded-full p-0.5 border text-[11px] font-semibold ${
              isWinter
                ? "bg-white/85 border-slate-200"
                : "bg-[#161719]/85 border-white/12"
            }`}
          >
            {(
              [
                { id: "editorial", label: "声波", Icon: AudioWaveform },
                { id: "receipt", label: "小票", Icon: ReceiptText },
                { id: "vinyl", label: "黑胶", Icon: Disc3 },
                { id: "cassette", label: "磁带", Icon: CassetteTape },
                { id: "boarding", label: "登机牌", Icon: Plane },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = posterStyle === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPosterStyle(id)}
                  className={`py-1.5 rounded-full inline-flex items-center justify-center gap-1 transition ${
                    active
                      ? isWinter
                        ? "bg-slate-900 text-white shadow-sm"
                        : "bg-[#D4F06A] text-[#111214]"
                      : isWinter
                      ? "text-slate-500 hover:text-slate-900"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 2: Compact Swatches + Ratio (3:4 / 9:16) + ID Signature Pill */}
        <div className="w-full max-w-[440px] flex items-center justify-between gap-2 mb-3.5 px-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            {posterStyle === "editorial" &&
              (Object.keys(THEMES) as PosterTheme[]).map((tKey) => {
                const active = theme === tKey;
                return (
                  <button
                    key={tKey}
                    type="button"
                    onClick={() => setTheme(tKey)}
                    title={THEMES[tKey].name}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full border text-[11px] font-medium transition ${
                      active
                        ? isWinter
                          ? "px-2.5 py-1 bg-slate-900 border-slate-900 text-white shadow-sm"
                          : "px-2.5 py-1 bg-white/15 border-white/40 text-white"
                        : isWinter
                        ? "w-7 h-7 bg-white/85 border-slate-200 hover:border-slate-400"
                        : "w-7 h-7 bg-[#161719]/85 border-white/15 hover:border-white/40"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                      style={{ backgroundColor: THEMES[tKey].dotColor }}
                    />
                    {active && <span className="truncate">{THEMES[tKey].name}</span>}
                  </button>
                );
              })}

            {posterStyle === "receipt" &&
              (Object.keys(RECEIPT_THEMES) as ReceiptPaperTheme[]).map((pKey) => {
                const active = receiptTheme === pKey;
                return (
                  <button
                    key={pKey}
                    type="button"
                    onClick={() => setReceiptTheme(pKey)}
                    title={RECEIPT_THEMES[pKey].name}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full border text-[11px] font-medium transition ${
                      active
                        ? isWinter
                          ? "px-2.5 py-1 bg-slate-900 border-slate-900 text-white shadow-sm"
                          : "px-2.5 py-1 bg-white/15 border-white/40 text-white"
                        : isWinter
                        ? "w-7 h-7 bg-white/85 border-slate-200 hover:border-slate-400"
                        : "w-7 h-7 bg-[#161719]/85 border-white/15 hover:border-white/40"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/25 shrink-0"
                      style={{ backgroundColor: RECEIPT_THEMES[pKey].dotColor }}
                    />
                    {active && <span className="truncate">{RECEIPT_THEMES[pKey].name}</span>}
                  </button>
                );
              })}

            {posterStyle === "vinyl" &&
              (Object.keys(VINYL_THEMES) as VinylSleeveTheme[]).map((vKey) => {
                const active = vinylTheme === vKey;
                return (
                  <button
                    key={vKey}
                    type="button"
                    onClick={() => setVinylTheme(vKey)}
                    title={VINYL_THEMES[vKey].name}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full border text-[11px] font-medium transition ${
                      active
                        ? isWinter
                          ? "px-2.5 py-1 bg-slate-900 border-slate-900 text-white shadow-sm"
                          : "px-2.5 py-1 bg-white/15 border-white/40 text-white"
                        : isWinter
                        ? "w-7 h-7 bg-white/85 border-slate-200 hover:border-slate-400"
                        : "w-7 h-7 bg-[#161719]/85 border-white/15 hover:border-white/40"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/25 shrink-0"
                      style={{ backgroundColor: VINYL_THEMES[vKey].dotColor }}
                    />
                    {active && <span className="truncate">{VINYL_THEMES[vKey].name}</span>}
                  </button>
                );
              })}

            {posterStyle === "cassette" &&
              (Object.keys(CASSETTE_THEMES) as CassetteTheme[]).map((cKey) => {
                const active = cassetteTheme === cKey;
                return (
                  <button
                    key={cKey}
                    type="button"
                    onClick={() => setCassetteTheme(cKey)}
                    title={CASSETTE_THEMES[cKey].name}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full border text-[11px] font-medium transition ${
                      active
                        ? isWinter
                          ? "px-2.5 py-1 bg-slate-900 border-slate-900 text-white shadow-sm"
                          : "px-2.5 py-1 bg-white/15 border-white/40 text-white"
                        : isWinter
                        ? "w-7 h-7 bg-white/85 border-slate-200 hover:border-slate-400"
                        : "w-7 h-7 bg-[#161719]/85 border-white/15 hover:border-white/40"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/25 shrink-0"
                      style={{ backgroundColor: CASSETTE_THEMES[cKey].dotColor }}
                    />
                    {active && <span className="truncate">{CASSETTE_THEMES[cKey].name}</span>}
                  </button>
                );
              })}

            {posterStyle === "boarding" &&
              (Object.keys(BOARDING_THEMES) as BoardingPassTheme[]).map((bKey) => {
                const active = boardingTheme === bKey;
                return (
                  <button
                    key={bKey}
                    type="button"
                    onClick={() => setBoardingTheme(bKey)}
                    title={BOARDING_THEMES[bKey].name}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-full border text-[11px] font-medium transition ${
                      active
                        ? isWinter
                          ? "px-2.5 py-1 bg-slate-900 border-slate-900 text-white shadow-sm"
                          : "px-2.5 py-1 bg-white/15 border-white/40 text-white"
                        : isWinter
                        ? "w-7 h-7 bg-white/85 border-slate-200 hover:border-slate-400"
                        : "w-7 h-7 bg-[#161719]/85 border-white/15 hover:border-white/40"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/25 shrink-0"
                      style={{ backgroundColor: BOARDING_THEMES[bKey].dotColor }}
                    />
                    {active && (
                      <span className="truncate">{BOARDING_THEMES[bKey].name}</span>
                    )}
                  </button>
                );
              })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div
              className={`inline-flex rounded-full p-0.5 border text-[10.5px] font-semibold shrink-0 ${
                isWinter
                  ? "bg-white/80 border-slate-200"
                  : "bg-[#161719]/80 border-white/12"
              }`}
            >
              <button
                type="button"
                onClick={() => setRatio("xhs")}
                className={`px-2 py-0.5 rounded-full transition ${
                  ratio === "xhs"
                    ? isWinter
                      ? "bg-slate-900 text-white"
                      : "bg-[#D4F06A] text-[#111214]"
                    : isWinter
                    ? "text-slate-500"
                    : "text-zinc-400"
                }`}
              >
                3:4
              </button>
              <button
                type="button"
                onClick={() => setRatio("story")}
                className={`px-2 py-0.5 rounded-full transition ${
                  ratio === "story"
                    ? isWinter
                      ? "bg-slate-900 text-white"
                      : "bg-[#D4F06A] text-[#111214]"
                    : isWinter
                    ? "text-slate-500"
                    : "text-zinc-400"
                }`}
              >
                9:16
              </button>
            </div>

            {onEditUserName && (
              <button
                type="button"
                onClick={onEditUserName}
                title="设置或修改海报署名 ID"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[11px] font-medium transition shrink-0 max-w-[84px] ${
                  cleanUserName
                    ? isWinter
                      ? "bg-white border-slate-300 text-slate-800 hover:border-slate-500"
                      : "bg-[#D4F06A]/12 border-[#D4F06A]/40 text-[#D4F06A] hover:bg-[#D4F06A]/20"
                    : isWinter
                    ? "bg-white/75 border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-400"
                    : "bg-[#161719]/80 border-white/12 text-zinc-400 hover:text-white hover:border-white/30"
                }`}
              >
                <Pencil className="w-3 h-3 shrink-0" />
                <span className="truncate">{cleanUserName || "署名"}</span>
              </button>
            )}
          </div>
        </div>

        {/* POSTER FRAME */}
        <div
          className={`w-full max-w-[460px] p-2 sm:p-3 rounded-[28px] border shadow-2xl flex justify-center ${
            isWinter
              ? "bg-white/65 border-slate-200/80"
              : "bg-[#0D0E10]/80 border-white/[0.08]"
          }`}
        >
          {posterStyle === "receipt" ? (
            <ReceiptPoster
              ref={posterRef}
              mode="tracks"
              paperTheme={receiptTheme}
              ratio={ratio}
              userName={userName}
              totalMinutes={report.totalMinutes}
              totalHours={report.totalHours}
              activePlatformCount={report.activePlatformCount}
              uniqueCount={visibleUniqueCount}
              platformBreakdown={report.platformBreakdown}
              items={posterItems}
              hideStats={hideStats}
            />
          ) : posterStyle === "vinyl" ? (
            <VinylPoster
              ref={posterRef}
              mode="tracks"
              vinylTheme={vinylTheme}
              ratio={ratio}
              userName={userName}
              totalMinutes={report.totalMinutes}
              totalHours={report.totalHours}
              activePlatformCount={report.activePlatformCount}
              uniqueCount={visibleUniqueCount}
              platformBreakdown={report.platformBreakdown}
              items={posterItems}
              hideStats={hideStats}
            />
          ) : posterStyle === "cassette" ? (
            <CassettePoster
              ref={posterRef}
              mode="tracks"
              cassetteTheme={cassetteTheme}
              ratio={ratio}
              userName={userName}
              totalMinutes={report.totalMinutes}
              totalHours={report.totalHours}
              activePlatformCount={report.activePlatformCount}
              uniqueCount={visibleUniqueCount}
              platformBreakdown={report.platformBreakdown}
              items={posterItems}
              hideStats={hideStats}
            />
          ) : posterStyle === "boarding" ? (
            <BoardingPassPoster
              ref={posterRef}
              mode="tracks"
              boardingTheme={boardingTheme}
              ratio={ratio}
              userName={userName}
              totalMinutes={report.totalMinutes}
              totalHours={report.totalHours}
              activePlatformCount={report.activePlatformCount}
              uniqueCount={visibleUniqueCount}
              platformBreakdown={report.platformBreakdown}
              items={posterItems}
              hideStats={hideStats}
            />
          ) : (
            <div
              ref={posterRef}
            style={{
              background: isPosterLight
                ? "linear-gradient(160deg, #F0F6FD 0%, #FFFFFF 48%, #EAF2FB 100%)"
                : activeTheme.exportBg,
              maxWidth: ratio === "xhs" ? 440 : 410,
              minHeight: ratio === "xhs" ? 588 : 732,
              borderColor: activeTheme.border,
            }}
            className={`relative w-full rounded-[22px] border flex flex-col justify-between overflow-hidden select-none ${
              ratio === "xhs"
                ? "px-5 pb-4 pt-12 sm:px-6 sm:pt-14"
                : "px-5 pb-6 pt-16 sm:px-6 sm:pt-20"
            } ${isPosterLight ? "text-slate-900" : "text-[#F2F3EE]"}`}
          >
            {/* Bespoke Art Plate Background (composited natively on canvas during export for 100% iOS Safari reliability) */}
            {activeTheme.artSrc && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={activeTheme.artSrc}
                  src={activeTheme.artSrc}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="sync"
                  data-poster-art-bg="true"
                  className="absolute inset-0 w-full h-full object-cover object-top pointer-events-none select-none"
                />
                {/* Soft readability veil over the center list while preserving vivid top & bottom wave bleed */}
                <div
                  data-poster-art-bg="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(16,17,18,0.02) 0%, rgba(16,17,18,0.34) 20%, rgba(16,17,18,0.64) 48%, rgba(16,17,18,0.48) 82%, rgba(16,17,18,0.16) 100%)",
                  }}
                />
              </>
            )}

            {/* TOP-LEFT TITLE + ENLARGED LISTENING MINUTES + PLATFORM BAR */}
            <div className="relative z-10 text-left">
              {cleanUserName ? (
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`flex items-baseline min-w-0 text-[15px] sm:text-[17px] font-black tracking-tight ${
                      isPosterLight ? "text-slate-900" : "text-[#F5F6F1]"
                    }`}
                  >
                    <span className="truncate">{cleanUserName}</span>
                    <span className="shrink-0">的 2026 年度报告</span>
                  </div>
                  <span
                    className={`px-1.5 py-[1px] rounded text-[9.5px] font-bold tracking-[0.08em] shrink-0 border ${
                      isPosterLight
                        ? "border-slate-300 text-slate-600 bg-white/75"
                        : "border-white/20 text-white/75 bg-white/[0.06]"
                    }`}
                  >
                    歌曲总榜
                  </span>
                </div>
              ) : (
                <div
                  className={`text-[15px] sm:text-[17px] font-black tracking-tight truncate ${
                    isPosterLight ? "text-slate-900" : "text-[#F5F6F1]"
                  }`}
                >
                  2026 年度歌曲总榜
                </div>
              )}

              <div className="mt-1.5 flex items-baseline justify-between gap-2 flex-wrap">
                {hideStats ? (
                  <>
                    <div className="flex items-baseline gap-1.5 tabular-nums">
                      <span
                        className={`font-black tracking-tight leading-none ${
                          ratio === "xhs"
                            ? "text-[23px] sm:text-[26px]"
                            : "text-[26px] sm:text-[30px]"
                        } ${activeTheme.glowClass}`}
                        style={{ color: isPosterLight ? "#0F172A" : activeTheme.accent }}
                      >
                        TOP {posterItems.length}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isPosterLight ? "text-slate-600" : "text-white/75"
                        }`}
                      >
                        年度精选
                      </span>
                    </div>
                    <span
                      className={`text-[10.5px] tabular-nums ${
                        isPosterLight ? "text-slate-400" : "text-white/50"
                      }`}
                    >
                      {report.activePlatformCount} 平台汇总
                    </span>
                  </>
                ) : (
                  <>
                    <div className="flex items-baseline gap-1.5 tabular-nums">
                      <span
                        className={`text-xs font-medium ${
                          isPosterLight ? "text-slate-500" : "text-white/65"
                        }`}
                      >
                        听了
                      </span>
                      <span
                        className={`font-black tracking-tight leading-none ${
                          ratio === "xhs"
                            ? "text-[26px] sm:text-[30px]"
                            : "text-[30px] sm:text-[34px]"
                        } ${activeTheme.glowClass}`}
                        style={{ color: isPosterLight ? "#0F172A" : activeTheme.accent }}
                      >
                        {report.totalMinutes.toLocaleString()}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          isPosterLight ? "text-slate-600" : "text-white/75"
                        }`}
                      >
                        分钟
                      </span>
                    </div>

                    <span
                      className={`text-[10.5px] tabular-nums ${
                        isPosterLight ? "text-slate-400" : "text-white/50"
                      }`}
                    >
                      {report.totalHours} 小时 · {report.activePlatformCount} 平台
                    </span>
                  </>
                )}
              </div>

              {/* Ultra-thin platform proportion bar */}
              <div className="mt-2.5">
                <div
                  className={`h-[3px] w-full rounded-full overflow-hidden flex ${
                    isPosterLight ? "bg-slate-200/80" : "bg-white/15"
                  }`}
                >
                  {report.platformBreakdown.map((p) =>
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
                  className={`mt-1.5 flex flex-wrap items-center justify-between gap-x-2.5 gap-y-0.5 text-[9.5px] tabular-nums ${
                    isPosterLight ? "text-slate-500" : "text-white/65"
                  }`}
                >
                  {report.platformBreakdown
                    .filter((p) => p.minutes > 0)
                    .map((p) => (
                      <span key={p.platform} className="inline-flex items-center gap-1">
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: PLATFORMS[p.platform].color }}
                        />
                        {PLATFORMS[p.platform].shortName} {p.percentage.toFixed(0)}%
                      </span>
                    ))}
                </div>
              </div>
            </div>

            {/* HERO SPOTLIGHT: NO.1 ANNUAL SONG */}
            {championTrack && (
              <div
                className={`relative z-10 border-y ${
                  ratio === "xhs" ? "mt-3 py-3" : "mt-4 py-4"
                }`}
                style={{
                  borderColor: isPosterLight
                    ? "rgba(2, 132, 199, 0.25)"
                    : `${activeTheme.accent}45`,
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5">
                        <span
                          className="px-1.5 py-0.5 rounded text-[9.5px] font-black tracking-[0.14em] uppercase"
                          style={{
                            backgroundColor: activeTheme.accent,
                            color: isPosterLight ? "#FFFFFF" : "#111214",
                          }}
                        >
                          NO.1
                        </span>
                        <span
                          className={`text-[10.5px] font-bold tracking-[0.14em] uppercase ${
                            isPosterLight ? "text-slate-600" : "text-white/75"
                          }`}
                        >
                          年度单曲
                        </span>
                      </div>
                      {!hideStats && (
                        <div className="tabular-nums text-right">
                          <span
                            className={`text-xs font-extrabold ${
                              isPosterLight ? "text-slate-900" : "text-white"
                            }`}
                          >
                            {championTrack.totalMinutes}分
                          </span>
                          <span
                            className={`text-[10px] ml-1.5 ${
                              isPosterLight ? "text-slate-400" : "text-white/50"
                            }`}
                          >
                            {championTrack.totalPlays}次
                          </span>
                        </div>
                      )}
                    </div>

                    <div
                      className={`mt-1.5 font-black tracking-tight leading-[1.12] truncate ${championTitleSizeClass} ${activeTheme.glowClass}`}
                      style={{ color: isPosterLight ? "#0F172A" : activeTheme.accent }}
                    >
                      {championTrack.primaryText}
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <div
                        className={`text-xs font-semibold truncate ${
                          isPosterLight ? "text-slate-600" : "text-white/80"
                        }`}
                      >
                        {championTrack.secondaryText}
                      </div>
                      <div className="inline-flex items-center gap-1.5 shrink-0">
                        <span className="inline-flex items-center gap-1">
                          {championTrack.distinctPlatforms.map((pid) => (
                            <span
                              key={pid}
                              className="w-2 h-2 rounded-full inline-block"
                              style={{ backgroundColor: PLATFORMS[pid].color }}
                            />
                          ))}
                        </span>
                        <span
                          className={`text-[10px] ${
                            isPosterLight ? "text-slate-500" : "text-white/55"
                          }`}
                        >
                          {championTrack.distinctPlatforms
                            .map((pid) => PLATFORMS[pid].shortName)
                            .join(" · ")}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* MIDDLE: ENLARGED HAIRLINE LIST (#2 - #10) */}
            {runnerUpTracks.length > 0 && (
              <div className={`relative z-10 ${ratio === "xhs" ? "my-2.5" : "my-3.5"}`}>
                <div
                  className={`flex items-center justify-between text-[9.5px] font-semibold tracking-[0.16em] uppercase mb-1 ${
                    isPosterLight ? "text-slate-400" : "text-white/45"
                  }`}
                >
                  <span>TOP 02 — {String(posterItems.length).padStart(2, "0")}</span>
                  <span>共 {visibleUniqueCount} 首上榜</span>
                </div>

                <div
                  className="border-b"
                  style={{ borderColor: activeTheme.hairline }}
                >
                  {runnerUpTracks.map((t, idx) => {
                    const rank = idx + 2;
                    const isPodium = rank <= 3;

                    return (
                      <div
                        key={t.id}
                        style={{
                          borderTopWidth: idx === 0 ? 0 : 1,
                          borderColor: activeTheme.hairline,
                        }}
                        className={`flex items-center justify-between gap-2.5 ${
                          ratio === "xhs" ? "py-[6px]" : "py-[7.5px]"
                        }`}
                      >
                        <div className="flex items-baseline gap-2.5 min-w-0 flex-1">
                          <span
                            className={`tabular-nums w-4 shrink-0 ${
                              isPodium ? "text-xs font-extrabold" : "text-[11px] font-semibold"
                            } ${isPosterLight ? "text-slate-400" : "text-white/55"}`}
                          >
                            {rank}
                          </span>

                          {ratio === "xhs" ? (
                            <div className="flex items-baseline gap-1.5 min-w-0 flex-1">
                              <span
                                className={`font-extrabold tracking-tight truncate ${
                                  isPodium ? "text-[15px]" : "text-[13.5px]"
                                }`}
                                style={{ color: activeTheme.titleColor }}
                              >
                                {t.primaryText}
                              </span>
                              <span
                                className={`text-[10.5px] truncate shrink-0 max-w-[32%] ${
                                  isPosterLight ? "text-slate-500" : "text-white/55"
                                }`}
                              >
                                {t.secondaryText}
                              </span>
                              <span className="inline-flex items-center gap-0.5 shrink-0 self-center">
                                {t.distinctPlatforms.map((pid) => (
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
                                  isPodium ? "text-[15.5px]" : "text-[14px]"
                                }`}
                                style={{ color: activeTheme.titleColor }}
                              >
                                {t.primaryText}
                              </div>
                              <div
                                className={`text-[10px] leading-tight mt-0.5 truncate flex items-center gap-1.5 ${
                                  isPosterLight ? "text-slate-500" : "text-white/55"
                                }`}
                              >
                                <span className="truncate">{t.secondaryText}</span>
                                <span className="inline-flex items-center gap-0.5 shrink-0">
                                  {t.distinctPlatforms.map((pid) => (
                                    <span
                                      key={pid}
                                      className="w-1.5 h-1.5 rounded-full inline-block"
                                      style={{ backgroundColor: PLATFORMS[pid].color }}
                                    />
                                  ))}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        {!hideStats && (
                          <div className="text-right shrink-0 tabular-nums leading-tight">
                            <span
                              className={`text-[11px] font-bold ${
                                isPosterLight ? "text-slate-800" : "text-white/85"
                              }`}
                            >
                              {t.totalMinutes}分
                            </span>
                            <span
                              className={`text-[9.5px] ml-1.5 ${
                                isPosterLight ? "text-slate-400" : "text-white/40"
                              }`}
                            >
                              {t.totalPlays}次
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* BOTTOM SLEEVE STAMP WITH QR CODE */}
            <div className="relative z-10 pt-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: activeTheme.accent,
                    color: isPosterLight ? "#FFFFFF" : "#111214",
                  }}
                >
                  <Disc3 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div
                    className="text-[11px] font-extrabold tracking-[0.14em] uppercase truncate"
                    style={{ color: activeTheme.accent }}
                  >
                    OMNIWRAPPED · 2026
                  </div>
                  <div
                    className={`text-[9.5px] mt-0.5 truncate ${
                      isPosterLight ? "text-slate-500" : "text-white/55"
                    }`}
                  >
                    音轨合一 · 扫码生成你的年度总榜
                  </div>
                </div>
              </div>

              <PosterQrBadge isLight={isPosterLight} size={ratio === "xhs" ? 46 : 50} />
            </div>
          </div>
          )}
        </div>

        {/* RANK-ONLY SCREENSHOT GUIDANCE BANNER */}
        {showRankOnlyNotice && (
          <div
            className={`w-full max-w-[440px] mt-3.5 rounded-2xl border px-3.5 py-2.5 flex items-start gap-2.5 text-xs transition ${
              isWinter
                ? "bg-amber-50/90 border-amber-200/90 text-amber-950"
                : "bg-amber-400/[0.08] border-amber-300/25 text-amber-100/95"
            }`}
          >
            <Info
              className={`w-4 h-4 mt-0.5 shrink-0 ${
                isWinter ? "text-amber-600" : "text-amber-300"
              }`}
            />
            <div className="min-w-0 flex-1 leading-relaxed">
              <div className="text-[11.5px] font-bold">部分平台截图未包含播放次数</div>
              <p
                className={`text-[11px] mt-0.5 ${
                  isWinter ? "text-amber-900/80" : "text-amber-100/75"
                }`}
              >
                如 Spotify 等仅含名次的截图，可能导致部分歌曲未能上榜或名次略有偏差。可点下方
                <strong className="font-semibold">「编辑榜单」</strong>
                手动微调排名或补充曲目。
              </p>
              <button
                type="button"
                onClick={() => setShowBoardEditor(true)}
                className={`mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold underline-offset-2 hover:underline ${
                  isWinter ? "text-amber-800" : "text-[#D4F06A]"
                }`}
              >
                <span>去编辑榜单微调排名</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setRankHintDismissed(true)}
              aria-label="关闭提示"
              className={`p-1 rounded-full shrink-0 transition ${
                isWinter
                  ? "text-amber-700/60 hover:bg-amber-200/50 hover:text-amber-900"
                  : "text-amber-200/50 hover:bg-white/10 hover:text-amber-100"
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* BOTTOM ACTION BAR: EDIT BOARD + SAVE / SHARE POSTER */}
        <div className="w-full max-w-[440px] mt-3.5 flex items-center gap-2">
          {onChangeCustomization && (
            <button
              type="button"
              onClick={() => setShowBoardEditor(true)}
              className={`relative px-4 py-3.5 rounded-full text-xs sm:text-sm font-bold border inline-flex items-center justify-center gap-1.5 shrink-0 transition ${
                hasCustomEdits
                  ? isWinter
                    ? "bg-sky-50 border-sky-300 text-sky-800 hover:bg-sky-100"
                    : "bg-[#D4F06A]/12 border-[#D4F06A]/45 text-[#D4F06A] hover:bg-[#D4F06A]/20"
                  : showRankOnlyNotice
                  ? isWinter
                    ? "bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100"
                    : "bg-amber-400/12 border-amber-300/45 text-amber-100 hover:bg-amber-400/20"
                  : isWinter
                  ? "bg-white/90 border-slate-200 text-slate-700 hover:border-slate-400 hover:text-slate-900"
                  : "bg-[#161719]/85 border-white/14 text-zinc-200 hover:border-white/35 hover:text-white"
              }`}
              title="微调排名、隐藏不想展示的歌曲、修改名称时长，或添加自定义歌曲"
            >
              {showRankOnlyNotice && !hasCustomEdits && (
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
              )}
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>编辑榜单</span>
            </button>
          )}
          <button
            type="button"
            disabled={exporting}
            onClick={handleGeneratePoster}
            className={`flex-1 py-3.5 rounded-full text-sm font-extrabold disabled:opacity-50 flex items-center justify-center gap-2 transition ${primaryBtnCls}`}
          >
            {exporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                正在生成图片...
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4" />
                保存 / 分享海报
              </>
            )}
          </button>
        </div>

        <a
          href="https://github.com/Fr77889/omniwrapped-2026"
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center gap-1 text-[11px] transition ${
            isWinter
              ? "text-slate-400 hover:text-slate-700"
              : "text-white/40 hover:text-[#D4F06A]"
          }`}
        >
          <span>开源免费 · 喜欢的话欢迎去 GitHub 点颗 Star</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>

      {/* BOARD CUSTOMIZATION MODAL (HIDE / EDIT / ADD CUSTOM TRACKS) */}
      {onChangeCustomization && (
        <BoardEditorModal
          open={showBoardEditor}
          onClose={() => setShowBoardEditor(false)}
          mode="tracks"
          isWinter={isWinter}
          allItems={allEditableItems}
          rankOnlyCount={report.rankOnlyEntryCount}
          customization={customization}
          onChangeCustomization={onChangeCustomization}
        />
      )}

      {/* MOBILE NATIVE SHARE + WECHAT LONG-PRESS SAVE MODAL (portaled to body above header & bottom bar) */}
      {generatedPngUrl &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[999] flex flex-col items-center justify-center px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-black/94 backdrop-blur-lg"
            onClick={handleClosePreviewModal}
          >
            <div
              className="w-full max-w-md flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-full flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#D4F06A]">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>
                    {canNativeShare
                      ? "可点下方调起分享，或长按图片保存"
                      : "长按下方图片可保存到相册"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleClosePreviewModal}
                  aria-label="关闭预览"
                  className="p-1.5 rounded-full bg-white/10 text-zinc-200 hover:bg-white/20 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={generatedPngUrl}
                alt="OmniWrapped 2026 年度歌曲海报"
                className="max-h-[calc(100dvh-10.5rem)] max-w-full w-auto object-contain rounded-2xl shadow-2xl border border-white/15"
              />

              <div className="mt-4 w-full flex items-center gap-2">
                {canNativeShare && preferNativeSharePrimary ? (
                  <>
                    <button
                      type="button"
                      disabled={sharingNative}
                      onClick={handleNativeShare}
                      className="flex-1 py-2.5 rounded-full text-xs font-extrabold bg-[#D4F06A] text-[#111214] hover:bg-[#e1f887] disabled:opacity-60 flex items-center justify-center gap-1.5 transition"
                    >
                      {sharingNative ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Share2 className="w-4 h-4" />
                      )}
                      分享 / 存相册
                    </button>
                    <button
                      type="button"
                      onClick={handleDirectDownload}
                      className="px-4 py-2.5 rounded-full text-xs font-semibold bg-white/12 text-zinc-100 hover:bg-white/20 flex items-center justify-center gap-1.5 transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      下载
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleDirectDownload}
                      className="flex-1 py-2.5 rounded-full text-xs font-extrabold bg-[#D4F06A] text-[#111214] hover:bg-[#e1f887] flex items-center justify-center gap-1.5 transition"
                    >
                      <Download className="w-4 h-4" />
                      下载图片
                    </button>
                    {canNativeShare && (
                      <button
                        type="button"
                        disabled={sharingNative}
                        onClick={handleNativeShare}
                        className="px-4 py-2.5 rounded-full text-xs font-semibold bg-white/12 text-zinc-100 hover:bg-white/20 disabled:opacity-60 flex items-center justify-center gap-1.5 transition"
                      >
                        {sharingNative ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                        分享
                      </button>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={handleClosePreviewModal}
                  className="px-4 py-2.5 rounded-full text-xs font-medium bg-white/10 text-zinc-200 hover:bg-white/15 transition"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
