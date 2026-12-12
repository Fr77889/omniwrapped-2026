"use client";

import React, { useState } from "react";
import { PLATFORMS, PlatformId } from "@/types/music";
import { VinylDisc } from "@/components/VinylDisc";
import { PlatformAppIcon } from "@/components/PlatformIcons";

interface InteractivePlatformOrbitProps {
  isWinter: boolean;
}

interface FloatingNode {
  platform: PlatformId;
  posClass: string;
  floatClass: string;
  tagline: string;
  vibe: string;
  vinylLabel: string;
}

const DECORATIVE_RING = [
  { platform: "netease" as const, minutes: 32, percentage: 32, trackCount: 0, totalPlays: 0 },
  { platform: "qq" as const, minutes: 26, percentage: 26, trackCount: 0, totalPlays: 0 },
  { platform: "spotify" as const, minutes: 27, percentage: 27, trackCount: 0, totalPlays: 0 },
  { platform: "apple" as const, minutes: 15, percentage: 15, trackCount: 0, totalPlays: 0 },
];

const NODES: FloatingNode[] = [
  {
    platform: "netease",
    posClass: "top-2 left-1 sm:top-3 sm:left-2",
    floatClass: "animate-float-a",
    tagline: "年度听歌报告",
    vibe: "常听单曲、歌手与全年收听时长",
    vinylLabel: "NETEASE",
  },
  {
    platform: "qq",
    posClass: "top-2 right-1 sm:top-3 sm:right-2",
    floatClass: "animate-float-b",
    tagline: "年度听歌报告",
    vibe: "年度歌单、偏好歌手与播放次数",
    vinylLabel: "QQ MUSIC",
  },
  {
    platform: "spotify",
    posClass: "bottom-2 left-1 sm:bottom-3 sm:left-2",
    floatClass: "animate-float-c",
    tagline: "Spotify Wrapped",
    vibe: "热门曲目、常听艺人与收听分钟数",
    vinylLabel: "SPOTIFY",
  },
  {
    platform: "apple",
    posClass: "bottom-2 right-1 sm:bottom-3 sm:right-2",
    floatClass: "animate-float-d",
    tagline: "Apple Music Replay",
    vibe: "年度回顾歌单与播放时长统计",
    vinylLabel: "APPLE",
  },
];

export function InteractivePlatformOrbit({ isWinter }: InteractivePlatformOrbitProps) {
  const [pinnedPlatform, setPinnedPlatform] = useState<PlatformId | null>(null);
  const [hoveredPlatform, setHoveredPlatform] = useState<PlatformId | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const activePlatform = hoveredPlatform || pinnedPlatform;
  const activeNode = NODES.find((n) => n.platform === activePlatform) || null;
  const activeMeta = activePlatform ? PLATFORMS[activePlatform] : null;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 ~ 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -ny * 10, y: nx * 10 });
  };

  const handlePointerLeave = () => {
    setTilt({ x: 0, y: 0 });
    setHoveredPlatform(null);
  };

  return (
    <div className="w-full max-w-[360px] sm:max-w-[400px] mx-auto flex flex-col items-center">
      {/* 3D Interactive Stage */}
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative w-full h-[310px] sm:h-[348px] flex items-center justify-center select-none"
        style={{ perspective: "900px" }}
      >
        {/* Subtle Concentric Orbit Rings */}
        <div
          className={`absolute w-[250px] h-[250px] sm:w-[288px] sm:h-[288px] rounded-full border border-dashed pointer-events-none transition-colors duration-500 ${
            isWinter ? "border-sky-300/60" : "border-white/15"
          }`}
        />
        <div
          className={`absolute w-[312px] h-[312px] sm:w-[356px] sm:h-[356px] rounded-full border pointer-events-none transition-colors duration-500 ${
            isWinter ? "border-slate-300/45" : "border-white/[0.08]"
          }`}
        />

        {/* Dynamic Reactive Halo Behind Center Vinyl */}
        <div
          className="absolute w-52 h-52 sm:w-60 sm:h-60 rounded-full blur-3xl transition-all duration-500 pointer-events-none"
          style={{
            backgroundColor: activeMeta
              ? activeMeta.color
              : isWinter
              ? "#38BDF8"
              : "#A9ABFF",
            opacity: activeMeta ? (isWinter ? 0.28 : 0.36) : isWinter ? 0.16 : 0.24,
          }}
        />

        {/* Center Spinning Vinyl Disc with 3D Parallax */}
        <div
          className="relative z-10 transition-transform duration-200 ease-out"
          style={{
            transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          }}
        >
          <VinylDisc
            size={188}
            spinning={true}
            centerTopText={activeNode ? activeNode.vinylLabel : "OMNIWRAPPED"}
            centerMainText="2026"
            centerSubText={activeMeta ? "CONNECTED" : "4 IN 1 LP"}
            platformBreakdown={DECORATIVE_RING}
            accentColor={activeMeta ? activeMeta.color : isWinter ? "#E2E8F0" : "#D4F06A"}
          />
        </div>

        {/* 4 LARGE HD FLOATING INTERACTIVE APP ICONS */}
        {NODES.map((node) => {
          const meta = PLATFORMS[node.platform];
          const isSelected = activePlatform === node.platform;

          return (
            <div
              key={node.platform}
              className={`absolute z-20 ${node.posClass} ${node.floatClass}`}
            >
              <button
                type="button"
                onClick={() =>
                  setPinnedPlatform((prev) => (prev === node.platform ? null : node.platform))
                }
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setHoveredPlatform(node.platform);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === "mouse") {
                    setHoveredPlatform((prev) => (prev === node.platform ? null : prev));
                  }
                }}
                className={`group relative flex flex-col items-center p-2 rounded-[26px] border transition-all duration-300 focus:outline-none ${
                  isSelected
                    ? isWinter
                      ? "bg-white/95 border-slate-300 scale-110 -translate-y-1 shadow-[0_22px_40px_-12px_rgba(15,23,42,0.28)]"
                      : "bg-[#1A1B1F]/95 border-white/40 scale-110 -translate-y-1 shadow-[0_22px_44px_-12px_rgba(0,0,0,0.85)]"
                    : isWinter
                    ? "bg-white/84 border-white/95 hover:scale-105 shadow-[0_16px_32px_-14px_rgba(30,58,100,0.22)] backdrop-blur-md"
                    : "bg-[#151619]/82 border-white/15 hover:border-white/35 hover:scale-105 shadow-[0_18px_36px_-14px_rgba(0,0,0,0.85)] backdrop-blur-md"
                }`}
                style={{
                  boxShadow: isSelected
                    ? `0 18px 38px -10px ${meta.color}66, 0 0 0 2px ${meta.color}70`
                    : undefined,
                }}
                aria-label={`查看 ${meta.name} 支持详情`}
              >
                {/* Pulse Halo Ring when Active */}
                {isSelected && (
                  <span
                    className="absolute -inset-1.5 rounded-[30px] opacity-35 animate-pulse pointer-events-none"
                    style={{ border: `2px solid ${meta.color}` }}
                  />
                )}

                <PlatformAppIcon platform={node.platform} size={64} />

                <span
                  className={`mt-1.5 text-[11px] font-bold tracking-tight transition-colors ${
                    isSelected
                      ? isWinter
                        ? "text-slate-950"
                        : "text-white"
                      : isWinter
                      ? "text-slate-700"
                      : "text-zinc-300"
                  }`}
                >
                  {meta.shortName}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Interactive Live Status Pill below the Stage */}
      <div
        className={`mt-2 w-full rounded-2xl px-4 py-3 border text-center transition-all duration-300 ${
          isWinter
            ? "bg-white/85 border-slate-200/85 shadow-[0_10px_28px_-14px_rgba(30,58,100,0.14)] backdrop-blur-md"
            : "bg-[#141517]/75 border-white/15 backdrop-blur-md"
        }`}
      >
        {activeNode && activeMeta ? (
          <div className="space-y-0.5">
            <div className="flex items-center justify-center gap-2 text-xs font-bold">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: activeMeta.color }}
              />
              <span className={isWinter ? "text-slate-900" : "text-white"}>
                {activeMeta.name} · {activeNode.tagline}
              </span>
            </div>
            <p className={`text-[11px] ${isWinter ? "text-slate-500" : "text-zinc-400"}`}>
              {activeNode.vibe}
            </p>
          </div>
        ) : (
          <div className="space-y-0.5">
            <div
              className={`text-xs font-semibold ${
                isWinter ? "text-slate-700" : "text-zinc-200"
              }`}
            >
              支持四大主流音乐软件汇总
            </div>
            <p className={`text-[11px] ${isWinter ? "text-slate-400" : "text-zinc-500"}`}>
              网易云音乐 · QQ音乐 · Spotify · Apple Music
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
