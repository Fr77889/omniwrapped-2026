"use client";

import React, { useState } from "react";
import { PLATFORMS, PLATFORM_ORDER } from "@/types/music";
import { ArrowRight, Disc3, Plane } from "lucide-react";

interface LandingPosterShowcaseProps {
  isWinter?: boolean;
  onStartCreate: () => void;
}

type ShowcaseId = "editorial" | "receipt" | "vinyl" | "cassette" | "boarding";

const SHOWCASE_META: {
  id: ShowcaseId;
  name: string;
  tagline: string;
  sub: string;
}[] = [
  {
    id: "editorial",
    name: "声波海报",
    tagline: "35mm 暗黑颗粒与热成像声波",
    sub: "含酸橙漩涡、紫电声波、赤热余晖、冰川声纹与冬日落雪 5 套配色",
  },
  {
    id: "receipt",
    name: "合账小票",
    tagline: "热敏纸锯齿撕口与黑白网点配图",
    sub: "还原实体热敏合账单质感，支持暖白热敏、便利店白与暗黑票根",
  },
  {
    id: "vinyl",
    name: "黑胶封底",
    tagline: "半露黑胶唱片与四平台占比色环",
    sub: "顶部露出微沟槽黑胶与四平台彩环，封底分 SIDE A / SIDE B 排布",
  },
  {
    id: "cassette",
    name: "复古磁带",
    tagline: "90 年代彩色条纹与横线 J-Card",
    sub: "听歌小时数自动印成磁带型号，搭配荧光高亮 NO.1 与卷轴图章",
  },
  {
    id: "boarding",
    name: "登机牌",
    tagline: "双侧内凹半圆撕口与年度航程存根",
    sub: "顶部航司色条搭配 2026.01 ✈ 2026.12 航程，支持航司白红/蓝白/黑金",
  },
];

const BAR_SHARES = [35, 29, 24, 12];

function MiniQrSquare({ dark = "#18181B", bg = "#FFFFFF" }: { dark?: string; bg?: string }) {
  return (
    <div
      style={{ backgroundColor: bg }}
      className="w-6 h-6 p-[2px] rounded-[2px] border border-black/15 grid grid-cols-3 gap-[1.5px] shrink-0"
    >
      {[1, 1, 0, 1, 0, 1, 0, 1, 1].map((bit, idx) => (
        <span
          key={idx}
          style={{ backgroundColor: bit ? dark : "transparent" }}
          className="block w-full h-full rounded-[0.5px]"
        />
      ))}
    </div>
  );
}

function MiniPlatformStripe({ height = 2.5 }: { height?: number }) {
  return (
    <div style={{ height }} className="w-full rounded-full overflow-hidden flex">
      {PLATFORM_ORDER.map((pid, idx) => (
        <span
          key={pid}
          style={{
            width: `${BAR_SHARES[idx]}%`,
            backgroundColor: PLATFORMS[pid].color,
          }}
          className="h-full block"
        />
      ))}
    </div>
  );
}

function MiniSkeletonRows({
  count = 5,
  barColor,
  mutedColor,
  borderColor,
  dashed = false,
}: {
  count?: number;
  barColor: string;
  mutedColor: string;
  borderColor: string;
  dashed?: boolean;
}) {
  const widths = ["62%", "74%", "54%", "68%", "58%"];
  return (
    <div>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          style={{
            borderTopWidth: idx === 0 ? 0 : 1,
            borderTopStyle: dashed ? "dashed" : "solid",
            borderColor,
          }}
          className="py-[4px] flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <span
              className="text-[7px] font-mono tabular-nums shrink-0"
              style={{ color: mutedColor }}
            >
              0{idx + 2}
            </span>
            <span
              style={{ width: widths[idx % widths.length], backgroundColor: barColor }}
              className="h-[4px] rounded-full block opacity-85"
            />
            <span
              className="w-1 h-1 rounded-full shrink-0"
              style={{
                backgroundColor: PLATFORMS[PLATFORM_ORDER[idx % 4]].color,
              }}
            />
          </div>
          <span
            style={{ backgroundColor: mutedColor }}
            className="w-5 h-[3.5px] rounded-full block opacity-55 shrink-0"
          />
        </div>
      ))}
    </div>
  );
}

function MiniSawtooth({ color, flip = false }: { color: string; flip?: boolean }) {
  const teeth = 18;
  const w = 180;
  const step = w / teeth;
  const h = 5;
  const pts: string[] = [];
  if (!flip) {
    pts.push(`M0,${h}`);
    for (let i = 0; i < teeth; i++) {
      pts.push(`L${i * step + step / 2},0 L${(i + 1) * step},${h}`);
    }
    pts.push("Z");
  } else {
    pts.push("M0,0");
    for (let i = 0; i < teeth; i++) {
      pts.push(`L${i * step + step / 2},${h} L${(i + 1) * step},0`);
    }
    pts.push("Z");
  }
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className={`w-full h-[5px] block shrink-0 ${flip ? "-mt-[0.5px]" : "-mb-[0.5px]"}`}
      aria-hidden="true"
    >
      <path d={pts.join(" ")} fill={color} />
    </svg>
  );
}

function MiniEditorialPoster() {
  return (
    <div className="relative w-full h-full rounded-[14px] overflow-hidden border border-white/15 bg-[#131412] px-3 pt-6 pb-2.5 flex flex-col justify-between text-left select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/art/vortex-acid.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-top pointer-events-none"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(16,17,18,0.06) 0%, rgba(16,17,18,0.55) 38%, rgba(16,17,18,0.72) 78%, rgba(16,17,18,0.3) 100%)",
        }}
      />
      <div className="relative z-10 space-y-1.5">
        <div className="text-[9px] font-black text-white tracking-tight">2026 年度总榜</div>
        <div className="flex items-baseline gap-1">
          <span className="text-[7px] text-white/60">听了</span>
          <span className="text-[15px] font-black leading-none text-[#D4F06A] font-mono">
            2026
          </span>
          <span className="text-[7px] text-white/60">MIN</span>
        </div>
        <MiniPlatformStripe />
      </div>

      <div className="relative z-10 border-y border-[#D4F06A]/35 py-2 my-1">
        <div className="flex items-center gap-1.5">
          <span className="px-1 py-[0.5px] rounded-[2px] text-[6.5px] font-black bg-[#D4F06A] text-[#111214]">
            NO.1
          </span>
          <span className="text-[7px] font-bold text-white/70">年度单曲 / 歌手</span>
        </div>
        <div className="mt-1.5 h-[8px] w-[72%] rounded-full bg-[#D4F06A]" />
        <div className="mt-1 h-[4px] w-[42%] rounded-full bg-white/40" />
      </div>

      <div className="relative z-10">
        <MiniSkeletonRows
          count={5}
          barColor="#D8F272"
          mutedColor="rgba(255,255,255,0.45)"
          borderColor="rgba(255,255,255,0.14)"
        />
      </div>

      <div className="relative z-10 flex items-center justify-between pt-1">
        <div className="flex items-center gap-1.5">
          <span className="w-4 h-4 rounded-full bg-[#D4F06A] text-[#111214] flex items-center justify-center">
            <Disc3 className="w-2.5 h-2.5" />
          </span>
          <span className="text-[6.5px] font-extrabold tracking-[0.12em] text-[#D4F06A]">
            OMNIWRAPPED
          </span>
        </div>
        <MiniQrSquare dark="#121314" bg="#F5F6F2" />
      </div>
    </div>
  );
}

function MiniReceiptPoster() {
  return (
    <div
      className="relative w-full h-full rounded-[14px] overflow-hidden p-2.5 flex flex-col justify-center items-center select-none"
      style={{
        background: "radial-gradient(circle at 50% 15%, #2B2C31 0%, #151619 80%)",
      }}
    >
      <div className="w-full flex-1 flex flex-col drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]">
        <MiniSawtooth color="#F4F0E6" />
        <div className="flex-1 bg-[#F4F0E6] text-[#18181B] px-2.5 py-2 flex flex-col justify-between font-mono text-left">
          <div>
            <div className="flex items-center justify-between text-[6px] text-[#7A766B]">
              <span>NO.2026-OW</span>
              <span className="border border-[#18181B] px-1 text-[#18181B] font-bold">
                音轨合一
              </span>
            </div>
            <div className="mt-1 text-[9px] font-black tracking-tight">2026 年度合账单</div>
            <div className="my-1.5 h-[2px] border-t border-b border-dashed border-black/25" />
            <MiniPlatformStripe height={2.5} />
          </div>

          <div className="border border-dashed border-black/25 bg-black/[0.03] px-1.5 py-1.5 my-1 flex items-center gap-1.5">
            <div
              className="w-6 h-6 border border-dashed border-black/30 shrink-0"
              style={{
                backgroundImage:
                  "radial-gradient(#18181B 1px, transparent 1px)",
                backgroundSize: "3px 3px",
              }}
            />
            <div className="min-w-0 flex-1 space-y-1">
              <span className="inline-block px-1 text-[6px] font-black bg-[#18181B] text-[#F4F0E6]">
                NO.1
              </span>
              <div className="h-[6px] w-[78%] bg-[#18181B] rounded-[1px]" />
            </div>
          </div>

          <MiniSkeletonRows
            count={4}
            barColor="#18181B"
            mutedColor="#7A766B"
            borderColor="rgba(24,24,27,0.22)"
            dashed
          />

          <div className="pt-1.5 border-t border-dashed border-black/25 flex items-center justify-between gap-1.5">
            <div className="flex-1 space-y-1">
              <div className="h-3 w-full flex items-stretch gap-[1.5px] opacity-80">
                {[2, 1, 3, 1, 2, 1, 2, 3, 1, 2, 1, 3, 1, 2, 1, 2].map((w, i) => (
                  <span
                    key={i}
                    style={{ width: w }}
                    className="h-full bg-[#18181B] block"
                  />
                ))}
              </div>
              <div className="text-[5.5px] tracking-[0.12em] text-[#7A766B]">
                * OMNIWRAPPED 2026 *
              </div>
            </div>
            <MiniQrSquare dark="#18181B" bg="#F4F0E6" />
          </div>
        </div>
        <MiniSawtooth color="#F4F0E6" flip />
      </div>
    </div>
  );
}

function MiniVinylPoster() {
  const cx = 60;
  const cy = 48;
  const r = 21;
  const circ = 2 * Math.PI * r;
  const visible = (136 / 360) * circ;
  let cum = 0;

  return (
    <div
      className="relative w-full h-full rounded-[14px] overflow-hidden px-2.5 pt-2 pb-2.5 flex flex-col justify-end items-center select-none"
      style={{
        background: "radial-gradient(circle at 50% 10%, #2C2924 0%, #151412 80%)",
      }}
    >
      {/* Peeking mini LP disc */}
      <svg viewBox="0 0 120 40" className="w-[68%] h-auto block -mb-[1px]" aria-hidden="true">
        <circle cx={cx} cy={cy} r={45} fill="#141519" stroke="#393C46" strokeWidth="1" />
        {[40, 35, 30].map((gr) => (
          <circle
            key={gr}
            cx={cx}
            cy={cy}
            r={gr}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="0.6"
          />
        ))}
        <circle cx={cx} cy={cy} r={25} fill="#141518" />
        {PLATFORM_ORDER.map((pid, idx) => {
          const len = (BAR_SHARES[idx] / 100) * visible;
          const off = -cum;
          cum += len;
          return (
            <circle
              key={pid}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={PLATFORMS[pid].color}
              strokeWidth="5.5"
              strokeDasharray={`${Math.max(len - 0.8, 0.4)} ${circ}`}
              strokeDashoffset={off}
              transform={`rotate(-158 ${cx} ${cy})`}
            />
          );
        })}
        <circle cx={cx} cy={cy} r={15} fill="#18191D" />
      </svg>

      {/* Kraft LP Sleeve */}
      <div
        className="w-full flex-1 rounded-[7px] border border-[#443422]/25 px-2.5 py-2 flex flex-col justify-between text-left text-[#1E1915] shadow-lg"
        style={{
          background: "linear-gradient(155deg, #E5DAC5 0%, #D8C9B0 100%)",
        }}
      >
        <div>
          <div className="text-[6px] font-mono tracking-[0.14em] text-[#7E7060]">
            OW-LP2026 · 33⅓ RPM
          </div>
          <div className="mt-0.5 text-[9px] font-black tracking-tight">2026 年度黑胶</div>
          <div className="mt-0.5 text-[12px] font-black leading-none text-[#B63A2C] font-mono">
            SIDE A / B
          </div>
        </div>

        <div className="border-y border-[#1E1915]/20 py-1.5 my-1">
          <div className="flex items-center gap-1">
            <span className="px-1 py-[0.5px] rounded-[2px] text-[6px] font-mono font-black bg-[#B63A2C] text-white">
              A1 · NO.1
            </span>
          </div>
          <div className="mt-1 h-[6.5px] w-[70%] rounded-full bg-[#1E1915]" />
        </div>

        <MiniSkeletonRows
          count={4}
          barColor="#1E1915"
          mutedColor="#7E7060"
          borderColor="rgba(30,25,21,0.18)"
        />

        <div className="pt-1 flex items-center justify-between">
          <span className="text-[6px] font-mono font-black text-[#B63A2C] tracking-[0.1em]">
            OMNIWRAPPED LP
          </span>
          <MiniQrSquare dark="#1E1915" bg="#EAE1CF" />
        </div>
      </div>
    </div>
  );
}

function MiniCassettePoster() {
  return (
    <div
      className="relative w-full h-full rounded-[14px] overflow-hidden p-2.5 flex flex-col justify-center items-center select-none"
      style={{
        background: "radial-gradient(circle at 50% 15%, #263038 0%, #14191F 80%)",
      }}
    >
      <div className="w-full flex-1 rounded-[8px] border border-black/20 bg-[#F7F2E7] text-[#15161A] overflow-hidden flex flex-col justify-between shadow-lg text-left">
        {/* Iconic 4-platform TDK horizontal stripes */}
        <div className="w-full shrink-0 flex flex-col">
          {PLATFORM_ORDER.map((pid) => (
            <span
              key={pid}
              style={{ backgroundColor: PLATFORMS[pid].color }}
              className="h-[3px] w-full block"
            />
          ))}
        </div>

        <div className="flex-1 px-2.5 py-2 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-1">
            <div>
              <div className="text-[6px] font-mono font-bold text-[#7E8088]">
                TYPE II · HIGH BIAS
              </div>
              <div className="text-[9px] font-black tracking-tight mt-0.5">2026 年度磁带</div>
            </div>
            <div className="text-[12px] font-mono font-black tracking-tighter leading-none">
              OW-26
            </div>
          </div>

          <div className="border-y border-blue-600/20 py-1.5 my-1">
            <span className="inline-block px-1 py-[0.5px] rounded-[2px] text-[6px] font-mono font-black bg-[#15161A] text-[#F7F2E7]">
              NO.1
            </span>
            <div className="mt-1 inline-block w-[76%] px-1 py-0.5 rounded-[2px] bg-[#FAE84A]/65">
              <span className="block h-[5px] w-full rounded-full bg-[#15161A]" />
            </div>
          </div>

          <MiniSkeletonRows
            count={4}
            barColor="#15161A"
            mutedColor="#7E8088"
            borderColor="rgba(37,99,235,0.22)"
          />

          <div className="pt-1 flex items-center justify-between">
            <svg viewBox="0 0 40 22" className="w-7 h-4 shrink-0" aria-hidden="true">
              <rect x="1" y="1" width="38" height="20" rx="3" fill="none" stroke="#15161A" strokeWidth="1.5" />
              <circle cx="13" cy="11.5" r="3" fill="none" stroke="#15161A" strokeWidth="1.2" />
              <circle cx="27" cy="11.5" r="3" fill="none" stroke="#15161A" strokeWidth="1.2" />
              <line x1="16" y1="11.5" x2="24" y2="11.5" stroke="#54555C" strokeWidth="1" />
            </svg>
            <MiniQrSquare dark="#15161A" bg="#F7F2E7" />
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniBoardingPoster() {
  return (
    <div
      className="relative w-full h-full rounded-[14px] overflow-hidden p-2.5 flex flex-col justify-center items-center select-none"
      style={{
        background: "radial-gradient(circle at 50% 15%, #272B34 0%, #14161B 80%)",
      }}
    >
      <div className="w-full flex-1 flex flex-col drop-shadow-[0_10px_18px_rgba(0,0,0,0.52)]">
        {/* Top Ticket Half */}
        <div className="flex-1 rounded-t-[9px] bg-[#FAF9F6] text-[#14161A] overflow-hidden flex flex-col justify-between text-left">
          <div className="bg-[#C8102E] text-white px-2.5 py-1 flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-[6px] font-mono font-black tracking-[0.12em]">
              <Plane className="w-2.5 h-2.5" />
              BOARDING PASS
            </span>
            <span className="text-[6px] font-mono font-bold">OW26</span>
          </div>

          <div className="flex-1 px-2.5 py-1.5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-[6px] font-mono text-[#7C828E]">
                <span>PASSENGER</span>
                <span>01 ✈ 12</span>
              </div>
              <div className="text-[9px] font-black tracking-tight mt-0.5">2026 年度登机牌</div>
            </div>

            <div className="rounded-[4px] border border-[#C8102E]/30 bg-[#C8102E]/[0.05] px-1.5 py-1 my-1">
              <span className="inline-block px-1 text-[5.5px] font-mono font-black bg-[#C8102E] text-white rounded-[2px]">
                SEAT 1A · NO.1
              </span>
              <div className="mt-1 h-[5.5px] w-[72%] rounded-full bg-[#14161A]" />
            </div>

            <MiniSkeletonRows
              count={3}
              barColor="#14161A"
              mutedColor="#828894"
              borderColor="rgba(20,22,26,0.14)"
            />
          </div>
        </div>

        {/* Concave Semicircular Tear Bridge */}
        <svg
          viewBox="0 0 180 12"
          preserveAspectRatio="none"
          className="w-full h-[12px] block shrink-0 -my-[0.5px]"
          aria-hidden="true"
        >
          <path d="M0,0 L180,0 A6,6 0 0,0 174,6 L6,6 A6,6 0 0,0 0,0 Z" fill="#FAF9F6" />
          <path d="M6,6 L174,6 A6,6 0 0,0 180,12 L0,12 A6,6 0 0,0 6,6 Z" fill="#F2F0EA" />
          <line
            x1="10"
            y1="6"
            x2="170"
            y2="6"
            stroke="rgba(20,22,26,0.25)"
            strokeWidth="1"
            strokeDasharray="3 2.5"
          />
        </svg>

        {/* Bottom Stub */}
        <div className="rounded-b-[9px] bg-[#F2F0EA] px-2.5 pt-1 pb-2 space-y-1.5">
          <MiniPlatformStripe height={2.5} />
          <div className="flex items-center justify-between gap-1.5">
            <div className="h-2.5 flex-1 flex items-stretch gap-[1.5px] opacity-80">
              {[2, 1, 2, 1, 3, 1, 2, 1, 2, 3, 1, 2, 1, 2].map((w, i) => (
                <span key={i} style={{ width: w }} className="h-full bg-[#14161A] block" />
              ))}
            </div>
            <MiniQrSquare dark="#14161A" bg="#F2F0EA" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function LandingPosterShowcase({
  isWinter = false,
  onStartCreate,
}: LandingPosterShowcaseProps) {
  const [activeId, setActiveId] = useState<ShowcaseId>("receipt");
  const activeMeta =
    SHOWCASE_META.find((m) => m.id === activeId) || SHOWCASE_META[0];

  const renderCardPreview = (id: ShowcaseId) => {
    switch (id) {
      case "editorial":
        return <MiniEditorialPoster />;
      case "receipt":
        return <MiniReceiptPoster />;
      case "vinyl":
        return <MiniVinylPoster />;
      case "cassette":
        return <MiniCassettePoster />;
      case "boarding":
        return <MiniBoardingPoster />;
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <div
            className={`text-[11px] font-bold tracking-[0.22em] uppercase ${
              isWinter ? "text-sky-600" : "text-[#D4F06A]"
            }`}
          >
            FIVE POSTER EDITIONS
          </div>
          <h2
            className={`text-xl sm:text-2xl font-black mt-1.5 ${
              isWinter ? "text-slate-900" : "text-[#F4F5F0]"
            }`}
          >
            5 款实体感海报，随心切换导出
          </h2>
        </div>
        <p
          className={`text-xs sm:text-sm ${
            isWinter ? "text-slate-500" : "text-zinc-400"
          }`}
        >
          支持自定义 ID 署名、NO.1 配图与隐藏编辑，均适配 3:4 / 9:16
        </p>
      </div>

      {/* Interactive 5-Card Gallery: Horizontal Snap Scroll on Mobile, Balanced 5-Column Showcase on Desktop */}
      <div className="flex lg:grid lg:grid-cols-5 gap-3.5 overflow-x-auto pb-2 lg:pb-0 snap-x snap-mandatory -mx-1 px-1">
        {SHOWCASE_META.map((item) => {
          const active = activeId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onMouseEnter={() => setActiveId(item.id)}
              onFocus={() => setActiveId(item.id)}
              onClick={() => setActiveId(item.id)}
              className={`group snap-center shrink-0 w-[184px] sm:w-[196px] lg:w-auto flex flex-col items-center text-left transition duration-300 ${
                active ? "-translate-y-1.5" : "hover:-translate-y-1 opacity-88 hover:opacity-100"
              }`}
            >
              <div
                className={`w-full aspect-[3/4.1] rounded-[18px] p-1.5 border transition duration-300 ${
                  active
                    ? isWinter
                      ? "bg-white border-slate-900 shadow-[0_20px_42px_-16px_rgba(15,23,42,0.32)]"
                      : "bg-[#1A1B1F] border-[#D4F06A]/75 shadow-[0_20px_42px_-16px_rgba(212,240,106,0.28)]"
                    : isWinter
                    ? "bg-white/75 border-slate-200/80 shadow-sm"
                    : "bg-[#141518]/75 border-white/12"
                }`}
              >
                {renderCardPreview(item.id)}
              </div>

              <div className="mt-2.5 w-full px-1 flex items-center justify-between gap-1">
                <span
                  className={`text-xs font-extrabold transition ${
                    active
                      ? isWinter
                        ? "text-slate-900"
                        : "text-[#D4F06A]"
                      : isWinter
                      ? "text-slate-600"
                      : "text-zinc-300"
                  }`}
                >
                  {item.name}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full transition ${
                    active
                      ? isWinter
                        ? "bg-slate-900 scale-100"
                        : "bg-[#D4F06A] scale-100"
                      : "scale-0"
                  }`}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Focused Style Detail Strip */}
      <div
        className={`rounded-2xl px-4 py-3.5 sm:px-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
          isWinter
            ? "bg-white/80 border-slate-200/80"
            : "bg-[#141517]/60 border-white/[0.12] backdrop-blur-md"
        }`}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-xs font-black ${
                isWinter ? "text-slate-900" : "text-[#D4F06A]"
              }`}
            >
              {activeMeta.name}
            </span>
            <span
              className={`text-xs font-semibold ${
                isWinter ? "text-slate-700" : "text-white"
              }`}
            >
              · {activeMeta.tagline}
            </span>
          </div>
          <p
            className={`text-[11px] sm:text-xs mt-0.5 ${
              isWinter ? "text-slate-500" : "text-zinc-400"
            }`}
          >
            {activeMeta.sub}
          </p>
        </div>

        <button
          type="button"
          onClick={onStartCreate}
          className={`shrink-0 px-4 py-2 rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition ${
            isWinter
              ? "bg-slate-900 text-white hover:bg-slate-800"
              : "bg-white/10 text-white hover:bg-[#D4F06A] hover:text-[#111214] border border-white/15 hover:border-[#D4F06A]"
          }`}
        >
          <span>制作这款海报</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
}
