import { PlatformId, RawArtistEntry, RawTrackEntry } from "@/types/music";

/**
 * Parse bulk pasted lines into RawTrackEntry items.
 * Supports formats like:
 * - "周杰伦 - 晴天 86次"
 * - "晴天 - 周杰伦 204分钟"
 * - "Billie Eilish - BIRDS OF A FEATHER, 112"
 * - Tab-separated rows: "Title\tArtist\tPlays\tMinutes"
 */
const EXPLICIT_RANK_PREFIX =
  /^(?:(?:NO\.?|TOP\s*|#)(\d{1,2})[\.、\)\s]*|(\d{1,2})[\.、\)]\s*)/i;

function stripAndExtractRank(line: string, fallbackRank: number): { cleaned: string; rank: number } {
  const match = line.match(EXPLICIT_RANK_PREFIX);
  if (match) {
    const parsed = Number(match[1] || match[2]);
    const rest = line.slice(match[0].length).trim();
    if (rest && parsed >= 1 && parsed <= 99) {
      return { cleaned: rest, rank: parsed };
    }
  }
  return { cleaned: line.trim(), rank: fallbackRank };
}

export function parseBulkTextToTracks(
  rawText: string,
  platform: PlatformId
): RawTrackEntry[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results: RawTrackEntry[] = [];

  lines.forEach((line, index) => {
    const { cleaned, rank } = stripAndExtractRank(line, index + 1);
    if (!cleaned) return;

    let playCount: number | undefined;
    let totalMinutes: number | undefined;

    const minMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:分钟|分|(?:mins?|minutes?)\b)/i);
    if (minMatch) {
      totalMinutes = Math.round(Number(minMatch[1]));
    }

    const playMatch = cleaned.match(/(?:(\d+)\s*(?:次|遍|(?:plays?|streams?)\b)|[×x\*]\s*(\d+)\b)/i);
    if (playMatch) {
      playCount = Number(playMatch[1] || playMatch[2]);
    }

    let body = cleaned
      .replace(/(\d+(?:\.\d+)?)\s*(?:分钟|分|(?:mins?|minutes?)\b)/gi, "")
      .replace(/(?:(\d+)\s*(?:次|遍|(?:plays?|streams?)\b)|[×x\*]\s*(\d+)\b)/gi, "")
      .trim();

    if (!playCount && !totalMinutes) {
      const trailNum = body.match(/[\s,，\t]+(\d{1,5})$/);
      if (trailNum) {
        playCount = Number(trailNum[1]);
        body = body.slice(0, trailNum.index).trim();
      }
    }

    let title = "";
    let artist = "";

    if (body.includes("\t")) {
      const parts = body.split("\t").map((p) => p.trim()).filter(Boolean);
      title = parts[0] || "";
      artist = parts[1] || "未知歌手";
      if (!playCount && parts[2] && /^\d+$/.test(parts[2])) playCount = Number(parts[2]);
      if (!totalMinutes && parts[3] && /^\d+$/.test(parts[3])) totalMinutes = Number(parts[3]);
    } else if (body.includes(" - ") || body.includes(" — ") || body.includes(" – ")) {
      const parts = body.split(/\s+[-—–]\s+/);
      artist = parts[0]?.trim() || "未知歌手";
      title = parts.slice(1).join(" - ").trim() || artist;
    } else if (body.includes("-") && !body.startsWith("-")) {
      const parts = body.split("-");
      artist = parts[0]?.trim() || "未知歌手";
      title = parts.slice(1).join("-").trim() || artist;
    } else if (body.includes("/") || body.includes("|")) {
      const parts = body.split(/[\/|]/);
      title = parts[0]?.trim() || body;
      artist = parts[1]?.trim() || "未知歌手";
    } else {
      title = body;
      artist = "未知歌手";
    }

    if (!title) return;

    results.push({
      id: `manual-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
      platform,
      title,
      artist,
      playCount,
      totalMinutes,
      rank,
      source: "manual",
    });
  });

  return results;
}

/**
 * Parse bulk pasted lines into RawArtistEntry items.
 * Supports formats like:
 * - "周杰伦 3200分钟"
 * - "陈奕迅 480次"
 * - "1. Billie Eilish 1280分钟"
 * - "Taylor Swift, 350次"
 * - "米津玄师" (name only, uses line rank)
 */
export function parseBulkTextToArtists(
  rawText: string,
  platform: PlatformId
): RawArtistEntry[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results: RawArtistEntry[] = [];

  lines.forEach((line, index) => {
    const { cleaned, rank } = stripAndExtractRank(line, index + 1);
    if (!cleaned) return;

    let playCount: number | undefined;
    let totalMinutes: number | undefined;

    const hourMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:小时|(?:hrs?|hours?)\b)/i);
    if (hourMatch) {
      totalMinutes = Math.round(Number(hourMatch[1]) * 60);
    }

    const minMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:分钟|分|(?:mins?|minutes?)\b)/i);
    if (minMatch) {
      totalMinutes = Math.round(Number(minMatch[1]));
    }

    const playMatch = cleaned.match(/(?:(\d+)\s*(?:次|遍|(?:plays?|streams?)\b)|[×x\*]\s*(\d+)\b)/i);
    if (playMatch) {
      playCount = Number(playMatch[1] || playMatch[2]);
    }

    let body = cleaned
      .replace(/(\d+(?:\.\d+)?)\s*(?:小时|(?:hrs?|hours?)\b)/gi, "")
      .replace(/(\d+(?:\.\d+)?)\s*(?:分钟|分|(?:mins?|minutes?)\b)/gi, "")
      .replace(/(?:(\d+)\s*(?:次|遍|(?:plays?|streams?)\b)|[×x\*]\s*(\d+)\b)/gi, "")
      .trim();

    if (!playCount && !totalMinutes) {
      const trailNum = body.match(/[\s,，\t]+(\d{1,6})$/);
      if (trailNum) {
        totalMinutes = Number(trailNum[1]);
        body = body.slice(0, trailNum.index).trim();
      }
    }

    let name = body;
    if (body.includes("\t")) {
      const parts = body.split("\t").map((p) => p.trim()).filter(Boolean);
      name = parts[0] || "";
      if (!totalMinutes && parts[1] && /^\d+$/.test(parts[1])) totalMinutes = Number(parts[1]);
      if (!playCount && parts[2] && /^\d+$/.test(parts[2])) playCount = Number(parts[2]);
    }

    name = name.replace(/[,，;；\-—–]+$/, "").trim();
    if (!name) return;

    results.push({
      id: `manual-artist-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
      platform,
      name,
      playCount,
      totalMinutes,
      rank,
      source: "manual",
    });
  });

  return results;
}
