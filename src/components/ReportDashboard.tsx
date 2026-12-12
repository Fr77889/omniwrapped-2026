"use client";

import React, { useMemo, useState } from "react";
import { MergeOptions, PLATFORMS, PlatformId, RankWeightMode, UnifiedReport } from "@/types/music";
import { VinylDisc } from "@/components/VinylDisc";
import {
  ArrowDownWideNarrow,
  ChevronDown,
  ChevronUp,
  Disc3,
  GitMerge,
  Layers,
  Loader2,
  Search,
  Share2,
  Sparkles,
  UploadCloud,
} from "lucide-react";

interface ReportDashboardProps {
  isWinter?: boolean;
  report: UnifiedReport;
  mergeOptions: MergeOptions;
  onUpdateMergeOptions: (patch: Partial<MergeOptions>) => void;
  onManualMergeKeys: (keepKey: string, mergeKeys: string[]) => void;
  onGoToImport: () => void;
  onGoToPoster: () => void;
}

function platformPillClass(pid: PlatformId, isWinter: boolean): string {
  if (!isWinter) return PLATFORMS[pid].badgeClass;
  if (pid === "netease") return "bg-rose-50 text-rose-700 border-rose-300";
  if (pid === "qq") return "bg-teal-50 text-teal-700 border-teal-300";
  if (pid === "spotify") return "bg-green-50 text-green-700 border-green-300";
  return "bg-pink-50 text-pink-700 border-pink-300";
}

export function ReportDashboard({
  isWinter = false,
  report,
  mergeOptions,
  onUpdateMergeOptions,
  onManualMergeKeys,
  onGoToImport,
  onGoToPoster,
}: ReportDashboardProps) {
  const [sortBy, setSortBy] = useState<"minutes" | "plays">("minutes");
  const [onlyCrossPlatform, setOnlyCrossPlatform] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [aiDedupeLoading, setAiDedupeLoading] = useState(false);
  const [aiDedupeNotice, setAiDedupeNotice] = useState<string | null>(null);

  const displayedTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...report.mergedTracks]
      .filter((t) => {
        if (onlyCrossPlatform && t.crossPlatformCount < 2) return false;
        if (!q) return true;
        return (
          t.displayTitle.toLowerCase().includes(q) ||
          t.displayArtist.toLowerCase().includes(q) ||
          t.contributions.some(
            (c) =>
              c.rawTitle.toLowerCase().includes(q) ||
              c.rawArtist.toLowerCase().includes(q)
          )
        );
      })
      .sort((a, b) =>
        sortBy === "minutes"
          ? b.totalMinutes - a.totalMinutes || b.totalPlays - a.totalPlays
          : b.totalPlays - a.totalPlays || b.totalMinutes - a.totalMinutes
      );
  }, [report.mergedTracks, onlyCrossPlatform, searchQuery, sortBy]);

  const maxTrackMinutes = Math.max(...report.mergedTracks.map((t) => t.totalMinutes), 1);

  const toggleSelectKey = (groupKey: string) => {
    setSelectedKeys((prev) =>
      prev.includes(groupKey) ? prev.filter((k) => k !== groupKey) : [...prev, groupKey]
    );
  };

  const handleConfirmManualMerge = () => {
    if (selectedKeys.length < 2) return;
    const [keep, ...others] = selectedKeys;
    onManualMergeKeys(keep, others);
    setSelectedKeys([]);
    setAiDedupeNotice(`已手动合并 ${others.length + 1} 条曲目记录并重算全网总榜。`);
  };

  const handleRunSmartDedupe = async () => {
    setAiDedupeLoading(true);
    setAiDedupeNotice(null);
    try {
      const res = await fetch("/api/ai-dedupe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tracks: report.mergedTracks.map((t) => ({
            groupKey: t.groupKey,
            displayTitle: t.displayTitle,
            displayArtist: t.displayArtist,
            platforms: t.distinctPlatforms,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setAiDedupeNotice(data.error || "深度查重请求失败");
        return;
      }

      const suggestions: Array<{ keepKey: string; mergeKey: string; reason: string }> =
        data.suggestions || [];
      if (suggestions.length > 0) {
        const nextOverrides = { ...mergeOptions.manualGroupOverrides };
        for (const s of suggestions) {
          nextOverrides[s.mergeKey] = s.keepKey;
        }
        onUpdateMergeOptions({ manualGroupOverrides: nextOverrides });
        setAiDedupeNotice(
          `${data.note || "深度查重完成"}（合并示例：${suggestions[0].reason}）`
        );
      } else {
        setAiDedupeNotice(data.note || "当前列表已无更多可合并的跨语种重复项。");
      }
    } catch (e) {
      setAiDedupeNotice(e instanceof Error ? e.message : "网络错误");
    } finally {
      setAiDedupeLoading(false);
    }
  };

  const cardCls = isWinter
    ? "bg-white/82 backdrop-blur-xl border border-slate-200/80 shadow-[0_18px_46px_-22px_rgba(30,58,100,0.14)]"
    : "editorial-panel";
  const insetCls = isWinter
    ? "bg-slate-50/90 border border-slate-200/80"
    : "bg-[#121315]/70 border border-white/[0.1]";
  const primaryBtnCls = isWinter
    ? "bg-slate-900 text-white hover:bg-slate-800 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.35)]"
    : "bg-[#D4F06A] text-[#111214] hover:bg-[#e1f887]";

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
          曲目池目前是空的
        </h2>
        <p
          className={`text-xs sm:text-sm mt-2 max-w-md mx-auto ${
            isWinter ? "text-slate-500" : "text-zinc-400"
          }`}
        >
          前往「传图导入」上传各平台年度报告截图，或批量粘贴、手录歌曲，即可生成完整的年度听歌总榜。
        </p>
        <button
          type="button"
          onClick={onGoToImport}
          className={`mt-6 px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition ${primaryBtnCls}`}
        >
          <UploadCloud className="w-4 h-4" />
          前往导入我的 2026 听歌数据
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* HERO VINYL SUMMARY CARD */}
      <section className={`relative overflow-hidden rounded-3xl p-5 sm:p-8 ${cardCls}`}>
        <div
          className="absolute -right-24 -top-24 w-96 h-96 rounded-full opacity-25 blur-3xl pointer-events-none"
          style={{
            background: isWinter
              ? "radial-gradient(circle, rgba(125,211,252,0.65) 0%, rgba(196,181,253,0.3) 50%, transparent 75%)"
              : "radial-gradient(circle, rgba(245,197,99,0.5) 0%, rgba(230,0,38,0.2) 50%, transparent 75%)",
          }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row items-center gap-8">
          <VinylDisc
            size={208}
            spinning={true}
            centerTopText="OMNI 2026"
            centerMainText={`${report.totalHours}h`}
            centerSubText={`${report.activePlatformCount} APPS`}
            platformBreakdown={report.platformBreakdown}
            accentColor={isWinter ? "#E2E8F0" : "#D4F06A"}
          />

          <div className="flex-1 w-full text-center lg:text-left">
            <div className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-2 mb-3">
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide border ${
                  isWinter
                    ? "bg-sky-50 border-sky-200 text-sky-700"
                    : "bg-[#D4F06A]/15 border-[#D4F06A]/35 text-[#D4F06A]"
                }`}
              >
                2026 年度总榜
              </span>
              {report.activePlatformCount > 0 && (
                <span
                  className={`px-2.5 py-1 rounded-full border text-[11px] ${
                    isWinter
                      ? "bg-slate-100 border-slate-200 text-slate-700"
                      : "bg-white/[0.05] border-white/10 text-zinc-300"
                  }`}
                >
                  {report.activePlatformCount} 个平台
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-baseline justify-center lg:justify-start gap-2 sm:gap-4">
              <div
                className={`text-4xl sm:text-5xl font-black tracking-tight tabular-nums ${
                  isWinter ? "text-slate-900" : "text-[#D4F06A] text-glow-lime"
                }`}
              >
                {report.totalMinutes.toLocaleString()}
                <span
                  className={`text-lg sm:text-xl font-semibold ml-1.5 ${
                    isWinter ? "text-slate-500" : "text-zinc-400"
                  }`}
                >
                  分钟
                </span>
              </div>
              <div
                className={`text-xs sm:text-sm tabular-nums ${
                  isWinter ? "text-slate-500" : "text-zinc-400"
                }`}
              >
                约{" "}
                <span className={isWinter ? "text-slate-900 font-semibold" : "text-zinc-200 font-semibold"}>
                  {report.totalHours}
                </span>{" "}
                小时 · 不间断循环{" "}
                <span className={isWinter ? "text-sky-600 font-semibold" : "text-[#D4F06A] font-semibold"}>
                  {report.equivalentDays}
                </span>{" "}
                天
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center lg:justify-between gap-3">
              <div
                className={`flex flex-wrap items-center justify-center lg:justify-start gap-3 text-xs tabular-nums ${
                  isWinter ? "text-slate-500" : "text-zinc-400"
                }`}
              >
                <div>
                  共导入{" "}
                  <span className={isWinter ? "text-slate-900 font-bold" : "text-white font-bold"}>
                    {report.rawTrackCount}
                  </span>{" "}
                  条记录
                </div>
                <span>·</span>
                <div>
                  合并后{" "}
                  <span className={isWinter ? "text-slate-900 font-bold" : "text-white font-bold"}>
                    {report.uniqueTrackCount}
                  </span>{" "}
                  首
                </div>
                {report.crossPlatformTrackCount > 0 && (
                  <>
                    <span>·</span>
                    <div>
                      跨平台重复{" "}
                      <span
                        className={isWinter ? "text-sky-600 font-bold" : "text-[#D4F06A] font-bold"}
                      >
                        {report.crossPlatformTrackCount}
                      </span>{" "}
                      首
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onGoToPoster}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition ${primaryBtnCls}`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  生成黑胶晒图海报
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 4-PLATFORM PROPORTION BAR */}
        <div
          className={`relative z-10 mt-7 pt-6 border-t ${
            isWinter ? "border-slate-200/80" : "border-white/[0.07]"
          }`}
        >
          <div
            className={`flex items-center justify-between text-xs mb-2 ${
              isWinter ? "text-slate-500" : "text-zinc-400"
            }`}
          >
            <span className={isWinter ? "font-semibold text-slate-700" : "font-medium text-zinc-300"}>
              各平台收听时长占比
            </span>
          </div>

          <div
            className={`h-3 w-full rounded-full overflow-hidden flex p-[2px] border ${
              isWinter ? "bg-slate-100 border-slate-200" : "bg-black/60 border-white/[0.06]"
            }`}
          >
            {report.platformBreakdown.map((p) => {
              if (p.percentage <= 0) return null;
              return (
                <div
                  key={p.platform}
                  style={{
                    width: `${p.percentage}%`,
                    backgroundColor: PLATFORMS[p.platform].color,
                  }}
                  title={`${PLATFORMS[p.platform].name}: ${p.minutes}分钟 (${p.percentage.toFixed(1)}%)`}
                  className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-500 mx-[1px]"
                />
              );
            })}
          </div>

          <div className="mt-3.5 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {report.platformBreakdown.map((p) => {
              const meta = PLATFORMS[p.platform];
              return (
                <div key={p.platform} className={`rounded-xl px-3.5 py-2.5 ${insetCls}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span
                        className={`text-xs font-semibold ${
                          isWinter ? "text-slate-800" : "text-zinc-200"
                        }`}
                      >
                        {meta.name}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        isWinter ? "text-slate-900" : "text-white"
                      }`}
                    >
                      {p.percentage.toFixed(1)}%
                    </span>
                  </div>
                  <div
                    className={`mt-1.5 flex items-baseline justify-between text-[11px] tabular-nums ${
                      isWinter ? "text-slate-500" : "text-zinc-400"
                    }`}
                  >
                    <span>{p.minutes.toLocaleString()} 分钟</span>
                    <span className="truncate max-w-[100px]">
                      {p.trackCount > 0 ? `${p.trackCount} 首歌曲` : "暂无曲目"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* DEDUPLICATION ENGINE CONTROL BAR */}
      <section className={`rounded-2xl px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-4 ${cardCls}`}>
        <div className="flex flex-wrap items-center gap-3.5 text-xs">
          <div
            className={`flex items-center gap-1.5 font-semibold ${
              isWinter ? "text-sky-700" : "text-[#D4F06A]"
            }`}
          >
            <Layers className="w-4 h-4" />
            统计选项：
          </div>

          <label
            className={`inline-flex items-center gap-2 cursor-pointer select-none ${
              isWinter ? "text-slate-700" : "text-zinc-300"
            }`}
          >
            <input
              type="checkbox"
              checked={mergeOptions.mergeLiveVersions}
              onChange={(e) => onUpdateMergeOptions({ mergeLiveVersions: e.target.checked })}
              className="rounded accent-sky-600"
            />
            合并 Live 版
          </label>

          <label
            className={`inline-flex items-center gap-2 cursor-pointer select-none ${
              isWinter ? "text-slate-700" : "text-zinc-300"
            }`}
          >
            <input
              type="checkbox"
              checked={mergeOptions.mergeRemixes}
              onChange={(e) => onUpdateMergeOptions({ mergeRemixes: e.target.checked })}
              className="rounded accent-sky-600"
            />
            合并 Remix/翻唱
          </label>

          <div
            className={`inline-flex items-center gap-1.5 ${
              isWinter ? "text-slate-500" : "text-zinc-400"
            }`}
          >
            <span>完播率:</span>
            <select
              value={mergeOptions.completionRate}
              onChange={(e) => onUpdateMergeOptions({ completionRate: Number(e.target.value) })}
              className={`border rounded-lg px-2 py-1 text-xs focus:outline-none ${
                isWinter
                  ? "bg-white border-slate-200 text-slate-800"
                  : "bg-black/60 border-white/10 text-zinc-200"
              }`}
            >
              <option value={1}>100%</option>
              <option value={0.92}>92%</option>
              <option value={0.85}>85%</option>
            </select>
          </div>

          {report.rankOnlyEntryCount > 0 && (
            <div
              className={`inline-flex items-center gap-1.5 ${
                isWinter ? "text-slate-500" : "text-zinc-400"
              }`}
              title="调节无时长/无次数截图按原榜名次参与合成的权重"
            >
              <span>无时长顺位权重:</span>
              <div
                className={`inline-flex rounded-lg p-0.5 border ${
                  isWinter
                    ? "bg-slate-100 border-slate-200"
                    : "bg-black/50 border-white/10"
                }`}
              >
                {(
                  [
                    { key: "low", label: "偏低" },
                    { key: "balanced", label: "均衡" },
                    { key: "high", label: "偏高" },
                  ] as Array<{ key: RankWeightMode; label: string }>
                ).map((opt) => {
                  const active = (mergeOptions.rankWeightMode || "balanced") === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => onUpdateMergeOptions({ rankWeightMode: opt.key })}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition ${
                        active
                          ? isWinter
                            ? "bg-white text-slate-900 shadow-sm"
                            : "bg-[#D4F06A] text-[#111214]"
                          : isWinter
                          ? "text-slate-500 hover:text-slate-800"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedKeys.length >= 2 && (
            <button
              type="button"
              onClick={handleConfirmManualMerge}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition ${
                isWinter
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100"
                  : "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30"
              }`}
            >
              <GitMerge className="w-3.5 h-3.5" />
              合并已选的 {selectedKeys.length} 首
            </button>
          )}
          <button
            type="button"
            disabled={aiDedupeLoading}
            onClick={handleRunSmartDedupe}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition ${
              isWinter
                ? "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
                : "bg-[#D4F06A]/15 text-[#D4F06A] border-[#D4F06A]/35 hover:bg-[#D4F06A]/25"
            }`}
          >
            {aiDedupeLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            查找跨语种同名曲
          </button>
        </div>

        {aiDedupeNotice && (
          <div
            className={`w-full text-xs rounded-xl px-3.5 py-2 border ${
              isWinter
                ? "text-emerald-800 bg-emerald-50 border-emerald-200"
                : "text-emerald-300 bg-emerald-500/10 border-emerald-500/25"
            }`}
          >
            {aiDedupeNotice}
          </div>
        )}
      </section>

      {/* TOP MERGED TRACKS */}
      <section className={`rounded-2xl p-4 sm:p-5 ${cardCls}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3
                className={`text-base font-bold flex items-center gap-2 ${
                  isWinter ? "text-slate-900" : "text-white"
                }`}
              >
                <Disc3 className={`w-4 h-4 ${isWinter ? "text-sky-600" : "text-[#D4F06A]"}`} />
                年度单曲总榜（{displayedTracks.length} 首）
              </h3>
              <p className={`text-[11px] mt-0.5 ${isWinter ? "text-slate-500" : "text-zinc-400"}`}>
                点击曲目可展开各平台收听明细，勾选多首可手动合并。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜歌名/歌手..."
                  className={`pl-8 pr-3 py-1.5 w-36 sm:w-44 rounded-lg border text-xs focus:outline-none ${
                    isWinter
                      ? "bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-sky-500"
                      : "bg-black/50 border-white/10 text-white placeholder:text-zinc-500 focus:border-[#D4F06A]/60"
                  }`}
                />
              </div>

              <button
                type="button"
                onClick={() => setOnlyCrossPlatform((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg text-xs border transition ${
                  onlyCrossPlatform
                    ? isWinter
                      ? "bg-sky-50 border-sky-300 text-sky-700 font-medium"
                      : "bg-[#D4F06A]/15 border-[#D4F06A]/40 text-[#D4F06A]"
                    : isWinter
                    ? "bg-white border-slate-200 text-slate-600 hover:text-slate-900"
                    : "bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white"
                }`}
              >
                仅跨平台 ({report.crossPlatformTrackCount})
              </button>

              <button
                type="button"
                onClick={() => setSortBy((s) => (s === "minutes" ? "plays" : "minutes"))}
                className={`px-2.5 py-1.5 rounded-lg text-xs border inline-flex items-center gap-1 transition ${
                  isWinter
                    ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                    : "bg-white/[0.03] border-white/10 text-zinc-300 hover:text-white"
                }`}
              >
                <ArrowDownWideNarrow className="w-3.5 h-3.5" />
                按{sortBy === "minutes" ? "时长" : "次数"}
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {displayedTracks.map((track, idx) => {
              const isExpanded = expandedId === track.id;
              const isSelected = selectedKeys.includes(track.groupKey);
              const barPct = Math.max(8, (track.totalMinutes / maxTrackMinutes) * 100);

              return (
                <div
                  key={track.id}
                  className={`rounded-xl border transition ${
                    isSelected
                      ? isWinter
                        ? "bg-sky-50 border-sky-300"
                        : "bg-[#D4F06A]/10 border-[#D4F06A]/45"
                      : isWinter
                      ? "bg-slate-50/75 border-slate-200/80 hover:border-slate-300"
                      : "bg-black/35 border-white/[0.06] hover:border-white/15"
                  }`}
                >
                  <div className="p-3.5 flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelectKey(track.groupKey)}
                      className="rounded accent-sky-600 shrink-0"
                    />

                    <div
                      className={`w-7 text-center font-black tabular-nums shrink-0 ${
                        idx === 0
                          ? isWinter
                            ? "text-lg text-sky-600"
                            : "text-lg text-[#D4F06A]"
                          : idx === 1
                          ? isWinter
                            ? "text-base text-slate-700"
                            : "text-base text-zinc-200"
                          : idx === 2
                          ? "text-base text-amber-600"
                          : isWinter
                          ? "text-xs text-slate-400"
                          : "text-xs text-zinc-500"
                      }`}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </div>

                    <div
                      onClick={() => setExpandedId(isExpanded ? null : track.id)}
                      className="flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-bold truncate ${
                            isWinter ? "text-slate-900" : "text-white"
                          }`}
                        >
                          {track.displayTitle}
                        </span>
                        <span
                          className={`text-xs truncate ${
                            isWinter ? "text-slate-500" : "text-zinc-400"
                          }`}
                        >
                          {track.displayArtist}
                        </span>
                        {track.crossPlatformCount >= 2 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-md border text-[10px] font-semibold ${
                              isWinter
                                ? "bg-sky-50 border-sky-200 text-sky-700"
                                : "bg-[#D4F06A]/15 border-[#D4F06A]/35 text-[#D4F06A]"
                            }`}
                          >
                            {track.crossPlatformCount} 平台常听
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex items-center gap-2">
                        <div
                          className={`flex-1 h-1.5 rounded-full overflow-hidden max-w-md ${
                            isWinter ? "bg-slate-200/80" : "bg-white/[0.06]"
                          }`}
                        >
                          <div
                            className="h-full flex rounded-full overflow-hidden"
                            style={{ width: `${barPct}%` }}
                          >
                            {track.contributions.map((c) => {
                              const segPct = (c.minutes / Math.max(track.totalMinutes, 1)) * 100;
                              return (
                                <div
                                  key={c.rawId}
                                  style={{
                                    width: `${segPct}%`,
                                    backgroundColor: PLATFORMS[c.platform].color,
                                  }}
                                  className="h-full"
                                />
                              );
                            })}
                          </div>
                        </div>

                        <div className="hidden sm:flex items-center gap-1">
                          {track.distinctPlatforms.map((pid) => (
                            <span
                              key={pid}
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: PLATFORMS[pid].color }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : track.id)}
                      className="flex items-center gap-2.5 shrink-0 text-right"
                    >
                      <div className="tabular-nums">
                        <div
                          className={`text-sm font-bold ${
                            isWinter ? "text-slate-900" : "text-white"
                          }`}
                        >
                          {track.totalMinutes.toLocaleString()}
                          <span
                            className={`text-[11px] font-normal ml-0.5 ${
                              isWinter ? "text-slate-500" : "text-zinc-400"
                            }`}
                          >
                            分
                          </span>
                          {track.isEstimatedMinutes && (
                            <span className="text-[10px] text-slate-400 ml-0.5">*</span>
                          )}
                        </div>
                        <div
                          className={`text-[11px] ${
                            isWinter ? "text-slate-400" : "text-zinc-500"
                          }`}
                        >
                          {track.totalPlays} 次
                        </div>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 text-zinc-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-zinc-400" />
                      )}
                    </button>
                  </div>

                  {isExpanded && (
                    <div
                      className={`px-4 pb-3.5 pt-2 border-t rounded-b-xl space-y-2 ${
                        isWinter
                          ? "border-slate-200/80 bg-white/80"
                          : "border-white/[0.05] bg-black/30"
                      }`}
                    >
                      <div
                        className={`flex items-center justify-between text-[11px] ${
                          isWinter ? "text-slate-500" : "text-zinc-400"
                        }`}
                      >
                        <span>各平台明细</span>
                        <span>共 {track.contributions.length} 条记录</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {track.contributions.map((c) => {
                          const meta = PLATFORMS[c.platform];
                          return (
                            <div
                              key={c.rawId}
                              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                                isWinter
                                  ? "bg-slate-50 border-slate-200/80"
                                  : "bg-white/[0.03] border-white/[0.06]"
                              }`}
                            >
                              <div className="min-w-0">
                                <span
                                  className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium border mr-1.5 ${platformPillClass(
                                    c.platform,
                                    isWinter
                                  )}`}
                                >
                                  {meta.shortName}
                                </span>
                                <span
                                  className={`truncate ${
                                    isWinter ? "text-slate-800" : "text-zinc-200"
                                  }`}
                                >
                                  {c.rawTitle} — {c.rawArtist}
                                </span>
                              </div>
                              <div
                                className={`shrink-0 text-[11px] tabular-nums ${
                                  isWinter ? "text-slate-500" : "text-zinc-400"
                                }`}
                              >
                                {c.isRankEstimated ? (
                                  <>
                                    原榜第 {c.sourceRank || "?"} 名 · 约 {c.minutes.toLocaleString()}分
                                  </>
                                ) : (
                                  <>
                                    {c.playCount}次 / {c.minutes.toLocaleString()}分
                                    {c.isEstimatedMinutes ? " (估)" : ""}
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className={`mt-3 text-[11px] ${isWinter ? "text-slate-400" : "text-zinc-500"}`}>
            {report.rankOnlyEntryCount > 0
              ? "* 带星号项含由播放次数或无时长榜单按原顺位推算的数据，可调节上方「无时长顺位权重」，或在导入列表补充精确时长。"
              : "* 带星号项由播放次数与曲目时长估算。"}
          </div>
        </section>
    </div>
  );
}
