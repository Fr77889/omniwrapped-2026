import { PlatformId } from "@/types/music";

export type PosterStyle =
  | "editorial"
  | "receipt"
  | "vinyl"
  | "cassette"
  | "boarding";

export type PosterRatio = "xhs" | "story";

export interface PosterPlatformShare {
  platform: PlatformId;
  minutes: number;
  percentage: number;
}

export interface PosterBoardItem {
  id: string;
  primaryText: string;
  secondaryText?: string;
  totalMinutes: number;
  totalPlays: number;
  distinctPlatforms: PlatformId[];
  crossPlatformCount: number;
  isCustom?: boolean;
}

export interface PosterItemOverride {
  primaryText: string;
  secondaryText?: string;
  totalMinutes: number;
  totalPlays: number;
  distinctPlatforms: PlatformId[];
}

export type PosterDisplayLimit = 5 | 8 | 10;

export interface BoardCustomizationState {
  hiddenIds: string[];
  overrides: Record<string, PosterItemOverride>;
  customItems: PosterBoardItem[];
  displayLimit: PosterDisplayLimit;
  /** Optional manual item ordering (array of PosterBoardItem.id) */
  customOrder?: string[];
  /** When true, hides concrete listening minutes, hours, and play counts (showing only ranks & platforms) */
  hideStats?: boolean;
}

export const EMPTY_BOARD_CUSTOMIZATION: BoardCustomizationState = {
  hiddenIds: [],
  overrides: {},
  customItems: [],
  displayLimit: 10,
  hideStats: false,
};

export interface SharedPosterDataProps {
  mode: "tracks" | "artists";
  ratio: PosterRatio;
  userName: string;
  totalMinutes: number;
  totalHours: number;
  activePlatformCount: number;
  uniqueCount: number;
  platformBreakdown: PosterPlatformShare[];
  items: PosterBoardItem[];
  hideStats?: boolean;
}
