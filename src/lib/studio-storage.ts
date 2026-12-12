"use client";

import {
  ArtistMergeOptions,
  MergeOptions,
  PlatformId,
  PlatformSummary,
  RawArtistEntry,
  RawTrackEntry,
} from "@/types/music";
import { BoardCustomizationState } from "@/types/poster";

const STORAGE_KEY = "omniwrapped_studio_state_v1";

export type PersistedStudioStage = "import" | "poster" | "report";

export interface PersistedStudioState {
  version: 1;
  savedAt: number;
  userName: string;
  tracks: {
    summaries: Record<PlatformId, PlatformSummary>;
    rawTracks: RawTrackEntry[];
    mergeOptions: MergeOptions;
    customization: BoardCustomizationState;
    stage: PersistedStudioStage;
  };
  artists: {
    summaries: Record<PlatformId, PlatformSummary>;
    rawArtists: RawArtistEntry[];
    mergeOptions: ArtistMergeOptions;
    customization: BoardCustomizationState;
    stage: PersistedStudioStage;
  };
}

export function loadStudioState(): PersistedStudioState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedStudioState>;
    if (parsed?.version !== 1 || !parsed.tracks || !parsed.artists) {
      return null;
    }
    if (
      !Array.isArray(parsed.tracks.rawTracks) ||
      !Array.isArray(parsed.artists.rawArtists)
    ) {
      return null;
    }
    return parsed as PersistedStudioState;
  } catch {
    return null;
  }
}

export function saveStudioState(state: PersistedStudioState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage failures (e.g., private browsing mode or quota exceeded)
  }
}

export function clearStudioStateStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
