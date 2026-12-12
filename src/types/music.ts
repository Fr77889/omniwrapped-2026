export type PlatformId = "netease" | "qq" | "spotify" | "apple";

export interface PlatformMeta {
  id: PlatformId;
  name: string;
  shortName: string;
  enName: string;
  color: string;
  bgTint: string;
  borderTint: string;
  badgeClass: string;
  reportName: string;
}

export const PLATFORMS: Record<PlatformId, PlatformMeta> = {
  netease: {
    id: "netease",
    name: "网易云音乐",
    shortName: "网易云",
    enName: "NetEase Cloud",
    color: "#E60026",
    bgTint: "rgba(230, 0, 38, 0.14)",
    borderTint: "rgba(230, 0, 38, 0.4)",
    badgeClass: "bg-[#E60026]/15 text-[#FF5C77] border-[#E60026]/35",
    reportName: "年度听歌报告",
  },
  qq: {
    id: "qq",
    name: "QQ音乐",
    shortName: "QQ音乐",
    enName: "QQ Music",
    color: "#00B894",
    bgTint: "rgba(0, 184, 148, 0.14)",
    borderTint: "rgba(0, 184, 148, 0.4)",
    badgeClass: "bg-[#00B894]/15 text-[#3CE0BF] border-[#00B894]/35",
    reportName: "年度听歌报告",
  },
  spotify: {
    id: "spotify",
    name: "Spotify",
    shortName: "Spotify",
    enName: "Spotify",
    color: "#2EE86C",
    bgTint: "rgba(46, 232, 108, 0.14)",
    borderTint: "rgba(46, 232, 108, 0.4)",
    badgeClass: "bg-[#2EE86C]/15 text-[#66F293] border-[#2EE86C]/35",
    reportName: "Spotify Wrapped",
  },
  apple: {
    id: "apple",
    name: "Apple Music",
    shortName: "Apple",
    enName: "Apple Music",
    color: "#FF477E",
    bgTint: "rgba(255, 71, 126, 0.14)",
    borderTint: "rgba(255, 71, 126, 0.42)",
    badgeClass: "bg-[#FF477E]/15 text-[#FF7AA2] border-[#FF477E]/35",
    reportName: "Apple Music Replay",
  },
};

export const PLATFORM_ORDER: PlatformId[] = ["netease", "qq", "spotify", "apple"];

export type EntrySource = "screenshot" | "manual" | "demo";

export type StudioBoardMode = "tracks" | "artists";

export type RankWeightMode = "low" | "balanced" | "high";

export type RankCalibrationSource =
  | "same-platform"
  | "platform-total"
  | "cross-platform"
  | "default";

export interface PlatformSummary {
  platform: PlatformId;
  enabled: boolean;
  totalMinutes: number;
  listeningDays?: number;
  topGenre?: string;
  sourceNote?: string;
}

export interface RawTrackEntry {
  id: string;
  platform: PlatformId;
  title: string;
  artist: string;
  album?: string;
  playCount?: number;
  totalMinutes?: number;
  /** Standard single-play track length in seconds, defaults to 230s (~3m50s) when unknown */
  trackDurationSec?: number;
  rank?: number;
  isrc?: string;
  source: EntrySource;
  /** Post-OCR automatic proofreading metadata */
  autoCorrected?: boolean;
  originalOcrTitle?: string;
  originalOcrArtist?: string;
  proofreadNote?: string;
}

export interface MergeOptions {
  mergeLiveVersions: boolean;
  mergeRemixes: boolean;
  /** Multiplier applied when converting playCount * duration into listening minutes (default 0.92) */
  completionRate: number;
  /** Weight preset for rank-only screenshots lacking explicit plays/minutes (default "balanced") */
  rankWeightMode?: RankWeightMode;
  /** Optional map of normalized rawKey -> canonical group key (populated by AI dedupe or manual merge) */
  manualGroupOverrides: Record<string, string>;
}

export interface TrackPlatformContribution {
  rawId: string;
  platform: PlatformId;
  rawTitle: string;
  rawArtist: string;
  playCount: number;
  minutes: number;
  isEstimatedMinutes: boolean;
  /** True when entry had neither explicit minutes nor plays and was calibrated from rank */
  isRankEstimated?: boolean;
  sourceRank?: number;
  rankCalibrationSource?: RankCalibrationSource;
  source: EntrySource;
}

export interface MergedTrack {
  id: string;
  groupKey: string;
  displayTitle: string;
  displayArtist: string;
  totalMinutes: number;
  totalPlays: number;
  isEstimatedMinutes: boolean;
  hasRankEstimated?: boolean;
  contributions: TrackPlatformContribution[];
  distinctPlatforms: PlatformId[];
  crossPlatformCount: number;
  matchReason: string;
}

export interface PlatformBreakdownItem {
  platform: PlatformId;
  minutes: number;
  percentage: number;
  trackCount: number;
  totalPlays: number;
  topArtist?: string;
  topTrack?: string;
  topGenre?: string;
}

export interface UnifiedReport {
  totalMinutes: number;
  totalHours: number;
  equivalentDays: number;
  activePlatformCount: number;
  platformBreakdown: PlatformBreakdownItem[];
  mergedTracks: MergedTrack[];
  rawTrackCount: number;
  uniqueTrackCount: number;
  duplicateGroupsMerged: number;
  crossPlatformTrackCount: number;
  rankOnlyEntryCount: number;
}

export interface RawArtistEntry {
  id: string;
  platform: PlatformId;
  name: string;
  playCount?: number;
  totalMinutes?: number;
  rank?: number;
  source: EntrySource;
  autoCorrected?: boolean;
  originalOcrName?: string;
  proofreadNote?: string;
}

export interface ArtistMergeOptions {
  completionRate: number;
  /** Weight preset for rank-only screenshots lacking explicit plays/minutes (default "balanced") */
  rankWeightMode?: RankWeightMode;
  /** Optional map of rawId or normalized key -> canonical group key */
  manualGroupOverrides: Record<string, string>;
}

export interface ArtistPlatformContribution {
  rawId: string;
  platform: PlatformId;
  rawName: string;
  playCount: number;
  minutes: number;
  isEstimatedMinutes: boolean;
  /** True when entry had neither explicit minutes nor plays and was calibrated from rank */
  isRankEstimated?: boolean;
  sourceRank?: number;
  rankCalibrationSource?: RankCalibrationSource;
  source: EntrySource;
}

export interface MergedArtistEntry {
  id: string;
  groupKey: string;
  displayName: string;
  totalMinutes: number;
  totalPlays: number;
  isEstimatedMinutes: boolean;
  hasRankEstimated?: boolean;
  contributions: ArtistPlatformContribution[];
  distinctPlatforms: PlatformId[];
  crossPlatformCount: number;
  matchReason: string;
}

export interface UnifiedArtistReport {
  totalMinutes: number;
  totalHours: number;
  equivalentDays: number;
  activePlatformCount: number;
  platformBreakdown: PlatformBreakdownItem[];
  mergedArtists: MergedArtistEntry[];
  rawArtistCount: number;
  uniqueArtistCount: number;
  duplicateGroupsMerged: number;
  crossPlatformArtistCount: number;
  rankOnlyEntryCount: number;
}
