"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PLATFORMS, PLATFORM_ORDER, PlatformId } from "@/types/music";
import {
  BoardCustomizationState,
  EMPTY_BOARD_CUSTOMIZATION,
  PosterBoardItem,
  PosterDisplayLimit,
} from "@/types/poster";
import {
  ArrowUpDown,
  Check,
  Eye,
  EyeOff,
  Info,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";

interface ActiveDragState {
  dragId: string;
  startIndex: number;
  targetIndex: number;
  offsetY: number;
  rowStride: number;
}

interface DragSession {
  pointerId: number;
  dragId: string;
  startIndex: number;
  targetIndex: number;
  pointerStartY: number;
  lastClientY: number;
  startScrollTop: number;
  dragStartTop: number;
  dragHeight: number;
  rowStride: number;
  slotMetrics: Array<{ id: string; top: number; height: number }>;
  visibleIds: string[];
  allIds: string[];
}

interface BoardEditorModalProps {
  open: boolean;
  onClose: () => void;
  mode: "tracks" | "artists";
  isWinter?: boolean;
  /** Full pool of items (report items merged with overrides + custom items), ordered for display */
  allItems: PosterBoardItem[];
  /** Number of imported entries lacking explicit play count / minutes (e.g. Spotify rank-only cards) */
  rankOnlyCount?: number;
  customization: BoardCustomizationState;
  onChangeCustomization: (next: BoardCustomizationState) => void;
}

export function BoardEditorModal({
  open,
  onClose,
  mode,
  isWinter = false,
  allItems,
  rankOnlyCount = 0,
  customization,
  onChangeCustomization,
}: BoardEditorModalProps) {
  const isArtists = mode === "artists";
  const hiddenSet = new Set(customization.hiddenIds);

  // Add-custom inline form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newPrimary, setNewPrimary] = useState("");
  const [newSecondary, setNewSecondary] = useState("");
  const [newMinutes, setNewMinutes] = useState("");
  const [newPlays, setNewPlays] = useState("");
  const [newPlatforms, setNewPlatforms] = useState<PlatformId[]>(["netease"]);

  // Inline row edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrimary, setEditPrimary] = useState("");
  const [editSecondary, setEditSecondary] = useState("");
  const [editMinutes, setEditMinutes] = useState("");
  const [editPlays, setEditPlays] = useState("");
  const [editPlatforms, setEditPlatforms] = useState<PlatformId[]>(["netease"]);

  // Smooth touch & pointer drag-to-reorder state
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragSessionRef = useRef<DragSession | null>(null);
  const autoScrollRafRef = useRef<number | null>(null);
  const customizationRef = useRef(customization);
  const onChangeCustomizationRef = useRef(onChangeCustomization);
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);

  customizationRef.current = customization;
  onChangeCustomizationRef.current = onChangeCustomization;

  const isDragging = dragState !== null;

  useEffect(() => {
    if (!open) {
      dragSessionRef.current = null;
      setDragState(null);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!isDragging) return;

    const recalculateDrag = (clientY: number) => {
      const session = dragSessionRef.current;
      if (!session) return;

      const scrollEl = scrollContainerRef.current;
      const scrollDelta = scrollEl ? scrollEl.scrollTop - session.startScrollTop : 0;
      const rawOffsetY = clientY - session.pointerStartY + scrollDelta;

      const firstSlot = session.slotMetrics[0];
      const lastSlot = session.slotMetrics[session.slotMetrics.length - 1];
      const minOffset = firstSlot ? firstSlot.top - session.dragStartTop - 16 : -2000;
      const maxOffset = lastSlot
        ? lastSlot.top + lastSlot.height - (session.dragStartTop + session.dragHeight) + 16
        : 2000;
      const clampedOffsetY = Math.max(minOffset, Math.min(maxOffset, rawOffsetY));

      const liveCenterY =
        session.dragStartTop + session.dragHeight / 2 + (clientY - session.pointerStartY);

      const slotMid = (idx: number) =>
        session.slotMetrics[idx].top - scrollDelta + session.slotMetrics[idx].height / 2;

      let nextTarget = session.startIndex;
      while (
        nextTarget < session.slotMetrics.length - 1 &&
        liveCenterY > slotMid(nextTarget + 1)
      ) {
        nextTarget++;
      }
      while (nextTarget > 0 && liveCenterY < slotMid(nextTarget - 1)) {
        nextTarget--;
      }

      if (nextTarget !== session.targetIndex) {
        session.targetIndex = nextTarget;
        try {
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            navigator.vibrate(6);
          }
        } catch {
          // ignore unsupported haptics
        }
      }

      setDragState({
        dragId: session.dragId,
        startIndex: session.startIndex,
        targetIndex: nextTarget,
        offsetY: clampedOffsetY,
        rowStride: session.rowStride,
      });
    };

    const runAutoScroll = () => {
      const session = dragSessionRef.current;
      const scrollEl = scrollContainerRef.current;
      if (!session || !scrollEl) return;

      const rect = scrollEl.getBoundingClientRect();
      const edgeZone = 56;
      let delta = 0;

      if (session.lastClientY < rect.top + edgeZone && scrollEl.scrollTop > 0) {
        const ratio = Math.min(1, (rect.top + edgeZone - session.lastClientY) / edgeZone);
        delta = -Math.ceil(3 + ratio * 10);
      } else if (
        session.lastClientY > rect.bottom - edgeZone &&
        scrollEl.scrollTop < scrollEl.scrollHeight - scrollEl.clientHeight
      ) {
        const ratio = Math.min(1, (session.lastClientY - (rect.bottom - edgeZone)) / edgeZone);
        delta = Math.ceil(3 + ratio * 10);
      }

      if (delta !== 0) {
        scrollEl.scrollTop += delta;
        recalculateDrag(session.lastClientY);
      }

      autoScrollRafRef.current = window.requestAnimationFrame(runAutoScroll);
    };

    const finishDrag = () => {
      if (autoScrollRafRef.current !== null) {
        window.cancelAnimationFrame(autoScrollRafRef.current);
        autoScrollRafRef.current = null;
      }
      const session = dragSessionRef.current;
      dragSessionRef.current = null;

      if (session && session.targetIndex !== session.startIndex) {
        const nextVisibleIds = [...session.visibleIds];
        const [moved] = nextVisibleIds.splice(session.startIndex, 1);
        nextVisibleIds.splice(session.targetIndex, 0, moved);

        const visibleSet = new Set(session.visibleIds);
        let cursor = 0;
        const nextOrder = session.allIds.map((id) =>
          visibleSet.has(id) ? nextVisibleIds[cursor++] : id
        );

        onChangeCustomizationRef.current({
          ...customizationRef.current,
          customOrder: nextOrder,
        });
      }

      setDragState(null);
    };

    const onPointerMove = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;
      e.preventDefault();
      session.lastClientY = e.clientY;
      recalculateDrag(e.clientY);
    };

    const onPointerEnd = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;
      finishDrag();
    };

    const onTouchMovePreventScroll = (e: TouchEvent) => {
      if (dragSessionRef.current) {
        e.preventDefault();
      }
    };

    const onWindowBlur = () => {
      finishDrag();
    };

    autoScrollRafRef.current = window.requestAnimationFrame(runAutoScroll);
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerEnd);
    window.addEventListener("pointercancel", onPointerEnd);
    window.addEventListener("touchmove", onTouchMovePreventScroll, { passive: false });
    window.addEventListener("blur", onWindowBlur);

    return () => {
      if (autoScrollRafRef.current !== null) {
        window.cancelAnimationFrame(autoScrollRafRef.current);
        autoScrollRafRef.current = null;
      }
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      window.removeEventListener("touchmove", onTouchMovePreventScroll);
      window.removeEventListener("blur", onWindowBlur);
    };
  }, [isDragging]);

  if (!open || typeof document === "undefined") return null;

  const hasAnyCustomization =
    customization.hiddenIds.length > 0 ||
    Object.keys(customization.overrides).length > 0 ||
    customization.customItems.length > 0 ||
    (customization.customOrder?.length ?? 0) > 0 ||
    customization.displayLimit !== 10 ||
    Boolean(customization.hideStats);

  const visibleItems = allItems.filter((item) => !hiddenSet.has(item.id));
  const hiddenItems = allItems.filter((item) => hiddenSet.has(item.id));
  const shownOnPosterCount = Math.min(visibleItems.length, customization.displayLimit);

  const accentBgCls = isWinter
    ? "bg-slate-900 text-white hover:bg-slate-800"
    : isArtists
    ? "bg-[#A9ABFF] text-[#111214] hover:bg-[#bec0ff]"
    : "bg-[#D4F06A] text-[#111214] hover:bg-[#e1f887]";

  const accentTextCls = isWinter
    ? "text-sky-700"
    : isArtists
    ? "text-[#A9ABFF]"
    : "text-[#D4F06A]";

  const gripChipCls = isWinter
    ? "bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100 hover:border-sky-300"
    : isArtists
    ? "bg-[#A9ABFF]/14 border-[#A9ABFF]/35 text-[#A9ABFF] hover:bg-[#A9ABFF]/24 hover:border-[#A9ABFF]/55"
    : "bg-[#D4F06A]/14 border-[#D4F06A]/35 text-[#D4F06A] hover:bg-[#D4F06A]/24 hover:border-[#D4F06A]/55";

  const inputCls = isWinter
    ? "bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
    : "bg-black/40 border border-white/15 text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40";

  const togglePlatformInList = (
    list: PlatformId[],
    pid: PlatformId,
    setter: (next: PlatformId[]) => void
  ) => {
    if (list.includes(pid)) {
      if (list.length === 1) return; // keep at least 1 platform
      setter(list.filter((p) => p !== pid));
    } else {
      setter([...list, pid]);
    }
  };

  const handleToggleHide = (id: string) => {
    const exists = hiddenSet.has(id);
    const nextHidden = exists
      ? customization.hiddenIds.filter((h) => h !== id)
      : [...customization.hiddenIds, id];
    onChangeCustomization({
      ...customization,
      hiddenIds: nextHidden,
    });
  };

  const handleSetLimit = (limit: PosterDisplayLimit) => {
    onChangeCustomization({
      ...customization,
      displayLimit: limit,
    });
  };

  const handleToggleHideStats = () => {
    onChangeCustomization({
      ...customization,
      hideStats: !customization.hideStats,
    });
  };

  const handleMoveVisibleItem = (itemId: string, direction: "up" | "down") => {
    const visibleIds = visibleItems.map((v) => v.id);
    const vIdx = visibleIds.indexOf(itemId);
    if (vIdx === -1) return;
    const targetVIdx = direction === "up" ? vIdx - 1 : vIdx + 1;
    if (targetVIdx < 0 || targetVIdx >= visibleIds.length) return;

    const neighborId = visibleIds[targetVIdx];
    const nextOrder = allItems.map((i) => i.id);
    const posA = nextOrder.indexOf(itemId);
    const posB = nextOrder.indexOf(neighborId);
    if (posA === -1 || posB === -1) return;

    nextOrder[posA] = neighborId;
    nextOrder[posB] = itemId;

    onChangeCustomization({
      ...customization,
      customOrder: nextOrder,
    });
  };

  const handleStartDrag = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: PosterBoardItem,
    startIndex: number
  ) => {
    if (editingId !== null || visibleItems.length <= 1) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    const slotMetrics: Array<{ id: string; top: number; height: number }> = [];
    for (const v of visibleItems) {
      const el = rowRefs.current.get(v.id);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      slotMetrics.push({ id: v.id, top: rect.top, height: rect.height });
    }

    const dragMetric = slotMetrics[startIndex];
    if (!dragMetric) return;

    e.preventDefault();
    e.stopPropagation();

    const gap =
      slotMetrics.length > 1
        ? Math.max(0, Math.round(slotMetrics[1].top - (slotMetrics[0].top + slotMetrics[0].height)))
        : 6;
    const rowStride = dragMetric.height + gap;

    dragSessionRef.current = {
      pointerId: e.pointerId,
      dragId: item.id,
      startIndex,
      targetIndex: startIndex,
      pointerStartY: e.clientY,
      lastClientY: e.clientY,
      startScrollTop: scrollContainerRef.current?.scrollTop || 0,
      dragStartTop: dragMetric.top,
      dragHeight: dragMetric.height,
      rowStride,
      slotMetrics,
      visibleIds: visibleItems.map((v) => v.id),
      allIds: allItems.map((i) => i.id),
    };

    try {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(10);
      }
    } catch {
      // ignore unsupported haptics
    }

    setDragState({
      dragId: item.id,
      startIndex,
      targetIndex: startIndex,
      offsetY: 0,
      rowStride,
    });
  };

  const handleResetAll = () => {
    setEditingId(null);
    setShowAddForm(false);
    onChangeCustomization(EMPTY_BOARD_CUSTOMIZATION);
  };

  const startEditing = (item: PosterBoardItem) => {
    setShowAddForm(false);
    setEditingId(item.id);
    setEditPrimary(item.primaryText);
    setEditSecondary(item.secondaryText || "");
    setEditMinutes(String(item.totalMinutes));
    setEditPlays(String(item.totalPlays));
    setEditPlatforms(
      item.distinctPlatforms.length > 0 ? [...item.distinctPlatforms] : ["netease"]
    );
  };

  const saveEdit = (item: PosterBoardItem) => {
    const trimmedPrimary = editPrimary.trim();
    if (!trimmedPrimary) return;
    const parsedMinutes = Math.max(1, Math.round(Number(editMinutes) || item.totalMinutes || 1));
    const parsedPlays = Math.max(1, Math.round(Number(editPlays) || item.totalPlays || 1));
    const platforms: PlatformId[] =
      editPlatforms.length > 0 ? editPlatforms : ["netease"];

    if (item.isCustom) {
      onChangeCustomization({
        ...customization,
        customItems: customization.customItems.map((c) =>
          c.id === item.id
            ? {
                ...c,
                primaryText: trimmedPrimary,
                secondaryText: isArtists ? undefined : editSecondary.trim() || "未知歌手",
                totalMinutes: parsedMinutes,
                totalPlays: parsedPlays,
                distinctPlatforms: platforms,
                crossPlatformCount: platforms.length,
              }
            : c
        ),
      });
    } else {
      onChangeCustomization({
        ...customization,
        overrides: {
          ...customization.overrides,
          [item.id]: {
            primaryText: trimmedPrimary,
            secondaryText: isArtists ? undefined : editSecondary.trim() || "未知歌手",
            totalMinutes: parsedMinutes,
            totalPlays: parsedPlays,
            distinctPlatforms: platforms,
          },
        },
      });
    }
    setEditingId(null);
  };

  const handleDeleteCustom = (id: string) => {
    onChangeCustomization({
      ...customization,
      customItems: customization.customItems.filter((c) => c.id !== id),
      hiddenIds: customization.hiddenIds.filter((h) => h !== id),
      customOrder: customization.customOrder?.filter((oid) => oid !== id),
    });
    if (editingId === id) setEditingId(null);
  };

  const handleAddCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPrimary = newPrimary.trim();
    if (!trimmedPrimary) return;

    // Pick a smart default minute value so it naturally slots into the visible board if left blank
    const anchorIdx = Math.min(visibleItems.length, customization.displayLimit) - 1;
    const anchorMinutes =
      anchorIdx >= 0 ? visibleItems[anchorIdx].totalMinutes : isArtists ? 600 : 120;
    const parsedMinutes = newMinutes.trim()
      ? Math.max(1, Math.round(Number(newMinutes) || 1))
      : Math.max(10, anchorMinutes + 1);
    const parsedPlays = newPlays.trim()
      ? Math.max(1, Math.round(Number(newPlays) || 1))
      : Math.max(1, Math.round(parsedMinutes / 3.8));
    const platforms: PlatformId[] =
      newPlatforms.length > 0 ? newPlatforms : ["netease"];

    const created: PosterBoardItem = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      primaryText: trimmedPrimary,
      secondaryText: isArtists ? undefined : newSecondary.trim() || "未知歌手",
      totalMinutes: parsedMinutes,
      totalPlays: parsedPlays,
      distinctPlatforms: platforms,
      crossPlatformCount: platforms.length,
      isCustom: true,
    };

    const nextCustomOrder = customization.customOrder?.length
      ? (() => {
          const base = [...customization.customOrder];
          const insertAt = Math.min(base.length, Math.max(0, customization.displayLimit - 1));
          base.splice(insertAt, 0, created.id);
          return base;
        })()
      : undefined;

    onChangeCustomization({
      ...customization,
      customItems: [created, ...customization.customItems],
      ...(nextCustomOrder ? { customOrder: nextCustomOrder } : {}),
    });

    setNewPrimary("");
    setNewSecondary("");
    setNewMinutes("");
    setNewPlays("");
    setNewPlatforms(["netease"]);
    setShowAddForm(false);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[999] flex items-end sm:items-center justify-center sm:p-4 bg-black/82 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="board-editor-title"
        onClick={(e) => e.stopPropagation()}
        className={`w-full sm:max-w-lg max-h-[90dvh] rounded-t-3xl sm:rounded-3xl border flex flex-col overflow-hidden shadow-2xl ${
          isWinter
            ? "bg-white border-slate-200 text-slate-900"
            : "bg-[#151619] border-white/14 text-[#F2F3EE]"
        }`}
      >
        {/* HEADER */}
        <div
          className={`px-5 pt-4 pb-3.5 border-b flex items-start justify-between gap-3 shrink-0 ${
            isWinter ? "border-slate-200/80" : "border-white/10"
          }`}
        >
          <div className="min-w-0">
            <h2
              id="board-editor-title"
              className="text-base font-extrabold tracking-tight"
            >
              {isArtists ? "编辑歌手榜单" : "编辑歌曲榜单"}
            </h2>
            <p
              className={`text-[11px] mt-0.5 ${
                isWinter ? "text-slate-500" : "text-zinc-400"
              }`}
            >
              按住左侧拖动排序，或隐藏、修改与手动补充{isArtists ? "歌手" : "歌曲"}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {hasAnyCustomization && (
              <button
                type="button"
                onClick={handleResetAll}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-medium transition ${
                  isWinter
                    ? "bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900"
                    : "bg-white/[0.05] border-white/12 text-zinc-300 hover:text-white hover:bg-white/10"
                }`}
                title="恢复原始合并榜单"
              >
                <RotateCcw className="w-3 h-3" />
                重置
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭编辑"
              className={`p-1.5 rounded-full transition ${
                isWinter
                  ? "text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                  : "text-zinc-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* TOP BAR: TOP 5/8/10 LIMIT + ADD CUSTOM BUTTON */}
        <div
          className={`px-5 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 shrink-0 ${
            isWinter ? "bg-slate-50/70 border-slate-200/70" : "bg-white/[0.02] border-white/[0.08]"
          }`}
        >
          <div className="flex items-center gap-1.5">
            <span
              className={`text-[11px] font-medium ${
                isWinter ? "text-slate-500" : "text-zinc-400"
              }`}
            >
              展示数量
            </span>
            <div
              className={`inline-flex rounded-full p-0.5 border text-[11px] font-semibold ${
                isWinter
                  ? "bg-white border-slate-200"
                  : "bg-black/30 border-white/12"
              }`}
            >
              {([5, 8, 10] as PosterDisplayLimit[]).map((lim) => {
                const active = customization.displayLimit === lim;
                return (
                  <button
                    key={lim}
                    type="button"
                    onClick={() => handleSetLimit(lim)}
                    className={`px-2.5 py-0.5 rounded-full transition ${
                      active
                        ? accentBgCls
                        : isWinter
                        ? "text-slate-500 hover:text-slate-900"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    前 {lim}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setShowAddForm((prev) => !prev);
            }}
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold transition ${
              showAddForm
                ? isWinter
                  ? "bg-slate-200 text-slate-800"
                  : "bg-white/15 text-white"
                : accentBgCls
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            {isArtists ? "添加歌手" : "添加歌曲"}
          </button>
        </div>

        {/* BODY: PRIVACY TOGGLE + ADD FORM + EDITABLE LIST */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto overscroll-contain touch-pan-y px-4 sm:px-5 pt-3 pb-6 space-y-2.5"
        >
          {/* PRIVACY MODE TOGGLE: RANK-ONLY (HIDE MINUTES & PLAY COUNTS) */}
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(customization.hideStats)}
            onClick={handleToggleHideStats}
            className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition ${
              customization.hideStats
                ? isWinter
                  ? "bg-sky-50/75 border-sky-200"
                  : isArtists
                  ? "bg-[#A9ABFF]/10 border-[#A9ABFF]/35"
                  : "bg-[#D4F06A]/10 border-[#D4F06A]/35"
                : isWinter
                ? "bg-slate-50/85 border-slate-200/80 hover:border-slate-300"
                : "bg-white/[0.03] border-white/[0.1] hover:border-white/20"
            }`}
          >
            <div className="min-w-0">
              <div className="text-xs font-bold">仅展示排名（隐藏时长与次数）</div>
              <div
                className={`text-[10.5px] mt-0.5 truncate ${
                  isWinter ? "text-slate-500" : "text-zinc-400"
                }`}
              >
                隐藏总分钟、小时数及单条播放次数，仅保留榜单与平台占比
              </div>
            </div>
            <span
              className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                customization.hideStats
                  ? isWinter
                    ? "bg-slate-900 justify-end"
                    : isArtists
                    ? "bg-[#A9ABFF] justify-end"
                    : "bg-[#D4F06A] justify-end"
                  : isWinter
                  ? "bg-slate-300 justify-start"
                  : "bg-white/20 justify-start"
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full shadow-sm ${
                  customization.hideStats
                    ? isWinter
                      ? "bg-white"
                      : "bg-[#111214]"
                    : "bg-white"
                }`}
              />
            </span>
          </button>

          {/* COLLAPSIBLE ADD CUSTOM ITEM FORM */}
          {showAddForm && (
            <form
              onSubmit={handleAddCustomSubmit}
              className={`rounded-2xl border p-3.5 space-y-2.5 ${
                isWinter
                  ? "bg-sky-50/60 border-sky-200"
                  : "bg-white/[0.04] border-white/15"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">
                  {isArtists ? "添加自定义歌手" : "添加自定义歌曲"}
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className={`text-[11px] ${
                    isWinter ? "text-slate-500" : "text-zinc-400"
                  }`}
                >
                  收起
                </button>
              </div>

              <div className={isArtists ? "grid grid-cols-1 gap-2" : "grid grid-cols-2 gap-2"}>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newPrimary}
                  onChange={(e) => setNewPrimary(e.target.value)}
                  placeholder={isArtists ? "歌手 / 乐队名（必填）" : "歌曲名（必填）"}
                  className={`px-3 py-2 rounded-xl text-xs ${inputCls}`}
                />
                {!isArtists && (
                  <input
                    type="text"
                    value={newSecondary}
                    onChange={(e) => setNewSecondary(e.target.value)}
                    placeholder="歌手名"
                    className={`px-3 py-2 rounded-xl text-xs ${inputCls}`}
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={newMinutes}
                  onChange={(e) => setNewMinutes(e.target.value)}
                  placeholder="听歌分钟（留空自动排入）"
                  className={`px-3 py-2 rounded-xl text-xs tabular-nums ${inputCls}`}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={newPlays}
                  onChange={(e) => setNewPlays(e.target.value)}
                  placeholder="播放次数（可选）"
                  className={`px-3 py-2 rounded-xl text-xs tabular-nums ${inputCls}`}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {PLATFORM_ORDER.map((pid) => {
                    const selected = newPlatforms.includes(pid);
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() =>
                          togglePlatformInList(newPlatforms, pid, setNewPlatforms)
                        }
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10.5px] font-medium transition ${
                          selected
                            ? isWinter
                              ? "bg-slate-900 border-slate-900 text-white"
                              : "bg-white/15 border-white/40 text-white"
                            : isWinter
                            ? "bg-white border-slate-200 text-slate-500"
                            : "bg-black/25 border-white/10 text-zinc-500"
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: PLATFORMS[pid].color }}
                        />
                        {PLATFORMS[pid].shortName}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  className={`px-4 py-1.5 rounded-full text-xs font-extrabold transition ${accentBgCls}`}
                >
                  加入榜单
                </button>
              </div>
            </form>
          )}

          {/* RANK-ONLY SCREENSHOT INLINE NOTE */}
          {rankOnlyCount > 0 && (
            <div
              className={`rounded-2xl border px-3.5 py-2.5 flex items-start gap-2 text-[11px] leading-relaxed ${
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
                部分平台截图仅含名次、不含具体{isArtists ? "时长或" : ""}次数，可能造成个别
                {isArtists ? "歌手" : "歌曲"}排在候补或名次略有偏差，可直接在下方拖动调整或点右上角补充。
              </span>
            </div>
          )}

          {/* ITEMS LIST */}
          {allItems.length === 0 ? (
            <div
              className={`py-10 text-center text-xs ${
                isWinter ? "text-slate-400" : "text-zinc-500"
              }`}
            >
              暂无条目，可点击右上角「{isArtists ? "添加歌手" : "添加歌曲"}」手动写入。
            </div>
          ) : (
            <div className="px-3 sm:px-3.5 space-y-3">
              {visibleItems.length > 0 && (
                <div>
                  {visibleItems.length > 1 && (
                    <div className="flex items-center justify-between gap-2 px-0.5 mb-2 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${
                          isWinter ? "text-slate-700" : "text-zinc-200"
                        }`}
                      >
                        <span>按住</span>
                        <span
                          aria-hidden="true"
                          className={`inline-flex items-center justify-center w-5 h-5 rounded-md border ${gripChipCls}`}
                        >
                          <ArrowUpDown className="w-3 h-3" />
                        </span>
                        <span>上下拖动调整排名</span>
                      </span>
                      <span
                        className={`tabular-nums text-[10.5px] shrink-0 ${
                          isWinter ? "text-slate-400" : "text-zinc-500"
                        }`}
                      >
                        前 {customization.displayLimit} 上海报
                      </span>
                    </div>
                  )}

                  <div
                    className={`relative space-y-1.5 touch-pan-y ${
                      isDragging ? "select-none" : ""
                    }`}
                  >
                    {visibleItems.map((item, vIdx) => {
                      const isEditing = editingId === item.id;
                      const isBeingDragged = dragState?.dragId === item.id;

                      // Compute real-time live rank and smooth visual displacement during drag
                      let liveRank = vIdx + 1;
                      let shiftY = 0;

                      if (dragState) {
                        if (isBeingDragged) {
                          liveRank = dragState.targetIndex + 1;
                          shiftY = dragState.offsetY;
                        } else if (
                          dragState.startIndex < dragState.targetIndex &&
                          vIdx > dragState.startIndex &&
                          vIdx <= dragState.targetIndex
                        ) {
                          liveRank = vIdx;
                          shiftY = -dragState.rowStride;
                        } else if (
                          dragState.startIndex > dragState.targetIndex &&
                          vIdx >= dragState.targetIndex &&
                          vIdx < dragState.startIndex
                        ) {
                          liveRank = vIdx + 2;
                          shiftY = dragState.rowStride;
                        }
                      }

                      const isOnPoster = liveRank <= customization.displayLimit;

                      if (isEditing) {
                        return (
                          <div
                            key={item.id}
                            ref={(el) => {
                              if (el) rowRefs.current.set(item.id, el);
                              else rowRefs.current.delete(item.id);
                            }}
                            className={`rounded-2xl border p-3 space-y-2.5 ${
                              isWinter
                                ? "bg-slate-50 border-slate-300"
                                : "bg-white/[0.06] border-white/25"
                            }`}
                          >
                            <div
                              className={
                                isArtists ? "grid grid-cols-1 gap-2" : "grid grid-cols-2 gap-2"
                              }
                            >
                              <input
                                type="text"
                                value={editPrimary}
                                onChange={(e) => setEditPrimary(e.target.value)}
                                placeholder={isArtists ? "歌手名" : "歌曲名"}
                                className={`px-2.5 py-1.5 rounded-lg text-xs ${inputCls}`}
                              />
                              {!isArtists && (
                                <input
                                  type="text"
                                  value={editSecondary}
                                  onChange={(e) => setEditSecondary(e.target.value)}
                                  placeholder="歌手名"
                                  className={`px-2.5 py-1.5 rounded-lg text-xs ${inputCls}`}
                                />
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label
                                  className={`block text-[10px] mb-0.5 ${
                                    isWinter ? "text-slate-500" : "text-zinc-400"
                                  }`}
                                >
                                  分钟数
                                </label>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min={1}
                                  value={editMinutes}
                                  onChange={(e) => setEditMinutes(e.target.value)}
                                  className={`w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums ${inputCls}`}
                                />
                              </div>
                              <div>
                                <label
                                  className={`block text-[10px] mb-0.5 ${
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
                                  className={`w-full px-2.5 py-1.5 rounded-lg text-xs tabular-nums ${inputCls}`}
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1">
                                {PLATFORM_ORDER.map((pid) => {
                                  const selected = editPlatforms.includes(pid);
                                  return (
                                    <button
                                      key={pid}
                                      type="button"
                                      onClick={() =>
                                        togglePlatformInList(
                                          editPlatforms,
                                          pid,
                                          setEditPlatforms
                                        )
                                      }
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-medium transition ${
                                        selected
                                          ? isWinter
                                            ? "bg-slate-900 border-slate-900 text-white"
                                            : "bg-white/15 border-white/40 text-white"
                                          : isWinter
                                          ? "bg-white border-slate-200 text-slate-400"
                                          : "bg-black/25 border-white/10 text-zinc-500"
                                      }`}
                                    >
                                      <span
                                        className="w-1.5 h-1.5 rounded-full"
                                        style={{ backgroundColor: PLATFORMS[pid].color }}
                                      />
                                      {PLATFORMS[pid].shortName}
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => saveEdit(item)}
                                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold transition ${accentBgCls}`}
                                >
                                  <Check className="w-3 h-3" />
                                  保存
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className={`px-2.5 py-1 rounded-full text-[11px] border transition ${
                                    isWinter
                                      ? "bg-white border-slate-200 text-slate-600"
                                      : "bg-white/5 border-white/10 text-zinc-400"
                                  }`}
                                >
                                  取消
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      const rowDragStyle: React.CSSProperties | undefined = dragState
                        ? isBeingDragged
                          ? {
                              transform: `translate3d(0, ${shiftY}px, 0) scale(1.025)`,
                              zIndex: 40,
                              position: "relative",
                              willChange: "transform",
                            }
                          : {
                              transform: `translate3d(0, ${shiftY}px, 0)`,
                              transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
                              willChange: "transform",
                              pointerEvents: "none",
                            }
                        : undefined;

                      return (
                        <div
                          key={item.id}
                          ref={(el) => {
                            if (el) rowRefs.current.set(item.id, el);
                            else rowRefs.current.delete(item.id);
                          }}
                          style={rowDragStyle}
                          className={`rounded-xl border px-2.5 py-2 flex items-center justify-between gap-2 ${
                            isBeingDragged
                              ? isWinter
                                ? "bg-white border-slate-900 shadow-[0_14px_34px_-8px_rgba(15,23,42,0.28)]"
                                : isArtists
                                ? "bg-[#20222A] border-[#A9ABFF] shadow-[0_16px_38px_-6px_rgba(0,0,0,0.68)]"
                                : "bg-[#1E211C] border-[#D4F06A] shadow-[0_16px_38px_-6px_rgba(0,0,0,0.68)]"
                              : isOnPoster
                              ? isWinter
                                ? "bg-white border-slate-200"
                                : "bg-white/[0.04] border-white/[0.1]"
                              : isWinter
                              ? "bg-slate-50/50 border-slate-200/70 opacity-75"
                              : "bg-white/[0.02] border-white/[0.06] opacity-75"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0 flex-1 touch-pan-y">
                            {/* Dedicated compact drag handle (only this small grip hijacks touch; side gutters & row body scroll freely) */}
                            {visibleItems.length > 1 && (
                              <button
                                type="button"
                                onPointerDown={(e) => handleStartDrag(e, item, vIdx)}
                                onKeyDown={(e) => {
                                  if (e.key === "ArrowUp") {
                                    e.preventDefault();
                                    handleMoveVisibleItem(item.id, "up");
                                  } else if (e.key === "ArrowDown") {
                                    e.preventDefault();
                                    handleMoveVisibleItem(item.id, "down");
                                  }
                                }}
                                disabled={editingId !== null}
                                aria-label={`拖动调整 ${item.primaryText} 的排名，当前第 ${liveRank} 名`}
                                title="按住上下拖动调整排名"
                                className={`touch-none select-none w-7 h-7 rounded-lg border inline-flex items-center justify-center shrink-0 transition ${
                                  editingId === null
                                    ? isBeingDragged
                                      ? `cursor-grabbing border-transparent ${accentBgCls}`
                                      : `cursor-grab active:cursor-grabbing ${gripChipCls}`
                                    : "cursor-default opacity-35 border-transparent"
                                }`}
                              >
                                <ArrowUpDown className="w-3.5 h-3.5 shrink-0" />
                              </button>
                            )}

                            {/* Live rank badge (scrollable, not part of drag grip) */}
                            <span
                              className={`w-6 text-center text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                                liveRank === 1
                                  ? accentTextCls
                                  : isOnPoster
                                  ? isWinter
                                    ? "text-slate-700"
                                    : "text-zinc-200"
                                  : isWinter
                                  ? "text-slate-400"
                                  : "text-zinc-500"
                              }`}
                            >
                              #{liveRank}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-xs font-bold truncate">
                                  {item.primaryText}
                                </span>
                                {item.isCustom && (
                                  <span
                                    className={`px-1.5 py-[0.5px] rounded text-[9px] font-semibold shrink-0 ${
                                      isWinter
                                        ? "bg-sky-100 text-sky-700"
                                        : "bg-white/10 text-zinc-300"
                                    }`}
                                  >
                                    自定义
                                  </span>
                                )}
                                {!isOnPoster && (
                                  <span
                                    className={`px-1.5 py-[0.5px] rounded text-[9px] font-medium shrink-0 ${
                                      isWinter
                                        ? "bg-slate-200/70 text-slate-500"
                                        : "bg-white/[0.06] text-zinc-400"
                                    }`}
                                  >
                                    候补
                                  </span>
                                )}
                              </div>

                              <div
                                className={`mt-0.5 flex items-center gap-1.5 text-[10.5px] tabular-nums ${
                                  isWinter ? "text-slate-500" : "text-zinc-400"
                                }`}
                              >
                                {item.secondaryText && (
                                  <span className="truncate max-w-[110px]">
                                    {item.secondaryText}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-0.5 shrink-0">
                                  {item.distinctPlatforms.map((pid) => (
                                    <span
                                      key={pid}
                                      className="w-1.5 h-1.5 rounded-full inline-block"
                                      style={{ backgroundColor: PLATFORMS[pid].color }}
                                    />
                                  ))}
                                </span>
                                <span className="shrink-0">
                                  {item.totalMinutes.toLocaleString()}分 · {item.totalPlays}次
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Row Actions: Edit / Hide / Delete (custom) */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditing(item)}
                              title="修改名称、时长或平台"
                              className={`p-1.5 rounded-lg border text-xs transition ${
                                isWinter
                                  ? "bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-400"
                                  : "bg-white/[0.04] border-white/10 text-zinc-300 hover:text-white hover:border-white/30"
                              }`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleHide(item.id)}
                              title="从海报隐藏"
                              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium transition ${
                                isWinter
                                  ? "bg-white border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-300"
                                  : "bg-white/[0.04] border-white/10 text-zinc-300 hover:text-rose-300 hover:border-rose-400/40"
                              }`}
                            >
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>隐藏</span>
                            </button>

                            {item.isCustom && (
                              <button
                                type="button"
                                onClick={() => handleDeleteCustom(item.id)}
                                title="删除此自定义条目"
                                className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-500 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* HIDDEN ITEMS SECTION (separated so dragging visible items stays contiguous & smooth) */}
              {hiddenItems.length > 0 && (
                <div className="pt-1">
                  <div
                    className={`px-1 mb-1.5 text-[10.5px] font-medium ${
                      isWinter ? "text-slate-400" : "text-zinc-500"
                    }`}
                  >
                    已隐藏（{hiddenItems.length}）
                  </div>
                  <div className="space-y-1.5">
                    {hiddenItems.map((item) => (
                      <div
                        key={item.id}
                        className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2.5 transition ${
                          isWinter
                            ? "bg-slate-50/70 border-slate-200/60 opacity-60"
                            : "bg-white/[0.015] border-white/[0.05] opacity-55"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span
                            className={`w-8 text-center text-[11px] font-mono font-bold shrink-0 ${
                              isWinter ? "text-slate-400" : "text-zinc-500"
                            }`}
                          >
                            隐藏
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="text-xs font-bold truncate line-through">
                                {item.primaryText}
                              </span>
                            </div>
                            <div
                              className={`mt-0.5 flex items-center gap-1.5 text-[10.5px] tabular-nums ${
                                isWinter ? "text-slate-500" : "text-zinc-400"
                              }`}
                            >
                              {item.secondaryText && (
                                <span className="truncate max-w-[110px]">
                                  {item.secondaryText}
                                </span>
                              )}
                              <span className="shrink-0">
                                {item.totalMinutes.toLocaleString()}分 · {item.totalPlays}次
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleHide(item.id)}
                            title="恢复展示"
                            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium transition ${
                              isWinter
                                ? "bg-slate-900 border-slate-900 text-white"
                                : "bg-white/15 border-white/30 text-white"
                            }`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>恢复</span>
                          </button>

                          {item.isCustom && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustom(item.id)}
                              title="删除此自定义条目"
                              className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-500 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div
          className={`px-5 py-3.5 pb-[max(0.9rem,env(safe-area-inset-bottom))] border-t flex items-center justify-between gap-3 shrink-0 ${
            isWinter ? "border-slate-200/80 bg-slate-50/70" : "border-white/10 bg-black/25"
          }`}
        >
          <div
            className={`text-[11px] tabular-nums ${
              isWinter ? "text-slate-600" : "text-zinc-400"
            }`}
          >
            海报展示 <span className="font-bold">{shownOnPosterCount}</span>{" "}
            {isArtists ? "位" : "首"}
            {customization.hiddenIds.length > 0 && (
              <span className="ml-1.5 opacity-80">
                · 已隐藏 {customization.hiddenIds.length} 项
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`px-5 py-2 rounded-full text-xs font-extrabold transition ${accentBgCls}`}
          >
            完成并查看海报
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
