"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArtBackdrop } from "@/components/ArtBackdrop";
import { InteractivePlatformOrbit } from "@/components/InteractivePlatformOrbit";
import { LandingPosterShowcase } from "@/components/LandingPosterShowcase";
import { SnowfallEffect } from "@/components/SnowfallEffect";
import { useAppTheme } from "@/lib/use-app-theme";
import {
  ArrowRight,
  AudioWaveform,
  Camera,
  ClipboardList,
  Disc3,
  GitMerge,
  Mic2,
  Music2,
  Share2,
  ShieldCheck,
  Snowflake,
  X,
} from "lucide-react";

const FEATURES = [
  {
    icon: Camera,
    title: "截图直接导入",
    desc: "上传各平台的年度听歌报告截图，直接读取收听时长、热门单曲或年度歌手。",
    accentDark: "#D4F06A",
    accentWinter: "#0284C7",
  },
  {
    icon: GitMerge,
    title: "跨平台自动合并",
    desc: "跨软件重复听过的同一首歌、中英文译名不同的同一位歌手，自动归并累计时长与次数。",
    accentDark: "#A9ABFF",
    accentWinter: "#059669",
  },
  {
    icon: ClipboardList,
    title: "多种导入方式",
    desc: "支持上传年度报告截图与批量文本录入，并可随时核对修改曲目及所属平台。",
    accentDark: "#7BE4F8",
    accentWinter: "#4F46E5",
  },
  {
    icon: Share2,
    title: "五款实体风海报",
    desc: "提供声波、合账小票、黑胶封底、复古磁带与登机牌 5 种风格，支持 3:4 与 9:16 比例及自定义署名。",
    accentDark: "#FF8368",
    accentWinter: "#E11D48",
  },
];

const STEPS = [
  {
    num: "01",
    title: "上传年度报告截图",
    desc: "选择网易云音乐、QQ音乐、Spotify、Apple Music 的年度总结截图并选定对应平台。",
  },
  {
    num: "02",
    title: "合并重复记录",
    desc: "分散在各软件里的同名歌曲或歌手自动汇总，呈现完整的 TOP 10 年度排名与总时长。",
  },
  {
    num: "03",
    title: "挑版式并保存分享",
    desc: "在 5 种海报风格间自由切换，可拖动调整排名或隐藏编辑条目，一键保存分享到朋友圈与小红书。",
  },
];

export function LandingView() {
  const { isWinter, setTheme: toggleTheme } = useAppTheme();
  const [showModePicker, setShowModePicker] = useState(false);

  useEffect(() => {
    if (!showModePicker) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowModePicker(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showModePicker]);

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
            className="fixed inset-x-0 top-0 h-[480px] pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 75% 55% at 50% -12%, rgba(125, 195, 255, 0.36), rgba(219, 234, 254, 0.14) 55%, transparent 78%)",
            }}
          />
        </>
      ) : (
        <ArtBackdrop variant="hero" />
      )}

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-20">
        {/* TOP FLOATING BRAND & THEME SWITCHER */}
        <div className="flex items-center justify-between gap-3 mb-7 sm:mb-10">
          <div className="inline-flex items-center gap-2.5">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center ${
                isWinter
                  ? "bg-slate-900 text-white shadow-sm"
                  : "bg-[#D4F06A] text-[#111214]"
              }`}
            >
              <Disc3 className="w-4 h-4 animate-spin-slow" />
            </div>
            <span
              className={`text-sm font-black tracking-tight ${
                isWinter ? "text-slate-900" : "text-[#F2F3EE]"
              }`}
            >
              音轨合一
            </span>
            <span
              className={`text-[10px] font-bold tracking-[0.2em] uppercase px-1.5 py-0.5 rounded ${
                isWinter
                  ? "bg-sky-500/12 text-sky-700 border border-sky-500/20"
                  : "bg-white/10 text-[#D4F06A] border border-white/10"
              }`}
            >
              2026
            </span>
          </div>

          {/* Soundwave Dark (Default) <-> Winter Snow Switcher */}
          <div
            role="group"
            aria-label="切换页面视觉主题"
            className={`inline-flex items-center rounded-full p-1 border transition-colors ${
              isWinter
                ? "bg-white/80 border-slate-200/90 shadow-sm backdrop-blur-md"
                : "bg-[#151618]/80 border-white/15 backdrop-blur-md"
            }`}
          >
            <button
              type="button"
              onClick={() => toggleTheme("dark")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                !isWinter
                  ? "bg-[#D4F06A] text-[#111214]"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <AudioWaveform className="w-3.5 h-3.5" />
              <span>声波暗黑</span>
            </button>
            <button
              type="button"
              onClick={() => toggleTheme("winter")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                isWinter
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Snowflake className="w-3.5 h-3.5" />
              <span>冬日落雪</span>
            </button>
          </div>
        </div>

        <div className="space-y-12 sm:space-y-16">
          {/* HERO SECTION */}
          <section
            className={`relative overflow-hidden rounded-3xl px-5 py-8 sm:px-11 sm:py-12 transition-all duration-500 ${
              isWinter
                ? "bg-white/78 backdrop-blur-xl border border-white/95 shadow-[0_24px_60px_-24px_rgba(30,64,120,0.16)]"
                : "bg-[#141517]/55 backdrop-blur-md border border-white/[0.12]"
            }`}
          >
            {isWinter && (
              <>
                <div
                  className="absolute -top-24 -right-24 w-96 h-96 rounded-full opacity-55 blur-3xl pointer-events-none"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(186,230,253,0.75) 0%, rgba(224,231,255,0.35) 55%, transparent 78%)",
                  }}
                />
                <div
                  className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full opacity-45 blur-3xl pointer-events-none"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(254,226,226,0.55) 0%, rgba(209,250,229,0.35) 55%, transparent 78%)",
                  }}
                />
              </>
            )}

            <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-9 sm:gap-11">
              {/* Left Editorial Copy */}
              <div className="flex-1 text-center lg:text-left max-w-2xl">
                <div
                  className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.22em] uppercase mb-5 ${
                    isWinter
                      ? "px-3 py-1 rounded-full bg-sky-50/90 border border-sky-200/80 text-sky-700"
                      : "text-[#A9ABFF] text-glow-violet"
                  }`}
                >
                  {isWinter ? (
                    <Snowflake className="w-3.5 h-3.5 text-sky-500" />
                  ) : (
                    <AudioWaveform className="w-3.5 h-3.5" />
                  )}
                  <span>OMNIWRAPPED · 2026 年度听歌总榜</span>
                </div>

                <h1
                  className={`text-3xl sm:text-5xl font-black tracking-tight leading-[1.18] ${
                    isWinter ? "text-slate-900" : "text-[#F4F5F0]"
                  }`}
                >
                  把分散在多个软件里的 2026，
                  <span
                    className={`block mt-2 ${
                      isWinter
                        ? "text-transparent bg-clip-text bg-gradient-to-r from-sky-600 via-indigo-600 to-rose-500"
                        : "text-[#D4F06A] text-glow-lime"
                    }`}
                  >
                    拼回一张完整的年度唱片
                  </span>
                </h1>

                <p
                  className={`mt-5 text-sm sm:text-base leading-relaxed max-w-xl mx-auto lg:mx-0 ${
                    isWinter ? "text-slate-600" : "text-zinc-300/85"
                  }`}
                >
                  习惯同时用几个音乐软件听歌，年底的听歌报告也总是分成好几份。
                  <span
                    className={
                      isWinter
                        ? "text-slate-900 font-semibold"
                        : "text-white font-semibold"
                    }
                  >
                    「音轨合一」
                  </span>
                  可以将你在各平台的收听时长、常听歌曲与年度歌手合并到一起，整理出一份完整的年度总榜。
                </p>

                {/* Primary CTA Button -> Opens 2-board picker (Artists / Tracks) */}
                <div className="mt-8 flex justify-center lg:justify-start">
                  <button
                    type="button"
                    onClick={() => setShowModePicker(true)}
                    className={`w-full sm:w-auto px-8 py-4 rounded-full text-sm sm:text-base font-extrabold tracking-tight inline-flex items-center justify-center gap-2.5 transition ${
                      isWinter
                        ? "bg-slate-900 text-white hover:bg-slate-800 shadow-[0_18px_36px_-12px_rgba(15,23,42,0.45)]"
                        : "bg-[#D4F06A] text-[#111214] hover:bg-[#e1f887] shadow-[0_16px_42px_-12px_rgba(212,240,106,0.45)]"
                    }`}
                  >
                    <span>立即制作我的 2026 多平台总榜</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Right Interactive 3D Floating HD Music App Icons + Vinyl Stage */}
              <div className="w-full lg:w-auto shrink-0 flex justify-center">
                <InteractivePlatformOrbit isWinter={isWinter} />
              </div>
            </div>
          </section>

          {/* 5-STYLE POSTER SHOWCASE GALLERY */}
          <LandingPosterShowcase
            isWinter={isWinter}
            onStartCreate={() => setShowModePicker(true)}
          />

          {/* CORE FEATURES — Editorial Hairline Band in Dark Mode */}
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <div
                  className={`text-[11px] font-bold tracking-[0.22em] uppercase ${
                    isWinter ? "text-sky-600" : "text-[#A9ABFF]"
                  }`}
                >
                  WHY OMNIWRAPPED
                </div>
                <h2
                  className={`text-xl sm:text-2xl font-black mt-1.5 ${
                    isWinter ? "text-slate-900" : "text-[#F4F5F0]"
                  }`}
                >
                  专为“多软件听歌党”打造的功能
                </h2>
              </div>
              <p
                className={`text-xs sm:text-sm ${
                  isWinter ? "text-slate-500" : "text-zinc-400"
                }`}
              >
                告别割裂的单平台数据，用最轻的方式还原一整年的听觉轨迹
              </p>
            </div>

            {isWinter ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {FEATURES.map((f) => {
                  const Icon = f.icon;
                  return (
                    <div
                      key={f.title}
                      className="rounded-2xl p-5 flex flex-col justify-between transition bg-white/80 backdrop-blur-lg border border-slate-200/75 shadow-[0_14px_34px_-18px_rgba(30,58,100,0.14)] hover:border-sky-300/80"
                    >
                      <div>
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 border"
                          style={{
                            backgroundColor: `${f.accentWinter}16`,
                            borderColor: `${f.accentWinter}38`,
                            color: f.accentWinter,
                          }}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900">
                          {f.title}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">{f.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-y border-white/15 divide-y sm:divide-y-0 sm:divide-x divide-white/12 bg-[#141517]/50 backdrop-blur-sm">
                {FEATURES.map((f, idx) => {
                  const Icon = f.icon;
                  return (
                    <div key={f.title} className="p-5 sm:p-6 flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between">
                        <span
                          className="text-xs font-bold tabular-nums tracking-[0.2em]"
                          style={{ color: f.accentDark }}
                        >
                          0{idx + 1}
                        </span>
                        <Icon className="w-4 h-4" style={{ color: f.accentDark }} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#F4F5F0]">{f.title}</h3>
                        <p className="mt-2 text-xs leading-relaxed text-zinc-400">{f.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 3-STEP WORKFLOW — Editorial Hairline Rows */}
          <section
            className={`rounded-3xl p-6 sm:p-8 transition ${
              isWinter
                ? "bg-white/82 backdrop-blur-xl border border-slate-200/80 shadow-[0_20px_50px_-24px_rgba(30,58,100,0.15)]"
                : "bg-[#141517]/60 backdrop-blur-md border border-white/[0.12]"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
              <div>
                <div
                  className={`text-[11px] font-bold tracking-[0.22em] uppercase ${
                    isWinter ? "text-sky-600" : "text-[#D4F06A]"
                  }`}
                >
                  HOW IT WORKS
                </div>
                <h2
                  className={`text-xl sm:text-2xl font-black mt-1 ${
                    isWinter ? "text-slate-900" : "text-[#F4F5F0]"
                  }`}
                >
                  三步合并你的全年听歌记录
                </h2>
              </div>
              <span className={`text-xs ${isWinter ? "text-slate-400" : "text-zinc-500"}`}>
                全程不到 1 分钟
              </span>
            </div>

            {isWinter ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {STEPS.map((s) => (
                  <div
                    key={s.num}
                    className="rounded-2xl p-5 border bg-slate-50/85 border-slate-200/75"
                  >
                    <div className="text-2xl font-black tabular-nums text-sky-600">{s.num}</div>
                    <h3 className="text-sm sm:text-base font-bold mt-2 text-slate-900">
                      {s.title}
                    </h3>
                    <p className="text-xs mt-1.5 leading-relaxed text-slate-600">{s.desc}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-white/15 border-y border-white/15">
                {STEPS.map((s) => (
                  <div
                    key={s.num}
                    className="py-4 sm:py-5 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6"
                  >
                    <div className="text-2xl sm:text-3xl font-black tabular-nums text-[#A9ABFF] text-glow-violet shrink-0 w-12">
                      {s.num}
                    </div>
                    <div className="sm:w-52 shrink-0 text-sm sm:text-base font-bold text-[#D4F06A]">
                      {s.title}
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed text-zinc-300/85 flex-1">
                      {s.desc}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Bottom Privacy & Final CTA Strip */}
            <div
              className={`mt-7 pt-6 border-t flex flex-col sm:flex-row items-center justify-between gap-4 ${
                isWinter ? "border-slate-200/80" : "border-white/[0.1]"
              }`}
            >
              <div
                className={`flex items-center gap-2 text-xs ${
                  isWinter ? "text-slate-600" : "text-zinc-400"
                }`}
              >
                <ShieldCheck
                  className={`w-4 h-4 shrink-0 ${
                    isWinter ? "text-emerald-600" : "text-[#D4F06A]"
                  }`}
                />
                <span>无需绑定音乐账号 · 上传内容仅用于当次生成，不做保存</span>
              </div>

              <button
                type="button"
                onClick={() => setShowModePicker(true)}
                className={`w-full sm:w-auto px-6 py-3 rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
                  isWinter
                    ? "bg-slate-900 text-white hover:bg-slate-800 shadow-md"
                    : "bg-[#D4F06A] text-[#111214] hover:bg-[#e1f887]"
                }`}
              >
                <span>进入制作页面</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>

          {/* MINIMAL AUTHOR SIGNATURE FOOTER */}
          <footer
            className={`pt-2 flex items-center justify-center gap-2 text-[11px] ${
              isWinter ? "text-slate-400" : "text-zinc-500"
            }`}
          >
            <span>Made by</span>
            <a
              href="https://github.com/Fr77889"
              target="_blank"
              rel="noopener noreferrer"
              className={`font-semibold transition ${
                isWinter
                  ? "text-slate-600 hover:text-slate-900"
                  : "text-zinc-300 hover:text-[#D4F06A]"
              }`}
            >
              @ISO7
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="https://github.com/Fr77889/omniwrapped-2026"
              target="_blank"
              rel="noopener noreferrer"
              className={`transition ${
                isWinter ? "hover:text-slate-700" : "hover:text-zinc-200"
              }`}
            >
              GitHub
            </a>
          </footer>
        </div>
      </main>

      {/* BOARD TYPE PICKER MODAL: 歌手总榜 / 歌曲总榜 */}
      {showModePicker && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="选择要制作的年度总榜类型"
          onClick={() => setShowModePicker(false)}
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md transition ${
            isWinter ? "bg-slate-900/40" : "bg-black/80"
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative overflow-hidden w-full max-w-lg rounded-3xl p-5 sm:p-7 border shadow-2xl transition ${
              isWinter
                ? "bg-white/95 border-slate-200 text-slate-900"
                : "bg-[#141517] border-white/15 text-[#F2F3EE]"
            }`}
          >
            {!isWinter && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/art/vortex-acid.jpg"
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-top opacity-45 pointer-events-none select-none"
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(20,21,23,0.25) 0%, rgba(20,21,23,0.92) 45%, rgba(20,21,23,0.98) 100%)",
                  }}
                />
              </>
            )}

            <div className="relative z-10">
              <div className="flex items-start justify-between gap-3 mb-5">
                <div>
                  <div
                    className={`text-[10px] font-bold tracking-[0.22em] uppercase ${
                      isWinter ? "text-sky-600" : "text-[#D4F06A]"
                    }`}
                  >
                    OMNIWRAPPED · 2026
                  </div>
                  <h2 className="text-lg sm:text-xl font-black mt-1">选择要制作的总榜</h2>
                  <p
                    className={`text-xs mt-1 ${
                      isWinter ? "text-slate-500" : "text-zinc-400"
                    }`}
                  >
                    两个榜单独立导入与汇总，均支持生成 TOP 10 年度海报。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModePicker(false)}
                  aria-label="关闭弹窗"
                  className={`p-1.5 rounded-full transition ${
                    isWinter
                      ? "bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                      : "bg-white/10 text-zinc-300 hover:bg-white/20 hover:text-white"
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Link
                  href="/studio?mode=artists"
                  className={`group rounded-2xl p-5 border flex flex-col justify-between gap-4 transition ${
                    isWinter
                      ? "bg-sky-50/55 border-slate-200 hover:border-sky-400 hover:bg-sky-50 shadow-sm"
                      : "bg-[#18191C]/80 border-white/15 hover:border-[#A9ABFF] hover:bg-[#1E2026]/90"
                  }`}
                >
                  <div>
                    <div
                      className={`w-11 h-11 rounded-2xl border flex items-center justify-center mb-3.5 transition group-hover:scale-105 ${
                        isWinter
                          ? "bg-white border-sky-200 text-sky-600 shadow-sm"
                          : "bg-[#A9ABFF]/15 border-[#A9ABFF]/35 text-[#A9ABFF]"
                      }`}
                    >
                      <Mic2 className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold">歌手总榜</h3>
                    <p
                      className={`text-xs mt-1.5 leading-relaxed ${
                        isWinter ? "text-slate-600" : "text-zinc-400"
                      }`}
                    >
                      上传各平台年度常听歌手截图，跨语种合并并生成 TOP 10 歌手海报。
                    </p>
                  </div>
                  <div
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      isWinter
                        ? "text-sky-700 group-hover:translate-x-0.5 transition-transform"
                        : "text-[#A9ABFF] group-hover:translate-x-0.5 transition-transform"
                    }`}
                  >
                    <span>进入歌手总榜</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>

                <Link
                  href="/studio?mode=tracks"
                  className={`group rounded-2xl p-5 border flex flex-col justify-between gap-4 transition ${
                    isWinter
                      ? "bg-indigo-50/45 border-slate-200 hover:border-slate-900 hover:bg-slate-50 shadow-sm"
                      : "bg-[#18191C]/80 border-white/15 hover:border-[#D4F06A] hover:bg-[#1E2026]/90"
                  }`}
                >
                  <div>
                    <div
                      className={`w-11 h-11 rounded-2xl border flex items-center justify-center mb-3.5 transition group-hover:scale-105 ${
                        isWinter
                          ? "bg-white border-slate-200 text-slate-900 shadow-sm"
                          : "bg-[#D4F06A]/15 border-[#D4F06A]/35 text-[#D4F06A]"
                      }`}
                    >
                      <Music2 className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold">歌曲总榜</h3>
                    <p
                      className={`text-xs mt-1.5 leading-relaxed ${
                        isWinter ? "text-slate-600" : "text-zinc-400"
                      }`}
                    >
                      上传各平台年度单曲排行截图，去重合并并生成 TOP 10 歌曲海报。
                    </p>
                  </div>
                  <div
                    className={`inline-flex items-center gap-1 text-xs font-bold ${
                      isWinter
                        ? "text-slate-900 group-hover:translate-x-0.5 transition-transform"
                        : "text-[#D4F06A] group-hover:translate-x-0.5 transition-transform"
                    }`}
                  >
                    <span>进入歌曲总榜</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
