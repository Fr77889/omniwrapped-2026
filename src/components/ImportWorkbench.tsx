"use client";

import React, { useRef, useState } from "react";
import {
  PLATFORM_ORDER,
  PLATFORMS,
  PlatformId,
  PlatformSummary,
  RawTrackEntry,
} from "@/types/music";
import { parseBulkTextToTracks } from "@/lib/export-utils";
import { compressImageForMobile } from "@/lib/image-utils";
import {
  Camera,
  Check,
  ClipboardList,
  ImagePlus,
  Info,
  Loader2,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

interface ImportWorkbenchProps {
  isWinter?: boolean;
  rawTracks: RawTrackEntry[];
  onUpdateSummary: (platform: PlatformId, patch: Partial<PlatformSummary>) => void;
  onAddTracks: (tracks: RawTrackEntry[]) => void;
  onDeleteTrack: (id: string) => void;
  onChangeTrackPlatform: (id: string, newPlatform: PlatformId) => void;
  onUpdateTrack: (id: string, patch: Partial<RawTrackEntry>) => void;
  onReassignScreenshotPlatform: (
    trackIds: string[],
    oldPlatform: PlatformId,
    newPlatform: PlatformId,
    migratedMinutes?: number | null
  ) => void;
  onRemoveScreenshotData: (
    trackIds: string[],
    platform: PlatformId,
    removedMinutes?: number | null
  ) => void;
  onGeneratePoster: () => void;
}

type ImportMode = "screenshot" | "manual";

interface QueuedScreenshot {
  id: string;
  fileName: string;
  platform: PlatformId;
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  status: "ready" | "processing" | "done" | "error";
  statusText?: string;
  importedTrackIds?: string[];
  importedMinutes?: number | null;
}

function guessPlatformFromFileName(name: string): PlatformId {
  const lower = name.toLowerCase();
  if (lower.includes("qq")) return "qq";
  if (lower.includes("spotify")) return "spotify";
  if (lower.includes("apple") || lower.includes("replay")) return "apple";
  return "netease";
}

function platformPillClass(pid: PlatformId, isWinter: boolean): string {
  if (!isWinter) return PLATFORMS[pid].badgeClass;
  if (pid === "netease") return "bg-rose-50 text-rose-700 border-rose-300";
  if (pid === "qq") return "bg-teal-50 text-teal-700 border-teal-300";
  if (pid === "spotify") return "bg-green-50 text-green-700 border-green-300";
  return "bg-pink-50 text-pink-700 border-pink-300";
}

export function ImportWorkbench({
  isWinter = false,
  rawTracks,
  onUpdateSummary,
  onAddTracks,
  onDeleteTrack,
  onChangeTrackPlatform,
  onUpdateTrack,
  onReassignScreenshotPlatform,
  onRemoveScreenshotData,
  onGeneratePoster,
}: ImportWorkbenchProps) {
  const [mode, setMode] = useState<ImportMode>("screenshot");

  const [queue, setQueue] = useState<QueuedScreenshot[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrMessage, setOcrMessage] = useState<{
    type: "success" | "warn" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [manualPlatform, setManualPlatform] = useState<PlatformId>("netease");
  const [bulkText, setBulkText] = useState("");
  const [singleTitle, setSingleTitle] = useState("");
  const [singleArtist, setSingleArtist] = useState("");
  const [singlePlays, setSinglePlays] = useState("");
  const [singleMinutes, setSingleMinutes] = useState("");
  const [filterPlatform, setFilterPlatform] = useState<PlatformId | "all">("all");

  // Inline track correction editor state
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editArtist, setEditArtist] = useState("");
  const [editPlays, setEditPlays] = useState("");
  const [editMinutes, setEditMinutes] = useState("");
  const [editRank, setEditRank] = useState("");

  const startEditingTrack = (t: RawTrackEntry) => {
    setEditingTrackId(t.id);
    setEditTitle(t.title);
    setEditArtist(t.artist);
    setEditPlays(t.playCount ? String(t.playCount) : "");
    setEditMinutes(t.totalMinutes ? String(t.totalMinutes) : "");
    setEditRank(t.rank ? String(t.rank) : "");
  };

  const saveEditedTrack = (id: string) => {
    if (!editTitle.trim()) return;
    onUpdateTrack(id, {
      title: editTitle.trim(),
      artist: editArtist.trim() || "未知歌手",
      playCount: editPlays ? Math.max(1, Number(editPlays)) : undefined,
      totalMinutes: editMinutes ? Math.max(1, Number(editMinutes)) : undefined,
      rank: editRank ? Math.max(1, Math.min(200, Math.round(Number(editRank)))) : undefined,
      autoCorrected: false,
      proofreadNote: "已手动核对修正",
    });
    setEditingTrackId(null);
  };

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) {
      setOcrMessage({ type: "error", text: "请选择 PNG、JPG 或 WebP 格式的年度报告截图。" });
      return;
    }

    setCompressing(true);
    setOcrMessage(null);
    try {
      const limited = files.slice(0, 8);
      const compressedItems: QueuedScreenshot[] = [];

      for (const file of limited) {
        const res = await compressImageForMobile(file, 800, 0.72);
        compressedItems.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          fileName: file.name,
          platform: guessPlatformFromFileName(file.name),
          dataUrl: res.dataUrl,
          originalBytes: res.originalBytes,
          compressedBytes: res.compressedBytes,
          status: "ready",
          statusText: "待识别",
        });
      }

      setQueue((prev) => [...prev, ...compressedItems].slice(0, 10));
    } catch (err) {
      setOcrMessage({
        type: "error",
        text: err instanceof Error ? err.message : "图片压缩失败，请重试",
      });
    } finally {
      setCompressing(false);
    }
  };

  const updateQueueItemPlatform = (id: string, newPlatform: PlatformId) => {
    const targetItem = queue.find((item) => item.id === id);
    if (!targetItem || targetItem.platform === newPlatform || targetItem.status === "processing") {
      return;
    }

    const oldPlatform = targetItem.platform;

    if (targetItem.status === "done") {
      onReassignScreenshotPlatform(
        targetItem.importedTrackIds || [],
        oldPlatform,
        newPlatform,
        targetItem.importedMinutes
      );
      const trackCount = targetItem.importedTrackIds?.length || 0;
      const minsPart = targetItem.importedMinutes ? ` · ${targetItem.importedMinutes}分` : "";

      setQueue((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                platform: newPlatform,
                statusText: `${PLATFORMS[newPlatform].shortName}${minsPart} · ${trackCount}首`,
              }
            : item
        )
      );
      setOcrMessage({
        type: "success",
        text: `已将「${targetItem.fileName}」切换为 ${PLATFORMS[newPlatform].name}。`,
      });
      return;
    }

    setQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, platform: newPlatform } : item))
    );
  };

  const removeQueueItem = (id: string) => {
    const targetItem = queue.find((item) => item.id === id);
    if (targetItem && targetItem.status === "done") {
      onRemoveScreenshotData(
        targetItem.importedTrackIds || [],
        targetItem.platform,
        targetItem.importedMinutes
      );
    }
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const runBatchScreenshotOCR = async () => {
    const pending = queue.filter((q) => q.status === "ready" || q.status === "error");
    if (pending.length === 0) return;

    setOcrLoading(true);
    setOcrMessage(null);

    let successCount = 0;
    let totalImportedTracks = 0;
    let fatalWarning: string | null = null;

    // Concurrent worker pool (up to 4 images simultaneously for ~4x batch speedup)
    const CONCURRENCY = Math.min(4, pending.length);
    let cursor = 0;

    const processSingleItem = async (item: QueuedScreenshot) => {
      setQueue((prev) =>
        prev.map((q) =>
          q.id === item.id ? { ...q, status: "processing", statusText: "识别中..." } : q
        )
      );

      try {
        const res = await fetch("/api/parse-screenshot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: item.dataUrl,
            platformHint: item.platform,
          }),
        });
        const data = await res.json();

        if (!res.ok || data.error) {
          setQueue((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? { ...q, status: "error", statusText: data.error || "识别失败" }
                : q
            )
          );
          if (data.serviceNotConfigured || res.status === 429) {
            fatalWarning = data.error;
          }
          return;
        }

        const targetPlatform: PlatformId = data.platform;
        if (data.totalMinutes) {
          onUpdateSummary(targetPlatform, {
            enabled: true,
            totalMinutes: data.totalMinutes,
            listeningDays: data.listeningDays || undefined,
            topGenre: data.topGenre || undefined,
            sourceNote: "来自 AI 截图识别",
          });
        }
        const tracks: RawTrackEntry[] = Array.isArray(data.tracks) ? data.tracks : [];
        if (tracks.length > 0) {
          onAddTracks(tracks);
          totalImportedTracks += tracks.length;
        }

        successCount += 1;
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? {
                  ...q,
                  status: "done",
                  importedTrackIds: tracks.map((t) => t.id),
                  importedMinutes: data.totalMinutes || null,
                  statusText: `${PLATFORMS[targetPlatform].shortName}${
                    data.totalMinutes ? ` · ${data.totalMinutes}分` : ""
                  } · ${tracks.length}首`,
                }
              : q
          )
        );
      } catch (e) {
        setQueue((prev) =>
          prev.map((q) =>
            q.id === item.id
              ? {
                  ...q,
                  status: "error",
                  statusText: e instanceof Error ? e.message : "网络错误",
                }
              : q
          )
        );
      }
    };

    const workers = Array.from({ length: CONCURRENCY }, async () => {
      while (cursor < pending.length && !fatalWarning) {
        const nextItem = pending[cursor++];
        if (nextItem) await processSingleItem(nextItem);
      }
    });

    await Promise.all(workers);

    setOcrLoading(false);

    if (fatalWarning && successCount === 0) {
      setOcrMessage({ type: "warn", text: fatalWarning });
    } else if (successCount > 0) {
      setOcrMessage({
        type: "success",
        text: `已识别 ${successCount} 张截图，共添加 ${totalImportedTracks} 首歌曲。如有个别文字误差，可在下方列表中点击「修改」微调。`,
      });
    } else {
      setOcrMessage({
        type: "error",
        text: "未能识别截图内容，请确认图片文字清晰后重试。",
      });
    }
  };

  const handleBulkImport = () => {
    const parsed = parseBulkTextToTracks(bulkText, manualPlatform);
    if (parsed.length === 0) return;
    onAddTracks(parsed);
    setBulkText("");
  };

  const handleAddSingleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleTitle.trim() || !singleArtist.trim()) return;
    const entry: RawTrackEntry = {
      id: `single-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      platform: manualPlatform,
      title: singleTitle.trim(),
      artist: singleArtist.trim(),
      playCount: singlePlays ? Number(singlePlays) : undefined,
      totalMinutes: singleMinutes ? Number(singleMinutes) : undefined,
      source: "manual",
    };
    onAddTracks([entry]);
    setSingleTitle("");
    setSingleArtist("");
    setSinglePlays("");
    setSingleMinutes("");
  };

  const filteredRawTracks =
    filterPlatform === "all"
      ? rawTracks
      : rawTracks.filter((t) => t.platform === filterPlatform);

  const rankOnlyCount = rawTracks.filter((t) => !t.playCount && !t.totalMinutes).length;

  const pendingQueueCount = queue.filter((q) => q.status === "ready" || q.status === "error").length;

  // Shared surface tokens
  const cardCls = isWinter
    ? "bg-white/82 backdrop-blur-xl border border-slate-200/80 shadow-[0_18px_46px_-22px_rgba(30,58,100,0.14)]"
    : "editorial-panel";
  const insetCls = isWinter
    ? "bg-slate-50/90 border border-slate-200/80"
    : "bg-[#121315]/75 border border-white/[0.12]";
  const inputCls = isWinter
    ? "bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
    : "bg-[#121315]/90 border border-white/15 text-[#F2F3EE] placeholder:text-zinc-600 focus:outline-none focus:border-[#D4F06A]/70";
  const primaryBtnCls = isWinter
    ? "bg-slate-900 text-white hover:bg-slate-800 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.35)]"
    : "bg-[#D4F06A] text-[#111214] hover:bg-[#e1f887]";

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Main 2-Mode Importer */}
      <section className={`rounded-2xl p-4 sm:p-5 transition-colors ${cardCls}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-5">
          <div>
            <h2
              className={`text-sm sm:text-base font-bold ${
                isWinter ? "text-slate-900" : "text-white"
              }`}
            >
              上传年度歌曲数据
            </h2>
            <p className={`text-xs mt-0.5 ${isWinter ? "text-slate-500" : "text-zinc-400"}`}>
              支持上传各平台年度报告截图，或直接粘贴、手录曲目。
            </p>
          </div>

          <div
            className={`grid grid-cols-2 sm:inline-flex rounded-xl p-1 border w-full sm:w-auto ${
              isWinter
                ? "bg-slate-100/90 border-slate-200/90"
                : "bg-black/50 border-white/10"
            }`}
          >
            <button
              type="button"
              onClick={() => setMode("screenshot")}
              className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                mode === "screenshot"
                  ? isWinter
                    ? "bg-white text-slate-900 shadow-sm font-semibold"
                    : "bg-white/10 text-[#D4F06A]"
                  : isWinter
                  ? "text-slate-500 hover:text-slate-900"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>截图导入</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("manual")}
              className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                mode === "manual"
                  ? isWinter
                    ? "bg-white text-slate-900 shadow-sm font-semibold"
                    : "bg-white/10 text-[#D4F06A]"
                  : isWinter
                  ? "text-slate-500 hover:text-slate-900"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>粘贴/手录</span>
            </button>
          </div>
        </div>

        {/* MODE A: MOBILE-OPTIMIZED MULTI-IMAGE SCREENSHOT OCR */}
        {mode === "screenshot" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
            <div className="lg:col-span-7 space-y-3">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files?.length) handleFilesSelected(e.dataTransfer.files);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`group relative flex flex-col items-center justify-center min-h-[176px] sm:min-h-[210px] rounded-2xl border-2 border-dashed p-5 cursor-pointer transition ${
                  isWinter
                    ? "border-sky-300/80 hover:border-sky-500 bg-sky-50/45"
                    : "border-white/15 hover:border-[#D4F06A]/60 active:border-[#D4F06A] bg-black/40"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      handleFilesSelected(e.target.files);
                      e.target.value = "";
                    }
                  }}
                />

                <div className="text-center">
                  <div
                    className={`w-12 h-12 mx-auto rounded-2xl border flex items-center justify-center mb-3 group-hover:scale-105 transition ${
                      isWinter
                        ? "bg-white border-sky-200 text-sky-600 shadow-sm"
                        : "bg-[#D4F06A]/10 border-[#D4F06A]/30 text-[#D4F06A]"
                    }`}
                  >
                    {compressing ? (
                      <Loader2 className="w-6 h-6 animate-spin" />
                    ) : (
                      <ImagePlus className="w-6 h-6" />
                    )}
                  </div>
                  <div
                    className={`text-sm font-semibold ${
                      isWinter ? "text-slate-900" : "text-white"
                    }`}
                  >
                    {compressing ? "正在读取图片..." : "点击选择年度报告截图（支持多选）"}
                  </div>
                  <p
                    className={`text-xs mt-1.5 max-w-md mx-auto leading-relaxed ${
                      isWinter ? "text-slate-500" : "text-zinc-400"
                    }`}
                  >
                    可上传网易云音乐、QQ音乐、Spotify、Apple Music 的总时长或年度歌单排行截图
                  </p>
                </div>
              </div>

              {/* Thumbnail Batch Queue with Per-Screenshot Platform Selector */}
              {queue.length > 0 && (
                <div className={`rounded-2xl p-3 space-y-2.5 ${insetCls}`}>
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-medium ${isWinter ? "text-slate-700" : "text-zinc-300"}`}
                    >
                      已选截图（{queue.length} 张 · 请选择对应平台）
                    </span>
                    <button
                      type="button"
                      onClick={() => setQueue([])}
                      className={
                        isWinter
                          ? "text-slate-400 hover:text-slate-700 shrink-0"
                          : "text-zinc-500 hover:text-zinc-300 shrink-0"
                      }
                    >
                      清空
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {queue.map((item) => (
                      <div
                        key={item.id}
                        className={`flex items-start gap-3 rounded-xl border p-2.5 ${
                          isWinter
                            ? "bg-white border-slate-200/80 shadow-sm"
                            : "bg-white/[0.03] border-white/[0.08]"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.dataUrl}
                          alt={item.fileName}
                          className={`w-12 h-16 rounded-lg object-cover border shrink-0 ${
                            isWinter ? "border-slate-200" : "border-white/10"
                          }`}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-medium truncate ${
                                isWinter ? "text-slate-800" : "text-zinc-200"
                              }`}
                            >
                              {item.fileName}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeQueueItem(item.id)}
                              className={
                                isWinter
                                  ? "p-0.5 text-slate-400 hover:text-slate-900 shrink-0"
                                  : "p-0.5 text-zinc-500 hover:text-white shrink-0"
                              }
                              title="移除截图"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div
                            className={`text-[11px] mt-0.5 truncate ${
                              item.status === "done"
                                ? isWinter
                                  ? "text-emerald-600"
                                  : "text-emerald-400"
                                : item.status === "error"
                                ? isWinter
                                  ? "text-rose-600"
                                  : "text-rose-400"
                                : item.status === "processing"
                                ? isWinter
                                  ? "text-sky-600"
                                  : "text-[#D4F06A]"
                                : isWinter
                                ? "text-slate-400"
                                : "text-zinc-500"
                            }`}
                          >
                            {item.statusText}
                          </div>

                          <div className="mt-2 grid grid-cols-4 gap-1.5">
                            {PLATFORM_ORDER.map((pid) => {
                              const active = item.platform === pid;
                              return (
                                <button
                                  key={pid}
                                  type="button"
                                  disabled={item.status === "processing"}
                                  onClick={() => updateQueueItemPlatform(item.id, pid)}
                                  className={`py-1 px-1.5 rounded-lg text-[11px] font-medium border transition truncate disabled:opacity-50 ${
                                    active
                                      ? platformPillClass(pid, isWinter)
                                      : isWinter
                                      ? "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900"
                                      : "bg-black/40 border-white/10 text-zinc-400 hover:text-white"
                                  }`}
                                >
                                  {PLATFORMS[pid].shortName}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className={`lg:col-span-5 flex flex-col justify-between rounded-2xl p-4 ${insetCls}`}>
              <div className="space-y-3.5">
                <div
                  className={`rounded-xl border p-3.5 text-xs leading-relaxed space-y-2 ${
                    isWinter
                      ? "bg-white border-slate-200/80 text-slate-600"
                      : "bg-white/[0.03] border-white/[0.06] text-zinc-400"
                  }`}
                >
                  <div
                    className={`font-semibold ${
                      isWinter ? "text-slate-900" : "text-zinc-100"
                    }`}
                  >
                    导入步骤
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-[11px]">
                    <li>选择各平台年度报告中的时长或歌单截图</li>
                    <li>在缩略图下方点选该图对应的音乐软件</li>
                    <li>识别后点击上方「立即生成歌曲总榜」</li>
                  </ol>
                </div>

                <div
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] ${
                    isWinter
                      ? "bg-slate-100/80 border-slate-200 text-slate-600"
                      : "bg-white/[0.03] border-white/10 text-zinc-400"
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>截图仅用于当次提取，不会在服务器留存。</span>
                </div>

                {ocrMessage && (
                  <div
                    className={`rounded-xl p-3 text-xs leading-relaxed border space-y-2.5 ${
                      ocrMessage.type === "success"
                        ? isWinter
                          ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                          : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : ocrMessage.type === "warn"
                        ? isWinter
                          ? "bg-amber-50 border-amber-200 text-amber-800"
                          : "bg-amber-500/10 border-amber-500/30 text-amber-200"
                        : isWinter
                        ? "bg-rose-50 border-rose-200 text-rose-700"
                        : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                    }`}
                  >
                    <p>{ocrMessage.text}</p>
                    {ocrMessage.type === "success" && (
                      <button
                        type="button"
                        onClick={onGeneratePoster}
                        className={`w-full py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${primaryBtnCls}`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        立即生成歌曲总榜海报 →
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4">
                <button
                  type="button"
                  disabled={pendingQueueCount === 0 || ocrLoading}
                  onClick={runBatchScreenshotOCR}
                  className={`w-full py-3 rounded-xl text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition ${primaryBtnCls}`}
                >
                  {ocrLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      正在识别...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      {pendingQueueCount > 0
                        ? `开始识别 (${pendingQueueCount} 张)`
                        : "请先选择截图"}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODE B: BULK PASTE OR MANUAL ENTRY */}
        {mode === "manual" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  className={`text-xs font-medium ${
                    isWinter ? "text-slate-700" : "text-zinc-300"
                  }`}
                >
                  批量粘贴（格式：
                  <code className={isWinter ? "text-sky-700 font-semibold" : "text-[#D4F06A]"}>
                    歌手 - 歌名 次数/分钟
                  </code>
                  ）
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PLATFORM_ORDER.map((pid) => (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => setManualPlatform(pid)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                        manualPlatform === pid
                          ? platformPillClass(pid, isWinter)
                          : isWinter
                          ? "bg-slate-50 border-slate-200 text-slate-500"
                          : "bg-white/[0.03] border-white/10 text-zinc-400"
                      }`}
                    >
                      {PLATFORMS[pid].shortName}
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={5}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={`示例：\n周杰伦 - 晴天 86次\n陈奕迅 - 富士山下 210分钟\nBillie Eilish - BIRDS OF A FEATHER 95次`}
                className={`w-full p-3.5 rounded-xl text-sm font-mono ${inputCls}`}
              />
              <button
                type="button"
                disabled={!bulkText.trim()}
                onClick={handleBulkImport}
                className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-40 transition ${primaryBtnCls}`}
              >
                批量导入到【{PLATFORMS[manualPlatform].name}】
              </button>
            </div>

            <form
              onSubmit={handleAddSingleTrack}
              className={`lg:col-span-5 rounded-xl p-4 space-y-3 ${insetCls}`}
            >
              <div
                className={`text-xs font-semibold ${
                  isWinter ? "text-slate-800" : "text-zinc-200"
                }`}
              >
                单条精准录入（{PLATFORMS[manualPlatform].name}）
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={singleArtist}
                  onChange={(e) => setSingleArtist(e.target.value)}
                  placeholder="歌手名"
                  className={`px-3 py-2 rounded-lg text-xs ${inputCls}`}
                />
                <input
                  type="text"
                  required
                  value={singleTitle}
                  onChange={(e) => setSingleTitle(e.target.value)}
                  placeholder="歌曲名"
                  className={`px-3 py-2 rounded-lg text-xs ${inputCls}`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={singlePlays}
                  onChange={(e) => setSinglePlays(e.target.value)}
                  placeholder="次数 (可选)"
                  className={`px-3 py-2 rounded-lg text-xs tabular-nums ${inputCls}`}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={singleMinutes}
                  onChange={(e) => setSingleMinutes(e.target.value)}
                  placeholder="分钟 (可选)"
                  className={`px-3 py-2 rounded-lg text-xs tabular-nums ${inputCls}`}
                />
              </div>
              <button
                type="submit"
                className={`w-full py-2.5 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition ${
                  isWinter
                    ? "bg-white hover:bg-slate-100 text-slate-800 border-slate-200"
                    : "bg-white/10 hover:bg-white/15 text-white border-white/15"
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                添加到曲目池
              </button>
            </form>
          </div>
        )}
      </section>

      {/* Imported Raw Entries Pool */}
      <section className={`rounded-2xl p-4 sm:p-5 transition-colors ${cardCls}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className={`text-sm font-bold ${isWinter ? "text-slate-900" : "text-white"}`}>
              已导入曲目（{rawTracks.length} 首）
            </h3>
            <p className={`text-[11px] mt-0.5 ${isWinter ? "text-slate-500" : "text-zinc-400"}`}>
              可在此核对歌名、歌手与所属平台，点击「修改」可随时调整。
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFilterPlatform("all")}
              className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                filterPlatform === "all"
                  ? isWinter
                    ? "bg-slate-900 border-slate-900 text-white"
                    : "bg-white/15 border-white/30 text-white"
                  : isWinter
                  ? "bg-slate-50 border-slate-200 text-slate-600"
                  : "bg-white/[0.03] border-white/10 text-zinc-400"
              }`}
            >
              全部 ({rawTracks.length})
            </button>
            {PLATFORM_ORDER.map((pid) => {
              const cnt = rawTracks.filter((t) => t.platform === pid).length;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => setFilterPlatform(pid)}
                  className={`px-2.5 py-1 rounded-lg text-xs border transition ${
                    filterPlatform === pid
                      ? platformPillClass(pid, isWinter)
                      : isWinter
                      ? "bg-slate-50 border-slate-200 text-slate-600"
                      : "bg-white/[0.03] border-white/10 text-zinc-400"
                  }`}
                >
                  {PLATFORMS[pid].shortName} ({cnt})
                </button>
              );
            })}
          </div>
        </div>

        {rankOnlyCount > 0 && (
          <div
            className={`mb-3 rounded-xl border px-3 py-2 flex items-start gap-2 text-[11px] leading-relaxed ${
              isWinter
                ? "bg-amber-50/85 border-amber-200/90 text-amber-900"
                : "bg-amber-400/[0.08] border-amber-300/25 text-amber-100/90"
            }`}
          >
            <Info
              className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                isWinter ? "text-amber-600" : "text-amber-300"
              }`}
            />
            <span>
              有 {rankOnlyCount} 首曲目来自仅含名次的截图（如 Spotify），可能导致部分歌曲未能上榜或名次略有偏差。生成海报后可点
              <strong className="font-semibold">「编辑榜单」</strong>
              直接拖动微调排名。
            </span>
          </div>
        )}

        {filteredRawTracks.length === 0 ? (
          <div
            className={`text-center py-8 text-xs ${isWinter ? "text-slate-400" : "text-zinc-500"}`}
          >
            当前筛选条件下暂无曲目记录。
          </div>
        ) : (
          <div
            className={`max-h-80 overflow-y-auto divide-y pr-1 ${
              isWinter ? "divide-slate-100" : "divide-white/[0.05]"
            }`}
          >
            {filteredRawTracks.map((t) => {
              const isEditing = editingTrackId === t.id;

              if (isEditing) {
                return (
                  <div
                    key={t.id}
                    className={`py-3 px-2.5 my-1 rounded-xl border space-y-2.5 ${
                      isWinter
                        ? "bg-sky-50/70 border-sky-200"
                        : "bg-white/[0.05] border-[#D4F06A]/35"
                    }`}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label
                          className={`block text-[10px] mb-1 ${
                            isWinter ? "text-slate-500" : "text-zinc-400"
                          }`}
                        >
                          歌曲名
                        </label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          placeholder="输入正确歌名（如 囍帖街）"
                          className={`w-full px-2.5 py-1.5 rounded-lg text-xs ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label
                          className={`block text-[10px] mb-1 ${
                            isWinter ? "text-slate-500" : "text-zinc-400"
                          }`}
                        >
                          歌手名
                        </label>
                        <input
                          type="text"
                          value={editArtist}
                          onChange={(e) => setEditArtist(e.target.value)}
                          placeholder="输入正确歌手名"
                          className={`w-full px-2.5 py-1.5 rounded-lg text-xs ${inputCls}`}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div className="grid grid-cols-3 gap-2 flex-1 max-w-sm">
                        <div>
                          <label
                            className={`block text-[10px] mb-1 ${
                              isWinter ? "text-slate-500" : "text-zinc-400"
                            }`}
                          >
                            播放次数
                          </label>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={editPlays}
                            onChange={(e) => setEditPlays(e.target.value)}
                            placeholder="可选"
                            className={`w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums ${inputCls}`}
                          />
                        </div>
                        <div>
                          <label
                            className={`block text-[10px] mb-1 ${
                              isWinter ? "text-slate-500" : "text-zinc-400"
                            }`}
                          >
                            总时长(分)
                          </label>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={editMinutes}
                            onChange={(e) => setEditMinutes(e.target.value)}
                            placeholder="可选"
                            className={`w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums ${inputCls}`}
                          />
                        </div>
                        <div>
                          <label
                            className={`block text-[10px] mb-1 ${
                              isWinter ? "text-slate-500" : "text-zinc-400"
                            }`}
                          >
                            原榜名次
                          </label>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={200}
                            value={editRank}
                            onChange={(e) => setEditRank(e.target.value)}
                            placeholder="可选"
                            className={`w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums ${inputCls}`}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => saveEditedTrack(t.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition ${primaryBtnCls}`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          保存
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTrackId(null)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs border transition ${
                            isWinter
                              ? "bg-white border-slate-200 text-slate-600 hover:text-slate-900"
                              : "bg-white/5 border-white/10 text-zinc-400 hover:text-white"
                          }`}
                        >
                          取消
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={t.id}
                  className={`py-2.5 flex items-center justify-between gap-2 text-xs px-1.5 rounded-lg ${
                    isWinter ? "hover:bg-slate-50" : "hover:bg-white/[0.02]"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <select
                      aria-label={`修改 ${t.title} 的所属平台`}
                      value={t.platform}
                      onChange={(e) => onChangeTrackPlatform(t.id, e.target.value as PlatformId)}
                      className={`px-1.5 py-0.5 rounded-md border text-[10px] font-medium shrink-0 cursor-pointer focus:outline-none ${platformPillClass(
                        t.platform,
                        isWinter
                      )}`}
                    >
                      {PLATFORM_ORDER.map((pid) => (
                        <option key={pid} value={pid} className="bg-white text-slate-900">
                          {PLATFORMS[pid].shortName}
                        </option>
                      ))}
                    </select>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`font-medium truncate ${
                            isWinter ? "text-slate-900" : "text-zinc-100"
                          }`}
                        >
                          {t.title}
                        </span>
                        <span
                          className={`truncate ${
                            isWinter ? "text-slate-500" : "text-zinc-500"
                          }`}
                        >
                          — {t.artist}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    {t.playCount ? (
                      <span className={isWinter ? "text-slate-600" : "text-zinc-300"}>
                        {t.playCount}次
                      </span>
                    ) : null}
                    {t.totalMinutes ? (
                      <span className={isWinter ? "text-sky-700 font-semibold" : "text-[#D4F06A]"}>
                        {t.totalMinutes}分
                      </span>
                    ) : null}
                    {!t.playCount && !t.totalMinutes && t.rank ? (
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] border ${
                          isWinter
                            ? "bg-slate-100 border-slate-200 text-slate-600"
                            : "bg-white/[0.05] border-white/10 text-zinc-400"
                        }`}
                      >
                        原榜第 {t.rank} 名
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => startEditingTrack(t)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-medium transition ${
                        isWinter
                          ? "bg-white border-slate-200 text-slate-600 hover:border-sky-400 hover:text-sky-700"
                          : "bg-white/[0.04] border-white/10 text-zinc-300 hover:border-[#D4F06A]/50 hover:text-[#D4F06A]"
                      }`}
                      title="手动修改歌名/歌手/次数"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>修改</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTrack(t.id)}
                      className="p-1 text-zinc-500 hover:text-rose-500 transition"
                      title="删除此条记录"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
