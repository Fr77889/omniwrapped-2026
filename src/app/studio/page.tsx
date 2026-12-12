"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArtistMergeOptions,
  MergeOptions,
  PlatformId,
  PlatformSummary,
  RawArtistEntry,
  RawTrackEntry,
  StudioBoardMode,
} from "@/types/music";
import {
  BoardCustomizationState,
  EMPTY_BOARD_CUSTOMIZATION,
} from "@/types/poster";
import { buildUnifiedArtistReport, buildUnifiedReport } from "@/lib/merge-engine";
import {
  clearStudioStateStorage,
  loadStudioState,
  saveStudioState,
} from "@/lib/studio-storage";
import { useAppTheme } from "@/lib/use-app-theme";
import { ArtBackdrop } from "@/components/ArtBackdrop";
import { SnowfallEffect } from "@/components/SnowfallEffect";
import { ReportDashboard } from "@/components/ReportDashboard";
import { ImportWorkbench } from "@/components/ImportWorkbench";
import { PosterStudio } from "@/components/PosterStudio";
import { ArtistImportWorkbench } from "@/components/ArtistImportWorkbench";
import { ArtistPosterStudio } from "@/components/ArtistPosterStudio";
import { ArtistReportDashboard } from "@/components/ArtistReportDashboard";
import {
  ArrowLeft,
  AudioWaveform,
  BarChart3,
  Disc3,
  Mic2,
  Music2,
  Plus,
  Share2,
  Snowflake,
  Sparkles,
  Trash2,
  User,
  X,
} from "lucide-react";

type StudioStage = "import" | "poster" | "report";

const INITIAL_SUMMARIES: Record<PlatformId, PlatformSummary> = {
  netease: { platform: "netease", enabled: true, totalMinutes: 0 },
  qq: { platform: "qq", enabled: true, totalMinutes: 0 },
  spotify: { platform: "spotify", enabled: true, totalMinutes: 0 },
  apple: { platform: "apple", enabled: true, totalMinutes: 0 },
};

function StudioContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode: StudioBoardMode =
    searchParams.get("mode") === "artists" ? "artists" : "tracks";

  const { isWinter, setTheme } = useAppTheme();
  const [boardMode, setBoardMode] = useState<StudioBoardMode>(initialMode);
  const [trackStage, setTrackStage] = useState<StudioStage>("import");
  const [artistStage, setArtistStage] = useState<StudioStage>("import");
  const [storageHydrated, setStorageHydrated] = useState(false);
  const [userName, setUserName] = useState("");
  const [showIdModal, setShowIdModal] = useState(false);
  const [draftUserId, setDraftUserId] = useState("");
  const [idModalFromPoster, setIdModalFromPoster] = useState(false);
  const [emptyHint, setEmptyHint] = useState(false);
  const [confirmingClear, setConfirmingClear] = useState(false);

  const isArtistsMode = boardMode === "artists";
  const stage: StudioStage = isArtistsMode ? artistStage : trackStage;
  const setStage = (next: StudioStage) => {
    if (isArtistsMode) {
      setArtistStage(next);
    } else {
      setTrackStage(next);
    }
  };

  // Tracks board state
  const [summaries, setSummaries] =
    useState<Record<PlatformId, PlatformSummary>>(INITIAL_SUMMARIES);
  const [rawTracks, setRawTracks] = useState<RawTrackEntry[]>([]);
  const [mergeOptions, setMergeOptions] = useState<MergeOptions>({
    mergeLiveVersions: true,
    mergeRemixes: false,
    completionRate: 0.92,
    rankWeightMode: "balanced",
    manualGroupOverrides: {},
  });
  const [trackCustomization, setTrackCustomization] =
    useState<BoardCustomizationState>(EMPTY_BOARD_CUSTOMIZATION);

  // Artists board state (parallel & independent)
  const [artistSummaries, setArtistSummaries] =
    useState<Record<PlatformId, PlatformSummary>>(INITIAL_SUMMARIES);
  const [rawArtists, setRawArtists] = useState<RawArtistEntry[]>([]);
  const [artistMergeOptions, setArtistMergeOptions] = useState<ArtistMergeOptions>({
    completionRate: 0.92,
    rankWeightMode: "balanced",
    manualGroupOverrides: {},
  });
  const [artistCustomization, setArtistCustomization] =
    useState<BoardCustomizationState>(EMPTY_BOARD_CUSTOMIZATION);

  useEffect(() => {
    const paramMode: StudioBoardMode =
      searchParams.get("mode") === "artists" ? "artists" : "tracks";
    setBoardMode(paramMode);
  }, [searchParams]);

  // Hydrate persisted session from localStorage (guards against mobile browser background reloads)
  useEffect(() => {
    const saved = loadStudioState();
    if (saved) {
      setUserName(saved.userName || "");

      const tSummaries = saved.tracks.summaries || INITIAL_SUMMARIES;
      const tTracks = saved.tracks.rawTracks || [];
      setSummaries(tSummaries);
      setRawTracks(tTracks);
      if (saved.tracks.mergeOptions) {
        setMergeOptions({
          ...saved.tracks.mergeOptions,
          rankWeightMode: saved.tracks.mergeOptions.rankWeightMode || "balanced",
        });
      }
      if (saved.tracks.customization) {
        setTrackCustomization({
          ...EMPTY_BOARD_CUSTOMIZATION,
          ...saved.tracks.customization,
        });
      }
      const hasTrackSaved =
        tTracks.length > 0 ||
        Object.values(tSummaries).some((s) => (s?.totalMinutes || 0) > 0);
      if (hasTrackSaved && saved.tracks.stage) {
        setTrackStage(saved.tracks.stage);
      }

      const aSummaries = saved.artists.summaries || INITIAL_SUMMARIES;
      const aArtists = saved.artists.rawArtists || [];
      setArtistSummaries(aSummaries);
      setRawArtists(aArtists);
      if (saved.artists.mergeOptions) {
        setArtistMergeOptions({
          ...saved.artists.mergeOptions,
          rankWeightMode: saved.artists.mergeOptions.rankWeightMode || "balanced",
        });
      }
      if (saved.artists.customization) {
        setArtistCustomization({
          ...EMPTY_BOARD_CUSTOMIZATION,
          ...saved.artists.customization,
        });
      }
      const hasArtistSaved =
        aArtists.length > 0 ||
        Object.values(aSummaries).some((s) => (s?.totalMinutes || 0) > 0);
      if (hasArtistSaved && saved.artists.stage) {
        setArtistStage(saved.artists.stage);
      }
    }
    setStorageHydrated(true);
  }, []);

  // Auto-persist studio progress locally (debounced) once hydrated
  useEffect(() => {
    if (!storageHydrated) return;
    const timer = window.setTimeout(() => {
      const hasAnyTracks =
        rawTracks.length > 0 ||
        Object.values(summaries).some((s) => (s?.totalMinutes || 0) > 0) ||
        trackCustomization.customItems.length > 0;
      const hasAnyArtists =
        rawArtists.length > 0 ||
        Object.values(artistSummaries).some((s) => (s?.totalMinutes || 0) > 0) ||
        artistCustomization.customItems.length > 0;

      if (!hasAnyTracks && !hasAnyArtists && !userName.trim()) {
        clearStudioStateStorage();
        return;
      }

      saveStudioState({
        version: 1,
        savedAt: Date.now(),
        userName,
        tracks: {
          summaries,
          rawTracks,
          mergeOptions,
          customization: trackCustomization,
          stage: trackStage,
        },
        artists: {
          summaries: artistSummaries,
          rawArtists,
          mergeOptions: artistMergeOptions,
          customization: artistCustomization,
          stage: artistStage,
        },
      });
    }, 220);

    return () => window.clearTimeout(timer);
  }, [
    storageHydrated,
    userName,
    summaries,
    rawTracks,
    mergeOptions,
    trackCustomization,
    trackStage,
    artistSummaries,
    rawArtists,
    artistMergeOptions,
    artistCustomization,
    artistStage,
  ]);

  useEffect(() => {
    if (!showIdModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowIdModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showIdModal]);

  useEffect(() => {
    if (!confirmingClear) return;
    const timer = window.setTimeout(() => setConfirmingClear(false), 3500);
    return () => window.clearTimeout(timer);
  }, [confirmingClear]);

  const handleSwitchBoardMode = (nextMode: StudioBoardMode) => {
    if (nextMode === boardMode) return;
    setBoardMode(nextMode);
    setEmptyHint(false);
    setConfirmingClear(false);
    router.replace(`/studio?mode=${nextMode}`, { scroll: false });
  };

  const trackReport = useMemo(
    () => buildUnifiedReport(summaries, rawTracks, mergeOptions),
    [summaries, rawTracks, mergeOptions]
  );

  const artistReport = useMemo(
    () => buildUnifiedArtistReport(artistSummaries, rawArtists, artistMergeOptions),
    [artistSummaries, rawArtists, artistMergeOptions]
  );

  const hasUserData = isArtistsMode
    ? artistReport.totalMinutes > 0 || rawArtists.length > 0
    : trackReport.totalMinutes > 0 || rawTracks.length > 0;

  // --- Track Handlers ---
  const handleUpdateSummary = (platform: PlatformId, patch: Partial<PlatformSummary>) => {
    setEmptyHint(false);
    setSummaries((prev) => ({
      ...prev,
      [platform]: { ...prev[platform], ...patch },
    }));
  };

  const handleAddTracks = (newTracks: RawTrackEntry[]) => {
    setEmptyHint(false);
    setRawTracks((prev) => [...newTracks, ...prev]);
  };

  const handleDeleteTrack = (id: string) => {
    setRawTracks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleChangeSingleTrackPlatform = (id: string, newPlatform: PlatformId) => {
    setRawTracks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, platform: newPlatform } : t))
    );
  };

  const handleUpdateTrack = (id: string, patch: Partial<RawTrackEntry>) => {
    setRawTracks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...patch } : t))
    );
  };

  const handleReassignScreenshotPlatform = (
    trackIds: string[],
    oldPlatform: PlatformId,
    newPlatform: PlatformId,
    migratedMinutes?: number | null
  ) => {
    if (oldPlatform === newPlatform) return;
    if (trackIds.length > 0) {
      const idSet = new Set(trackIds);
      setRawTracks((prev) =>
        prev.map((t) => (idSet.has(t.id) ? { ...t, platform: newPlatform } : t))
      );
    }
    if (migratedMinutes && migratedMinutes > 0) {
      setSummaries((prev) => {
        const oldSum = prev[oldPlatform];
        const newSum = prev[newPlatform];
        return {
          ...prev,
          [oldPlatform]: {
            ...oldSum,
            totalMinutes: Math.max(0, (oldSum.totalMinutes || 0) - migratedMinutes),
          },
          [newPlatform]: {
            ...newSum,
            enabled: true,
            totalMinutes: Math.max(newSum.totalMinutes || 0, migratedMinutes),
            sourceNote: "已手动调整所属平台",
          },
        };
      });
    }
  };

  const handleRemoveScreenshotData = (
    trackIds: string[],
    platform: PlatformId,
    removedMinutes?: number | null
  ) => {
    if (trackIds.length > 0) {
      const idSet = new Set(trackIds);
      setRawTracks((prev) => prev.filter((t) => !idSet.has(t.id)));
    }
    if (removedMinutes && removedMinutes > 0) {
      setSummaries((prev) => ({
        ...prev,
        [platform]: {
          ...prev[platform],
          totalMinutes: Math.max(0, (prev[platform].totalMinutes || 0) - removedMinutes),
        },
      }));
    }
  };

  const handleUpdateMergeOptions = (patch: Partial<MergeOptions>) => {
    setMergeOptions((prev) => ({ ...prev, ...patch }));
  };

  const handleManualMergeKeys = (keepKey: string, mergeKeys: string[]) => {
    setMergeOptions((prev) => {
      const nextOverrides = { ...prev.manualGroupOverrides };
      for (const mk of mergeKeys) {
        nextOverrides[mk] = keepKey;
      }
      return { ...prev, manualGroupOverrides: nextOverrides };
    });
  };

  // --- Artist Handlers ---
  const handleUpdateArtistSummary = (platform: PlatformId, patch: Partial<PlatformSummary>) => {
    setEmptyHint(false);
    setArtistSummaries((prev) => ({
      ...prev,
      [platform]: { ...prev[platform], ...patch },
    }));
  };

  const handleAddArtists = (newArtists: RawArtistEntry[]) => {
    setEmptyHint(false);
    setRawArtists((prev) => [...newArtists, ...prev]);
  };

  const handleDeleteArtist = (id: string) => {
    setRawArtists((prev) => prev.filter((a) => a.id !== id));
  };

  const handleChangeSingleArtistPlatform = (id: string, newPlatform: PlatformId) => {
    setRawArtists((prev) =>
      prev.map((a) => (a.id === id ? { ...a, platform: newPlatform } : a))
    );
  };

  const handleUpdateArtist = (id: string, patch: Partial<RawArtistEntry>) => {
    setRawArtists((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...patch } : a))
    );
  };

  const handleReassignArtistScreenshotPlatform = (
    artistIds: string[],
    oldPlatform: PlatformId,
    newPlatform: PlatformId,
    migratedMinutes?: number | null
  ) => {
    if (oldPlatform === newPlatform) return;
    if (artistIds.length > 0) {
      const idSet = new Set(artistIds);
      setRawArtists((prev) =>
        prev.map((a) => (idSet.has(a.id) ? { ...a, platform: newPlatform } : a))
      );
    }
    if (migratedMinutes && migratedMinutes > 0) {
      setArtistSummaries((prev) => {
        const oldSum = prev[oldPlatform];
        const newSum = prev[newPlatform];
        return {
          ...prev,
          [oldPlatform]: {
            ...oldSum,
            totalMinutes: Math.max(0, (oldSum.totalMinutes || 0) - migratedMinutes),
          },
          [newPlatform]: {
            ...newSum,
            enabled: true,
            totalMinutes: Math.max(newSum.totalMinutes || 0, migratedMinutes),
            sourceNote: "已手动调整所属平台",
          },
        };
      });
    }
  };

  const handleRemoveArtistScreenshotData = (
    artistIds: string[],
    platform: PlatformId,
    removedMinutes?: number | null
  ) => {
    if (artistIds.length > 0) {
      const idSet = new Set(artistIds);
      setRawArtists((prev) => prev.filter((a) => !idSet.has(a.id)));
    }
    if (removedMinutes && removedMinutes > 0) {
      setArtistSummaries((prev) => ({
        ...prev,
        [platform]: {
          ...prev[platform],
          totalMinutes: Math.max(0, (prev[platform].totalMinutes || 0) - removedMinutes),
        },
      }));
    }
  };

  const handleUpdateArtistMergeOptions = (patch: Partial<ArtistMergeOptions>) => {
    setArtistMergeOptions((prev) => ({ ...prev, ...patch }));
  };

  const handleManualMergeArtistKeys = (keepKey: string, mergeKeys: string[]) => {
    setArtistMergeOptions((prev) => {
      const nextOverrides = { ...prev.manualGroupOverrides };
      for (const mk of mergeKeys) {
        nextOverrides[mk] = keepKey;
      }
      return { ...prev, manualGroupOverrides: nextOverrides };
    });
  };

  // --- Shared Actions ---
  const commitUserIdAndProceed = (nextId: string) => {
    setUserName(nextId.trim());
    setShowIdModal(false);
    if (!idModalFromPoster) {
      setStage("poster");
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  const handleGeneratePoster = () => {
    if (!hasUserData) {
      setEmptyHint(true);
      setTimeout(() => setEmptyHint(false), 3000);
      return;
    }
    setDraftUserId(userName);
    setIdModalFromPoster(false);
    setShowIdModal(true);
  };

  const handleOpenEditUserName = () => {
    setDraftUserId(userName);
    setIdModalFromPoster(true);
    setShowIdModal(true);
  };

  const handleClearAll = () => {
    if (!confirmingClear) {
      setConfirmingClear(true);
      return;
    }
    setConfirmingClear(false);
    if (isArtistsMode) {
      setArtistSummaries(INITIAL_SUMMARIES);
      setRawArtists([]);
      setArtistMergeOptions((prev) => ({ ...prev, manualGroupOverrides: {} }));
      setArtistCustomization(EMPTY_BOARD_CUSTOMIZATION);
    } else {
      setSummaries(INITIAL_SUMMARIES);
      setRawTracks([]);
      setMergeOptions((prev) => ({ ...prev, manualGroupOverrides: {} }));
      setTrackCustomization(EMPTY_BOARD_CUSTOMIZATION);
    }
    setStage("import");
  };

  const generateCtaText = isArtistsMode ? "立即生成歌手总榜" : "立即生成歌曲总榜";

  return (
    <div
      className={`min-h-screen relative transition-colors duration-500 ${
        isWinter
          ? "bg-gradient-to-b from-[#EAF2FB] via-[#F5F9FE] to-[#FFFFFF] text-slate-900"
          : "bg-[#121314] text-[#F2F3EE]"
      }`}
    >
      {/* Background Art Layer: Thermal Soundwave (Default) or Winter Snowfall */}
      {isWinter ? (
        <>
          <SnowfallEffect />
          <div
            className="fixed inset-x-0 top-0 h-[440px] pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 75% 55% at 50% -12%, rgba(125, 195, 255, 0.34), rgba(219, 234, 254, 0.12) 55%, transparent 78%)",
            }}
          />
        </>
      ) : (
        <ArtBackdrop variant="studio" />
      )}

      {/* STUDIO TOP NAVBAR */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-xl transition-colors ${
          isWinter
            ? "border-slate-200/80 bg-white/82"
            : "border-white/[0.1] bg-[#121314]/80"
        }`}
      >
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          {/* Left: Back to Landing + Brand + Compact Board Mode Switcher */}
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2 min-w-0 text-left group"
              title="返回开场首页"
            >
              <span
                className={`p-1.5 rounded-lg transition ${
                  isWinter
                    ? "bg-slate-100 text-slate-600 group-hover:bg-slate-200 group-hover:text-slate-900"
                    : "bg-white/[0.06] text-zinc-400 group-hover:text-white group-hover:bg-white/12"
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
              </span>
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center shrink-0 ${
                  isWinter
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-[#D4F06A] text-[#111214]"
                }`}
              >
                <Disc3 className="w-4 h-4 animate-spin-slow" />
              </div>
              <span
                className={`text-sm sm:text-base font-black tracking-tight transition truncate ${
                  isWinter
                    ? "text-slate-900 group-hover:text-sky-600"
                    : "text-[#F2F3EE] group-hover:text-[#D4F06A]"
                }`}
              >
                音轨合一
              </span>
            </Link>

            <div
              role="group"
              aria-label="切换榜单类型"
              className={`hidden sm:inline-flex items-center rounded-full p-0.5 border ml-1 ${
                isWinter
                  ? "bg-slate-100/90 border-slate-200"
                  : "bg-white/[0.05] border-white/12"
              }`}
            >
              <button
                type="button"
                onClick={() => handleSwitchBoardMode("artists")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                  isArtistsMode
                    ? isWinter
                      ? "bg-slate-900 text-white shadow-sm"
                      : "bg-[#A9ABFF] text-[#111214]"
                    : isWinter
                    ? "text-slate-500 hover:text-slate-900"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Mic2 className="w-3 h-3" />
                <span>歌手总榜</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchBoardMode("tracks")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                  !isArtistsMode
                    ? isWinter
                      ? "bg-slate-900 text-white shadow-sm"
                      : "bg-[#D4F06A] text-[#111214]"
                    : isWinter
                    ? "text-slate-500 hover:text-slate-900"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Music2 className="w-3 h-3" />
                <span>歌曲总榜</span>
              </button>
            </div>
          </div>

          {/* CENTER ACTION */}
          <div className="hidden md:flex items-center gap-2">
            {stage === "import" ? (
              <button
                type="button"
                onClick={handleGeneratePoster}
                className={`inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-extrabold transition ${
                  hasUserData
                    ? isWinter
                      ? "bg-slate-900 text-white hover:bg-slate-800 shadow-[0_10px_24px_-8px_rgba(15,23,42,0.45)]"
                      : isArtistsMode
                      ? "bg-[#A9ABFF] text-[#111214] hover:bg-[#bec0ff]"
                      : "bg-[#D4F06A] text-[#111214] hover:bg-[#e1f887]"
                    : isWinter
                    ? "bg-slate-200/80 text-slate-500 hover:bg-slate-200"
                    : "bg-white/[0.08] text-zinc-400 hover:bg-white/[0.12]"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{generateCtaText}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStage("import")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                    isWinter
                      ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                      : "bg-white/[0.05] border-white/15 text-zinc-200 hover:bg-white/10"
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  继续传图
                </button>
                <div
                  className={`inline-flex items-center rounded-full p-1 border ${
                    isWinter
                      ? "bg-slate-100/90 border-slate-200/90"
                      : "bg-white/[0.05] border-white/[0.12]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setStage("poster")}
                    className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold transition ${
                      stage === "poster"
                        ? isWinter
                          ? "bg-slate-900 text-white shadow-sm"
                          : "bg-[#D4F06A] text-[#111214]"
                        : isWinter
                        ? "text-slate-600 hover:text-slate-900"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>总榜海报</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStage("report")}
                    className={`flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold transition ${
                      stage === "report"
                        ? isWinter
                          ? "bg-slate-900 text-white shadow-sm"
                          : "bg-[#D4F06A] text-[#111214]"
                        : isWinter
                        ? "text-slate-600 hover:text-slate-900"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>合并明细</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Controls: Clear Data + Theme Toggle */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {hasUserData && (
              <button
                type="button"
                onClick={handleClearAll}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-[11px] font-medium transition ${
                  confirmingClear
                    ? isWinter
                      ? "bg-rose-600 border-rose-600 text-white shadow-sm"
                      : "bg-rose-500 border-rose-400 text-white shadow-sm"
                    : isWinter
                    ? "bg-white border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-300"
                    : "bg-white/[0.04] hover:bg-rose-500/15 border-white/12 hover:border-rose-500/35 text-zinc-400 hover:text-rose-300"
                }`}
                title={confirmingClear ? "再次点击确认清空当前榜单数据" : "清空当前已导入的数据"}
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                {confirmingClear ? (
                  <span>确认清空?</span>
                ) : (
                  <span className="hidden sm:inline">清空</span>
                )}
              </button>
            )}

            <div
              role="group"
              aria-label="切换页面视觉主题"
              className={`inline-flex items-center rounded-full p-0.5 border ${
                isWinter
                  ? "bg-slate-100/90 border-slate-200"
                  : "bg-white/[0.05] border-white/12"
              }`}
            >
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                  !isWinter
                    ? "bg-[#D4F06A] text-[#111214]"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                <AudioWaveform className="w-3 h-3" />
                <span>声波</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("winter")}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                  isWinter
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <Snowflake className="w-3 h-3" />
                <span>冬日</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Board Switcher Pill */}
      <div className="sm:hidden relative z-20 max-w-7xl mx-auto px-3.5 pt-3">
        <div
          role="group"
          aria-label="切换榜单类型"
          className={`grid grid-cols-2 rounded-full p-1 border ${
            isWinter
              ? "bg-white/80 border-slate-200/90"
              : "bg-[#151618]/80 border-white/12"
          }`}
        >
          <button
            type="button"
            onClick={() => handleSwitchBoardMode("artists")}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full text-xs font-semibold transition ${
              isArtistsMode
                ? isWinter
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-[#A9ABFF] text-[#111214]"
                : isWinter
                ? "text-slate-500"
                : "text-zinc-400"
            }`}
          >
            <Mic2 className="w-3.5 h-3.5" />
            <span>歌手总榜</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchBoardMode("tracks")}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-full text-xs font-semibold transition ${
              !isArtistsMode
                ? isWinter
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-[#D4F06A] text-[#111214]"
                : isWinter
                ? "text-slate-500"
                : "text-zinc-400"
            }`}
          >
            <Music2 className="w-3.5 h-3.5" />
            <span>歌曲总榜</span>
          </button>
        </div>
      </div>

      {/* Gentle Empty Warning Toast */}
      {emptyHint && (
        <div className="relative z-30 max-w-7xl mx-auto px-3.5 sm:px-6 pt-3">
          <div
            className={`rounded-xl px-4 py-2.5 text-xs font-medium border text-center ${
              isWinter
                ? "bg-amber-50 border-amber-200 text-amber-800"
                : "bg-amber-500/15 border-amber-500/35 text-amber-200"
            }`}
          >
            {isArtistsMode
              ? "请先导入截图或歌手数据，再点击生成歌手总榜。"
              : "请先导入截图或曲目数据，再点击生成歌曲总榜。"}
          </div>
        </div>
      )}

      {/* STUDIO CONTENT */}
      <main className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 pb-28 md:pb-20">
        {isArtistsMode ? (
          <>
            {stage === "import" && (
              <ArtistImportWorkbench
                isWinter={isWinter}
                rawArtists={rawArtists}
                onUpdateSummary={handleUpdateArtistSummary}
                onAddArtists={handleAddArtists}
                onDeleteArtist={handleDeleteArtist}
                onChangeArtistPlatform={handleChangeSingleArtistPlatform}
                onUpdateArtist={handleUpdateArtist}
                onReassignScreenshotPlatform={handleReassignArtistScreenshotPlatform}
                onRemoveScreenshotData={handleRemoveArtistScreenshotData}
                onGeneratePoster={handleGeneratePoster}
              />
            )}

            {stage === "poster" && (
              <ArtistPosterStudio
                isWinter={isWinter}
                report={artistReport}
                userName={userName}
                customization={artistCustomization}
                onChangeCustomization={setArtistCustomization}
                onEditUserName={handleOpenEditUserName}
                onGoToImport={() => setStage("import")}
              />
            )}

            {stage === "report" && (
              <ArtistReportDashboard
                isWinter={isWinter}
                report={artistReport}
                mergeOptions={artistMergeOptions}
                onUpdateMergeOptions={handleUpdateArtistMergeOptions}
                onManualMergeKeys={handleManualMergeArtistKeys}
                onGoToImport={() => setStage("import")}
                onGoToPoster={() => setStage("poster")}
              />
            )}
          </>
        ) : (
          <>
            {stage === "import" && (
              <ImportWorkbench
                isWinter={isWinter}
                rawTracks={rawTracks}
                onUpdateSummary={handleUpdateSummary}
                onAddTracks={handleAddTracks}
                onDeleteTrack={handleDeleteTrack}
                onChangeTrackPlatform={handleChangeSingleTrackPlatform}
                onUpdateTrack={handleUpdateTrack}
                onReassignScreenshotPlatform={handleReassignScreenshotPlatform}
                onRemoveScreenshotData={handleRemoveScreenshotData}
                onGeneratePoster={handleGeneratePoster}
              />
            )}

            {stage === "poster" && (
              <PosterStudio
                isWinter={isWinter}
                report={trackReport}
                userName={userName}
                customization={trackCustomization}
                onChangeCustomization={setTrackCustomization}
                onEditUserName={handleOpenEditUserName}
                onGoToImport={() => setStage("import")}
              />
            )}

            {stage === "report" && (
              <ReportDashboard
                isWinter={isWinter}
                report={trackReport}
                mergeOptions={mergeOptions}
                onUpdateMergeOptions={handleUpdateMergeOptions}
                onManualMergeKeys={handleManualMergeKeys}
                onGoToImport={() => setStage("import")}
                onGoToPoster={() => setStage("poster")}
              />
            )}
          </>
        )}
      </main>

      {/* MOBILE BOTTOM BAR */}
      <div
        className={`md:hidden fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-colors ${
          isWinter
            ? "border-slate-200/85 bg-white/94"
            : "border-white/12 bg-[#121314]/94"
        }`}
      >
        {stage === "import" ? (
          <button
            type="button"
            onClick={handleGeneratePoster}
            className={`w-full max-w-md mx-auto py-3 rounded-full text-sm font-extrabold flex items-center justify-center gap-2 transition ${
              hasUserData
                ? isWinter
                  ? "bg-slate-900 text-white active:bg-slate-800 shadow-[0_12px_26px_-8px_rgba(15,23,42,0.45)]"
                  : isArtistsMode
                  ? "bg-[#A9ABFF] text-[#111214] active:bg-[#bec0ff]"
                  : "bg-[#D4F06A] text-[#111214] active:bg-[#e1f887]"
                : isWinter
                ? "bg-slate-200/90 text-slate-500"
                : "bg-white/[0.08] text-zinc-400"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{generateCtaText}</span>
          </button>
        ) : (
          <div className="grid grid-cols-3 gap-2 max-w-md mx-auto">
            <button
              type="button"
              onClick={() => setStage("import")}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-semibold transition ${
                isWinter
                  ? "text-slate-600 active:text-slate-900"
                  : "text-zinc-400 active:text-white"
              }`}
            >
              <Plus className="w-5 h-5" />
              <span>继续传图</span>
            </button>
            <button
              type="button"
              onClick={() => setStage("poster")}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-semibold transition ${
                stage === "poster"
                  ? isWinter
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-[#D4F06A]/15 text-[#D4F06A]"
                  : isWinter
                  ? "text-slate-500 active:text-slate-900"
                  : "text-zinc-400 active:text-white"
              }`}
            >
              <Share2 className="w-5 h-5" />
              <span>总榜海报</span>
            </button>
            <button
              type="button"
              onClick={() => setStage("report")}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-semibold transition ${
                stage === "report"
                  ? isWinter
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-[#D4F06A]/15 text-[#D4F06A]"
                  : isWinter
                  ? "text-slate-500 active:text-slate-900"
                  : "text-zinc-400 active:text-white"
              }`}
            >
              <BarChart3 className="w-5 h-5" />
              <span>合并明细</span>
            </button>
          </div>
        )}
      </div>

      {/* OPTIONAL PRE-POSTER ID SIGNATURE MODAL */}
      {showIdModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          onClick={() => setShowIdModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="poster-id-modal-title"
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-3xl border p-5 sm:p-6 shadow-2xl transition-colors ${
              isWinter
                ? "bg-white/95 border-slate-200 text-slate-900"
                : "bg-[#16171A] border-white/14 text-[#F2F3EE]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    isWinter
                      ? "bg-slate-900 text-white"
                      : isArtistsMode
                      ? "bg-[#A9ABFF]/18 text-[#A9ABFF]"
                      : "bg-[#D4F06A]/18 text-[#D4F06A]"
                  }`}
                >
                  <User className="w-4 h-4" />
                </span>
                <div>
                  <h2
                    id="poster-id-modal-title"
                    className="text-sm sm:text-base font-extrabold tracking-tight"
                  >
                    海报署名（可选）
                  </h2>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      isWinter ? "text-slate-500" : "text-zinc-400"
                    }`}
                  >
                    填写你的 ID 或昵称，留空则显示默认标题
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIdModal(false)}
                aria-label="关闭"
                className={`p-1.5 rounded-full transition ${
                  isWinter
                    ? "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    : "text-zinc-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitUserIdAndProceed(draftUserId);
              }}
              className="mt-4 space-y-3.5"
            >
              <div className="relative">
                <input
                  type="text"
                  autoFocus
                  maxLength={20}
                  value={draftUserId}
                  onChange={(e) => setDraftUserId(e.target.value)}
                  placeholder="输入你的 ID（例如：莱卡）"
                  className={`w-full rounded-xl border px-3.5 py-2.5 pr-8 text-sm outline-none transition ${
                    isWinter
                      ? "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white"
                      : "bg-black/35 border-white/15 text-white placeholder:text-zinc-500 focus:border-[#D4F06A]/70"
                  }`}
                />
                {draftUserId && (
                  <button
                    type="button"
                    onClick={() => setDraftUserId("")}
                    aria-label="清空输入"
                    className={`absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full transition ${
                      isWinter
                        ? "text-slate-400 hover:text-slate-700"
                        : "text-zinc-500 hover:text-zinc-200"
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Live Poster Title Preview */}
              <div
                className={`rounded-xl px-3.5 py-2.5 border text-xs flex items-center justify-between gap-2 ${
                  isWinter
                    ? "bg-slate-50 border-slate-200/80 text-slate-600"
                    : "bg-white/[0.03] border-white/[0.08] text-zinc-400"
                }`}
              >
                <span className="shrink-0 text-[11px]">海报标题</span>
                <span
                  className={`font-bold truncate ${
                    isWinter ? "text-slate-900" : "text-white"
                  }`}
                >
                  {draftUserId.trim()
                    ? `${draftUserId.trim()}的 2026 年度报告`
                    : isArtistsMode
                    ? "2026 年度歌手总榜"
                    : "2026 年度歌曲总榜"}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                {idModalFromPoster ? (
                  <button
                    type="button"
                    onClick={() => commitUserIdAndProceed("")}
                    className={`px-4 py-2.5 rounded-full text-xs font-semibold border transition ${
                      isWinter
                        ? "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        : "bg-white/[0.05] border-white/12 text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    清除署名
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => commitUserIdAndProceed("")}
                    className={`px-4 py-2.5 rounded-full text-xs font-semibold border transition ${
                      isWinter
                        ? "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        : "bg-white/[0.05] border-white/12 text-zinc-300 hover:bg-white/10"
                    }`}
                  >
                    跳过，直接生成
                  </button>
                )}

                <button
                  type="submit"
                  className={`flex-1 py-2.5 rounded-full text-xs font-extrabold transition ${
                    isWinter
                      ? "bg-slate-900 text-white hover:bg-slate-800"
                      : isArtistsMode
                      ? "bg-[#A9ABFF] text-[#111214] hover:bg-[#bec0ff]"
                      : "bg-[#D4F06A] text-[#111214] hover:bg-[#e1f887]"
                  }`}
                >
                  {idModalFromPoster ? "保存署名" : "生成海报"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <StudioContent />
    </Suspense>
  );
}
