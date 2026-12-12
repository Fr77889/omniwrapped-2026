import * as OpenCC from "opencc-js";
import {
  ArtistMergeOptions,
  ArtistPlatformContribution,
  MergedArtistEntry,
  MergedTrack,
  MergeOptions,
  PLATFORM_ORDER,
  PlatformBreakdownItem,
  PlatformId,
  PlatformSummary,
  RankCalibrationSource,
  RankWeightMode,
  RawArtistEntry,
  RawTrackEntry,
  TrackPlatformContribution,
  UnifiedArtistReport,
  UnifiedReport,
} from "@/types/music";

// Traditional Chinese (TW/HK) -> Simplified Chinese converter
let t2sConverter: ((text: string) => string) | null = null;
function toSimplified(input: string): string {
  try {
    if (!t2sConverter) {
      t2sConverter = OpenCC.Converter({ from: "t", to: "cn" });
    }
    return t2sConverter(input);
  } catch {
    return input;
  }
}

/**
 * Curated cross-language artist alias table (English / Romanized / Nickname / Traditional -> Canonical Simplified or Standard Name)
 */
const ARTIST_ALIAS_MAP: Record<string, string> = {
  // Mandopop / Cantopop
  "jay chou": "周杰伦",
  "周杰倫": "周杰伦",
  "eason chan": "陈奕迅",
  "陳奕迅": "陈奕迅",
  "jj lin": "林俊杰",
  "林俊傑": "林俊杰",
  "gem": "邓紫棋",
  "g.e.m.": "邓紫棋",
  "g.e.m. 邓紫棋": "邓紫棋",
  "g.e.m. 鄧紫棋": "邓紫棋",
  "鄧紫棋": "邓紫棋",
  "mayday": "五月天",
  "faye wong": "王菲",
  "leslie cheung": "张国荣",
  "張國榮": "张国荣",
  "jacky cheung": "张学友",
  "張學友": "张学友",
  "david tao": "陶喆",
  "khalil fong": "方大同",
  "wakin chau": "周华健",
  "ronghao li": "李荣浩",
  "李榮浩": "李荣浩",
  "joker xue": "薛之谦",
  "薛之謙": "薛之谦",
  "eric chou": "周兴哲",
  "周興哲": "周兴哲",
  "a-mei": "张惠妹",
  "张惠妹": "张惠妹",
  "jolin tsai": "蔡依林",
  "hebe tien": "田馥甄",
  "yoga lin": "林宥嘉",
  "sodagreen": "苏打绿",
  "蘇打綠": "苏打绿",
  "no party for cao dong": "草东没有派对",
  "草東沒有派對": "草东没有派对",
  "omnipotent youth society": "万能青年旅店",
  "萬能青年旅店": "万能青年旅店",
  "sunset rollercoaster": "落日飞车",
  "落日飛車": "落日飞车",
  "deca joins": "deca joins",
  "accusefive": "告五人",
  "wu bai": "伍佰",
  "wu bai & china blue": "伍佰",
  "伍佰 & china blue": "伍佰",
  "mao buyi": "毛不易",
  "zhou shen": "周深",
  "silence wang": "汪苏泷",
  "汪蘇瀧": "汪苏泷",
  "lala hsu": "徐佳莹",
  "徐佳瑩": "徐佳莹",
  "crowd lu": "卢广仲",
  "盧廣仲": "卢广仲",
  "cheer chen": "陈绮贞",
  "陳綺貞": "陈绮贞",
  "pu shu": "朴树",
  "朴樹": "朴树",
  "xu wei": "许巍",
  "許巍": "许巍",
  "hua chenyu": "华晨宇",
  "華晨宇": "华晨宇",
  // J-Pop / Anime
  "kenshi yonezu": "米津玄师",
  "米津玄師": "米津玄师",
  "hachi": "米津玄师",
  "yoasobi": "YOASOBI",
  "aimyon": "爱缪",
  "あいみょん": "爱缪",
  "official hige dandism": "Official髭男dism",
  "official髭男dism": "Official髭男dism",
  "king gnu": "King Gnu",
  "radwimps": "RADWIMPS",
  "yorushika": "ヨルシカ",
  "ヨルシカ": "ヨルシカ",
  "zutomayo": "ずっと真夜中でいいのに。",
  "vaundy": "Vaundy",
  "fujii kaze": "藤井风",
  "藤井 風": "藤井风",
  "藤井风": "藤井风",
  "utada hikaru": "宇多田光",
  "hikaru utada": "宇多田光",
  "lisa": "LiSA",
  "ado": "Ado",
  "mrs. green apple": "Mrs. GREEN APPLE",
  "back number": "back number",
  "one ok rock": "ONE OK ROCK",
  "ryuichi sakamoto": "坂本龙一",
  "坂本龍一": "坂本龙一",
  "joe hisaishi": "久石让",
  "久石讓": "久石让",
  // Western / Global
  "泰勒·斯威夫特": "Taylor Swift",
  "泰勒斯威夫特": "Taylor Swift",
  "霉霉": "Taylor Swift",
  "taylor swift": "Taylor Swift",
  "billie eilish": "Billie Eilish",
  "碧梨": "Billie Eilish",
  "the weeknd": "The Weeknd",
  "盆栽哥": "The Weeknd",
  "lana del rey": "Lana Del Rey",
  "打雷姐": "Lana Del Rey",
  "charlie puth": "Charlie Puth",
  "断眉": "Charlie Puth",
  "ed sheeran": "Ed Sheeran",
  "黄老板": "Ed Sheeran",
  "bruno mars": "Bruno Mars",
  "火星哥": "Bruno Mars",
  "coldplay": "Coldplay",
  "酷玩乐队": "Coldplay",
  "radiohead": "Radiohead",
  "电台司令": "Radiohead",
  "linkin park": "Linkin Park",
  "林肯公园": "Linkin Park",
  "kendrick lamar": "Kendrick Lamar",
  "frank ocean": "Frank Ocean",
  "法海": "Frank Ocean",
  "sabrina carpenter": "Sabrina Carpenter",
  "chappell roan": "Chappell Roan",
  "charli xcx": "Charli xcx",
  "lady gaga": "Lady Gaga",
  "adele": "Adele",
  "阿黛尔": "Adele",
  "justin bieber": "Justin Bieber",
  "ariana grande": "Ariana Grande",
  "a妹": "Ariana Grande",
  "dua lipa": "Dua Lipa",
  "啪姐": "Dua Lipa",
  "post malone": "Post Malone",
  "drake": "Drake",
  "kanye west": "Kanye West",
  "ye": "Kanye West",
  "iu": "IU",
  "아이유": "IU",
  "newjeans": "NewJeans",
  "aespa": "aespa",
  "blackpink": "BLACKPINK",
  "bts": "BTS",
  "防弹少年团": "BTS",
  "g-dragon": "G-DRAGON",
  "权志龙": "G-DRAGON",
};

const DEFAULT_TRACK_DURATION_SEC = 232; // ~3m 52s

type CalibrationKind = "tracks" | "artists";

function clampNum(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function rankDecay(rank: number, kind: CalibrationKind): number {
  const safeRank = Math.max(1, rank);
  const alpha = kind === "artists" ? 0.58 : 0.48;
  return 1 / Math.pow(safeRank, alpha);
}

function priorTop1Share(summaryTotal: number, kind: CalibrationKind): number {
  const safeTotal = Math.max(summaryTotal, 1500);
  if (kind === "artists") {
    return clampNum(0.115 * Math.pow(15000 / safeTotal, 0.14), 0.075, 0.19);
  }
  return clampNum(0.022 * Math.pow(15000 / safeTotal, 0.22), 0.011, 0.048);
}

function resolveExplicitStats(
  totalMinutes: number | undefined,
  playCount: number | undefined,
  durationSec: number,
  completionRate: number
): {
  hasExplicitStats: boolean;
  playCount: number;
  minutes: number;
  isEstimatedMinutes: boolean;
} {
  if (totalMinutes && totalMinutes > 0 && playCount && playCount > 0) {
    return {
      hasExplicitStats: true,
      playCount: Math.round(playCount),
      minutes: Math.round(totalMinutes),
      isEstimatedMinutes: false,
    };
  }

  if (totalMinutes && totalMinutes > 0) {
    const estPlays = Math.max(
      1,
      Math.round((totalMinutes * 60) / (durationSec * completionRate))
    );
    return {
      hasExplicitStats: true,
      playCount: estPlays,
      minutes: Math.round(totalMinutes),
      isEstimatedMinutes: false,
    };
  }

  if (playCount && playCount > 0) {
    const estMinutes = Math.max(
      1,
      Math.round((playCount * durationSec * completionRate) / 60)
    );
    return {
      hasExplicitStats: true,
      playCount: Math.round(playCount),
      minutes: estMinutes,
      isEstimatedMinutes: true,
    };
  }

  return {
    hasExplicitStats: false,
    playCount: 0,
    minutes: 0,
    isEstimatedMinutes: true,
  };
}

interface CalibratedEntryInput<T> {
  rawId: string;
  entry: T;
  platform: PlatformId;
  groupKey: string;
  explicitRank?: number;
  durationSec: number;
  hasExplicitStats: boolean;
  explicitPlays: number;
  explicitMinutes: number;
  isEstimatedFromPlays: boolean;
}

interface CalibratedResolvedItem<T> {
  rawId: string;
  entry: T;
  platform: PlatformId;
  groupKey: string;
  playCount: number;
  minutes: number;
  isEstimatedMinutes: boolean;
  isRankEstimated: boolean;
  sourceRank?: number;
  rankCalibrationSource?: RankCalibrationSource;
}

/**
 * Deduplicates overlapping rank-only entries on the same platform (e.g., uploading both
 * a #1 highlight card with minutes AND a Top 5 summary card without minutes) and calibrates
 * rank-only entries using a 4-tier adaptive anchor hierarchy:
 *   Tier 1: Same-platform measured entries (with monotonicity guard)
 *   Tier 2: Same-platform reported annual totalMinutes (blended with user's concentration ratio + budget cap)
 *   Tier 3: Cross-platform peer Rank-1 scale (median of other platforms with real data)
 *   Tier 4: Neutral baseline when all platforms are rank-only with no reported totals
 */
function deduplicateAndCalibrateEntries<T>(
  items: CalibratedEntryInput<T>[],
  summaries: Record<PlatformId, PlatformSummary>,
  kind: CalibrationKind,
  completionRate: number,
  rankWeightMode: RankWeightMode = "balanced"
): CalibratedResolvedItem<T>[] {
  // 1. Deduplicate same-platform overlap per (platform, groupKey)
  const perPlatformGroup = new Map<string, CalibratedEntryInput<T>[]>();
  const orderedGroupKeys: string[] = [];

  for (const item of items) {
    const k = `${item.platform}::${item.groupKey}`;
    let list = perPlatformGroup.get(k);
    if (!list) {
      list = [];
      perPlatformGroup.set(k, list);
      orderedGroupKeys.push(k);
    }
    list.push(item);
  }

  const deduped: CalibratedEntryInput<T>[] = [];
  for (const k of orderedGroupKeys) {
    const group = perPlatformGroup.get(k) || [];
    const measured = group.filter((g) => g.hasExplicitStats);
    const rankOnly = group.filter((g) => !g.hasExplicitStats);

    if (measured.length > 0) {
      // Absorb redundant rank-only duplicates on the same platform, preserving best explicit rank
      const bestRankCandidates = group
        .map((g) => g.explicitRank)
        .filter((r): r is number => typeof r === "number" && r > 0);
      const bestRank =
        bestRankCandidates.length > 0 ? Math.min(...bestRankCandidates) : undefined;

      measured.forEach((m, idx) => {
        deduped.push(
          idx === 0 && bestRank && (!m.explicitRank || bestRank < m.explicitRank)
            ? { ...m, explicitRank: bestRank }
            : m
        );
      });
    } else if (rankOnly.length > 0) {
      // Multiple rank-only copies of the same item on the same platform -> keep best rank
      let best = rankOnly[0];
      for (let i = 1; i < rankOnly.length; i++) {
        const cur = rankOnly[i];
        if (
          cur.explicitRank &&
          cur.explicitRank > 0 &&
          (!best.explicitRank || cur.explicitRank < best.explicitRank)
        ) {
          best = cur;
        }
      }
      deduped.push(best);
    }
  }

  // 2. Assign effective ranks per platform
  interface RankedItem extends CalibratedEntryInput<T> {
    effectiveRank: number;
  }

  const byPlatform = new Map<PlatformId, RankedItem[]>();
  for (const pid of PLATFORM_ORDER) {
    const pItems = deduped.filter((d) => d.platform === pid);
    if (pItems.length === 0) continue;

    // Infer ranks for measured items without explicit rank by explicitMinutes desc
    const measuredNoRank = pItems
      .filter((d) => d.hasExplicitStats && !(d.explicitRank && d.explicitRank > 0))
      .sort((a, b) => b.explicitMinutes - a.explicitMinutes);
    const occupiedExplicit = new Set<number>(
      pItems
        .map((d) => d.explicitRank)
        .filter((r): r is number => typeof r === "number" && r > 0)
    );
    const assignedRankMap = new Map<string, number>();

    let cursor = 1;
    for (const m of measuredNoRank) {
      while (occupiedExplicit.has(cursor)) cursor++;
      assignedRankMap.set(m.rawId, cursor);
      occupiedExplicit.add(cursor);
      cursor++;
    }

    // Assign sequential unused ranks to rank-only items without explicit rank
    let rankOnlyCursor = 1;
    for (const r of pItems) {
      if (!r.hasExplicitStats && !(r.explicitRank && r.explicitRank > 0)) {
        while (occupiedExplicit.has(rankOnlyCursor)) rankOnlyCursor++;
        assignedRankMap.set(r.rawId, rankOnlyCursor);
        occupiedExplicit.add(rankOnlyCursor);
        rankOnlyCursor++;
      }
    }

    byPlatform.set(
      pid,
      pItems.map((item) => ({
        ...item,
        effectiveRank:
          item.explicitRank && item.explicitRank > 0
            ? item.explicitRank
            : assignedRankMap.get(item.rawId) || 1,
      }))
    );
  }

  // 3. Gather cross-platform calibration signals
  const observedTop1Shares: number[] = [];
  const measuredPeerRank1s: number[] = [];
  const totalOnlyPeerRank1s: number[] = [];

  for (const pid of PLATFORM_ORDER) {
    if (summaries[pid]?.enabled === false) continue;
    const pItems = byPlatform.get(pid) || [];
    const pMeasured = pItems.filter((i) => i.hasExplicitStats);
    const pTotal = summaries[pid]?.totalMinutes || 0;

    if (pMeasured.length > 0) {
      const topM = pMeasured.reduce((best, cur) =>
        cur.explicitMinutes > best.explicitMinutes ? cur : best
      );
      const hasRank1Measured = pMeasured.some((m) => m.effectiveRank === 1);
      const impliedTop1 =
        !hasRank1Measured && topM.explicitRank && topM.explicitRank > 1
          ? topM.explicitMinutes / rankDecay(topM.explicitRank, kind)
          : topM.explicitMinutes;

      if (impliedTop1 > 0) {
        measuredPeerRank1s.push(impliedTop1);
        if (pTotal > 0) {
          const share = impliedTop1 / pTotal;
          const clampedShare =
            kind === "artists"
              ? clampNum(share, 0.05, 0.28)
              : clampNum(share, 0.008, 0.075);
          observedTop1Shares.push(clampedShare);
        }
      }
    } else if (pTotal > 0) {
      totalOnlyPeerRank1s.push(pTotal * priorTop1Share(pTotal, kind));
    }
  }

  const weightMul =
    rankWeightMode === "low" ? 0.65 : rankWeightMode === "high" ? 1.4 : 1.0;
  const tier1Mul =
    rankWeightMode === "low" ? 0.82 : rankWeightMode === "high" ? 1.18 : 1.0;

  // 4. Resolve final calibrated metrics per platform
  const resolvedById = new Map<string, CalibratedResolvedItem<T>>();

  for (const pid of PLATFORM_ORDER) {
    const pItems = byPlatform.get(pid);
    if (!pItems || pItems.length === 0) continue;

    const pMeasured = pItems.filter((i) => i.hasExplicitStats);
    const pRankOnly = pItems.filter((i) => !i.hasExplicitStats);
    const pTotal = summaries[pid]?.totalMinutes || 0;

    // Directly emit measured entries
    for (const m of pMeasured) {
      resolvedById.set(m.rawId, {
        rawId: m.rawId,
        entry: m.entry,
        platform: m.platform,
        groupKey: m.groupKey,
        playCount: m.explicitPlays,
        minutes: m.explicitMinutes,
        isEstimatedMinutes: m.isEstimatedFromPlays,
        isRankEstimated: false,
        sourceRank: m.explicitRank,
      });
    }

    if (pRankOnly.length === 0) continue;

    let tier: RankCalibrationSource;
    let anchorRank1: number;

    if (pMeasured.length > 0) {
      // Tier 1: Same-platform measured anchor
      tier = "same-platform";
      const explicitRankedMeasured = pMeasured.filter(
        (m) => typeof m.explicitRank === "number" && m.explicitRank > 0
      );
      const anchorBasis = explicitRankedMeasured.length > 0 ? explicitRankedMeasured : pMeasured;
      const impliedAnchors = anchorBasis.map(
        (m) => m.explicitMinutes / rankDecay(m.effectiveRank, kind)
      );
      anchorRank1 = computeMedian(impliedAnchors) * tier1Mul;
    } else if (pTotal > 0) {
      // Tier 2: Same-platform annual total minutes (blended with user's concentration habit)
      tier = "platform-total";
      const prior = priorTop1Share(pTotal, kind);
      const effectiveShare =
        observedTop1Shares.length > 0
          ? 0.55 * prior + 0.45 * computeMedian(observedTop1Shares)
          : prior;
      anchorRank1 = pTotal * effectiveShare * weightMul;
    } else if (measuredPeerRank1s.length > 0 || totalOnlyPeerRank1s.length > 0) {
      // Tier 3: Cross-platform peer scale
      tier = "cross-platform";
      const peerPool =
        measuredPeerRank1s.length > 0 ? measuredPeerRank1s : totalOnlyPeerRank1s;
      anchorRank1 = computeMedian(peerPool) * 0.85 * weightMul;
    } else {
      // Tier 4: Pure fallback when every platform is rank-only with no totals anywhere
      tier = "default";
      const base = kind === "artists" ? 1200 : 260;
      anchorRank1 = base * weightMul;
    }

    // Preliminary estimated minutes per rank-only entry + Tier 1 monotonicity guard
    const prelim = pRankOnly.map((item) => {
      let estMinutes = anchorRank1 * rankDecay(item.effectiveRank, kind);

      if (pMeasured.length > 0) {
        const higherMeasured = pMeasured.filter((m) => m.effectiveRank < item.effectiveRank);
        const lowerMeasured = pMeasured.filter((m) => m.effectiveRank > item.effectiveRank);

        const upperBound =
          higherMeasured.length > 0
            ? Math.min(...higherMeasured.map((m) => m.explicitMinutes)) * 0.96
            : undefined;
        const lowerBound =
          lowerMeasured.length > 0
            ? Math.max(...lowerMeasured.map((m) => m.explicitMinutes)) * 1.04
            : undefined;

        if (upperBound !== undefined && lowerBound !== undefined) {
          estMinutes =
            lowerBound <= upperBound
              ? clampNum(estMinutes, lowerBound, upperBound)
              : (upperBound + lowerBound) / 2;
        } else if (upperBound !== undefined) {
          estMinutes = Math.min(estMinutes, upperBound);
        } else if (lowerBound !== undefined) {
          estMinutes = Math.max(estMinutes, lowerBound);
        }
      }

      return { item, estMinutes: Math.max(1, estMinutes) };
    });

    // Total-Budget Cap: prevent rank-only estimates from exceeding the platform's real reported total
    if (pTotal > 0) {
      const maxBudgetRatio = kind === "artists" ? 0.82 : 0.55;
      const measuredSum = pMeasured.reduce((s, m) => s + m.explicitMinutes, 0);
      const rawRankOnlySum = prelim.reduce((s, p) => s + p.estMinutes, 0);
      const remainingBudget = pTotal * maxBudgetRatio - measuredSum;

      if (remainingBudget > 0 && rawRankOnlySum > remainingBudget) {
        const scale = remainingBudget / rawRankOnlySum;
        for (const p of prelim) {
          p.estMinutes *= scale;
        }
      } else if (remainingBudget <= 0 && pTotal > measuredSum) {
        const tightBudget = Math.max(
          prelim.length * (kind === "artists" ? 20 : 6),
          (pTotal - measuredSum) * 0.85
        );
        if (rawRankOnlySum > tightBudget) {
          const scale = tightBudget / rawRankOnlySum;
          for (const p of prelim) {
            p.estMinutes *= scale;
          }
        }
      }
    }

    const minFloor = kind === "artists" ? 15 : 4;
    for (const { item, estMinutes } of prelim) {
      const finalMinutes = Math.max(minFloor, Math.round(estMinutes));
      const finalPlays = Math.max(
        1,
        Math.round((finalMinutes * 60) / (item.durationSec * completionRate))
      );
      resolvedById.set(item.rawId, {
        rawId: item.rawId,
        entry: item.entry,
        platform: item.platform,
        groupKey: item.groupKey,
        playCount: finalPlays,
        minutes: finalMinutes,
        isEstimatedMinutes: true,
        isRankEstimated: true,
        sourceRank: item.effectiveRank,
        rankCalibrationSource: tier,
      });
    }
  }

  // Return items preserving deterministic deduped order
  return deduped
    .map((d) => resolvedById.get(d.rawId))
    .filter((v): v is CalibratedResolvedItem<T> => Boolean(v));
}

function toHalfWidth(str: string): string {
  return str.replace(/[\uFF01-\uFF5E]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0xfee0)
  ).replace(/\u3000/g, " ");
}

export function canonicalizeArtist(rawArtist: string): {
  canonical: string;
  key: string;
  usedAlias: boolean;
} {
  // Handle multi-artist separators (take primary artist for matching stability, preserve clean spacing)
  const cleaned = toHalfWidth(rawArtist).trim();
  const primaryRaw = cleaned.split(/\s*(?:\/|,|&|feat\.?|ft\.?|×|x)\s*/i)[0]?.trim() || cleaned;
  const simplified = toSimplified(primaryRaw);
  const lower = simplified.toLowerCase().replace(/\s+/g, " ").trim();

  if (ARTIST_ALIAS_MAP[lower]) {
    const mapped = ARTIST_ALIAS_MAP[lower];
    return {
      canonical: mapped,
      key: mapped.toLowerCase().replace(/[\s·.\-_]/g, ""),
      usedAlias: mapped.toLowerCase() !== rawArtist.trim().toLowerCase(),
    };
  }

  // Also check full raw string (e.g., "G.E.M. 邓紫棋")
  const fullLower = toSimplified(cleaned).toLowerCase().replace(/\s+/g, " ").trim();
  if (ARTIST_ALIAS_MAP[fullLower]) {
    const mapped = ARTIST_ALIAS_MAP[fullLower];
    return {
      canonical: mapped,
      key: mapped.toLowerCase().replace(/[\s·.\-_]/g, ""),
      usedAlias: true,
    };
  }

  // Strip parenthesized English/Chinese dual names like "周杰伦 (Jay Chou)"
  const withoutParens = simplified.replace(/\s*[\(\[（【][^)\]）】]*[\)\]）】]\s*/g, "").trim();
  const afterParenLower = withoutParens.toLowerCase();
  if (ARTIST_ALIAS_MAP[afterParenLower]) {
    const mapped = ARTIST_ALIAS_MAP[afterParenLower];
    return {
      canonical: mapped,
      key: mapped.toLowerCase().replace(/[\s·.\-_]/g, ""),
      usedAlias: true,
    };
  }

  return {
    canonical: withoutParens || simplified,
    key: (withoutParens || simplified).toLowerCase().replace(/[\s·.\-_'"`]/g, ""),
    usedAlias: simplified !== rawArtist.trim(),
  };
}

export function cleanTrackTitle(
  rawTitle: string,
  options: Pick<MergeOptions, "mergeLiveVersions" | "mergeRemixes">
): {
  cleanDisplay: string;
  normalizedKey: string;
  wasCleaned: boolean;
  isLive: boolean;
  isRemix: boolean;
} {
  const hw = toHalfWidth(rawTitle).trim();
  const simplified = toSimplified(hw);

  const isLive = /\b(live|演唱会|现场版|现场)\b/i.test(simplified);
  const isRemix = /\b(remix|dj版|acoustic|unplugged|sped up|slowed|instrumental|伴奏|翻唱|cover)\b/i.test(simplified);

  let working = simplified;

  // Always strip metadata noise in brackets/parentheses:
  // Remastered, Explicit, Taylor's Version, OST/主题曲/插曲/片尾曲/feat, Deluxe, Radio Edit, etc.
  const alwaysStripPattern =
    /\s*[\(\[（【][^)\]）】]*(?:remaster|explicit|deluxe|radio edit|single version|album version|taylor'?s version|from the vault|主题曲|插曲|片头曲|片尾曲|电影|电视|日剧|动画|番剧|ost|feat\.?|ft\.?|with |bonus|20\d{2}|19\d{2})[^)\]）】]*[\)\]）】]/gi;
  working = working.replace(alwaysStripPattern, "");

  // Also strip trailing " - Remastered 2012", " - Single Version", " - From ..."
  working = working.replace(
    /\s*-\s*(?:remaster.*|explicit.*|single version.*|radio edit.*|deluxe.*|from .*|bonus.*|20\d{2}.*)$/i,
    ""
  );

  if (options.mergeLiveVersions) {
    working = working.replace(
      /\s*[\(\[（【][^)\]）】]*(?:live|演唱会|现场)[^)\]）】]*[\)\]）】]/gi,
      ""
    );
    working = working.replace(/\s*-\s*live.*$/i, "");
  }

  if (options.mergeRemixes) {
    working = working.replace(
      /\s*[\(\[（【][^)\]）】]*(?:remix|acoustic|unplugged|cover|翻唱|sped up|slowed|dj)[^)\]）】]*[\)\]）】]/gi,
      ""
    );
    working = working.replace(/\s*-\s*(?:remix|acoustic|unplugged|sped up|slowed).*$/i, "");
  }

  working = working.replace(/\s+/g, " ").trim();
  const cleanDisplay = working || simplified;

  // Normalized key removes punctuation & whitespace & case, plus variant Kanji equivalences (e.g. 囍 <-> 喜)
  let normalizedKey = cleanDisplay
    .replace(/囍/g, "喜")
    .toLowerCase()
    .replace(/[\s\-_.,!?'":;~`·•/\\()\[\]（）【】《》「」『』]/g, "");

  if (!options.mergeLiveVersions && isLive) {
    normalizedKey += "__live";
  }
  if (!options.mergeRemixes && isRemix) {
    normalizedKey += "__remix";
  }

  return {
    cleanDisplay,
    normalizedKey,
    wasCleaned: cleanDisplay.toLowerCase() !== rawTitle.trim().toLowerCase(),
    isLive,
    isRemix,
  };
}

/**
 * Core cross-platform merge & deduplication engine.
 */
export function buildUnifiedReport(
  summaries: Record<PlatformId, PlatformSummary>,
  rawTracks: RawTrackEntry[],
  options: MergeOptions
): UnifiedReport {
  // Filter tracks belonging to enabled platforms
  const activeTracks = rawTracks.filter((t) => summaries[t.platform]?.enabled !== false);

  interface PreparedTrackMeta {
    entry: RawTrackEntry;
    artistNorm: ReturnType<typeof canonicalizeArtist>;
    titleNorm: ReturnType<typeof cleanTrackTitle>;
    overrideKey?: string;
    groupKey: string;
  }

  const metaById = new Map<string, PreparedTrackMeta>();
  const calibrationInputs: CalibratedEntryInput<RawTrackEntry>[] = activeTracks.map((entry) => {
    const artistNorm = canonicalizeArtist(entry.artist);
    const titleNorm = cleanTrackTitle(entry.title, options);
    const baseKey = `${artistNorm.key}::${titleNorm.normalizedKey}`;
    const overrideKey =
      options.manualGroupOverrides[entry.id] || options.manualGroupOverrides[baseKey];
    const groupKey = overrideKey || baseKey;
    const durationSec =
      entry.trackDurationSec && entry.trackDurationSec > 30
        ? entry.trackDurationSec
        : DEFAULT_TRACK_DURATION_SEC;
    const explicit = resolveExplicitStats(
      entry.totalMinutes,
      entry.playCount,
      durationSec,
      options.completionRate
    );

    metaById.set(entry.id, {
      entry,
      artistNorm,
      titleNorm,
      overrideKey,
      groupKey,
    });

    return {
      rawId: entry.id,
      entry,
      platform: entry.platform,
      groupKey,
      explicitRank: entry.rank && entry.rank > 0 ? Math.round(entry.rank) : undefined,
      durationSec,
      hasExplicitStats: explicit.hasExplicitStats,
      explicitPlays: explicit.playCount,
      explicitMinutes: explicit.minutes,
      isEstimatedFromPlays: explicit.isEstimatedMinutes,
    };
  });

  const calibratedTracks = deduplicateAndCalibrateEntries(
    calibrationInputs,
    summaries,
    "tracks",
    options.completionRate,
    options.rankWeightMode || "balanced"
  );

  interface Bucket {
    groupKey: string;
    canonicalArtist: string;
    artistKey: string;
    cleanTitle: string;
    contributions: TrackPlatformContribution[];
    reasons: Set<string>;
  }

  const buckets = new Map<string, Bucket>();

  for (const resolved of calibratedTracks) {
    const meta = metaById.get(resolved.rawId);
    if (!meta) continue;
    const { entry, artistNorm, titleNorm, overrideKey, groupKey } = meta;

    let bucket = buckets.get(groupKey);
    if (!bucket) {
      bucket = {
        groupKey,
        canonicalArtist: artistNorm.canonical,
        artistKey: artistNorm.key,
        cleanTitle: titleNorm.cleanDisplay,
        contributions: [],
        reasons: new Set<string>(),
      };
      buckets.set(groupKey, bucket);
    }

    if (overrideKey) {
      bucket.reasons.add("AI/手动实体对齐");
    } else {
      if (artistNorm.usedAlias) bucket.reasons.add("跨语种歌手别名对齐");
      if (titleNorm.wasCleaned) bucket.reasons.add("繁简/括号版本清洗");
    }

    // Prefer cleaner Chinese/Canonical display title if the existing one was traditional or messy
    if (
      bucket.cleanTitle.length > titleNorm.cleanDisplay.length &&
      titleNorm.cleanDisplay.length >= 2
    ) {
      bucket.cleanTitle = titleNorm.cleanDisplay;
    }

    bucket.contributions.push({
      rawId: entry.id,
      platform: entry.platform,
      rawTitle: entry.title,
      rawArtist: entry.artist,
      playCount: resolved.playCount,
      minutes: resolved.minutes,
      isEstimatedMinutes: resolved.isEstimatedMinutes,
      isRankEstimated: resolved.isRankEstimated || undefined,
      sourceRank: resolved.sourceRank,
      rankCalibrationSource: resolved.rankCalibrationSource,
      source: entry.source,
    });
  }

  // Convert buckets into MergedTrack[]
  const mergedTracks: MergedTrack[] = Array.from(buckets.values()).map((bucket, idx) => {
    const totalMinutes = bucket.contributions.reduce((s, c) => s + c.minutes, 0);
    const totalPlays = bucket.contributions.reduce((s, c) => s + c.playCount, 0);
    const isEstimatedMinutes = bucket.contributions.some((c) => c.isEstimatedMinutes);
    const hasRankEstimated = bucket.contributions.some((c) => c.isRankEstimated);
    const distinctPlatforms = PLATFORM_ORDER.filter((pid) =>
      bucket.contributions.some((c) => c.platform === pid)
    );

    let matchReason = "单平台记录";
    if (bucket.contributions.length > 1) {
      if (bucket.reasons.size > 0) {
        matchReason = Array.from(bucket.reasons).join(" + ");
      } else {
        matchReason = "精确歌名匹配合并";
      }
    }

    return {
      id: `merged-${idx}-${bucket.groupKey}`,
      groupKey: bucket.groupKey,
      displayTitle: bucket.cleanTitle,
      displayArtist: bucket.canonicalArtist,
      totalMinutes,
      totalPlays,
      isEstimatedMinutes,
      hasRankEstimated: hasRankEstimated || undefined,
      contributions: bucket.contributions.sort((a, b) => b.minutes - a.minutes),
      distinctPlatforms,
      crossPlatformCount: distinctPlatforms.length,
      matchReason,
    };
  });

  // Sort tracks by totalMinutes desc, then totalPlays desc
  mergedTracks.sort((a, b) => b.totalMinutes - a.totalMinutes || b.totalPlays - a.totalPlays);

  // Compute platform-level totals using the exact calibrated contributions
  const rawPlatformStats = PLATFORM_ORDER.map((pid) => {
    const summary = summaries[pid];
    const pResolved = calibratedTracks.filter((t) => t.platform === pid);
    const tracksMinutesSum = pResolved.reduce((sum, t) => sum + t.minutes, 0);
    const totalPlays = pResolved.reduce((sum, t) => sum + t.playCount, 0);

    // Use reported annual totalMinutes if higher than sum of imported top tracks; otherwise fallback to track sum
    const minutes =
      summary?.enabled === false
        ? 0
        : Math.max(summary?.totalMinutes || 0, tracksMinutesSum);

    // Find top artist and top track inside this specific platform
    const platformArtistMins = new Map<string, number>();
    let bestTrack: { title: string; mins: number } | undefined;

    for (const item of pResolved) {
      const meta = metaById.get(item.rawId);
      const ca = meta ? meta.artistNorm.canonical : canonicalizeArtist(item.entry.artist).canonical;
      const cleanT = meta
        ? meta.titleNorm.cleanDisplay
        : cleanTrackTitle(item.entry.title, options).cleanDisplay;
      platformArtistMins.set(ca, (platformArtistMins.get(ca) || 0) + item.minutes);
      if (!bestTrack || item.minutes > bestTrack.mins) {
        bestTrack = { title: cleanT, mins: item.minutes };
      }
    }

    let topArtist: string | undefined;
    let topArtistMax = -1;
    platformArtistMins.forEach((v, k) => {
      if (v > topArtistMax) {
        topArtistMax = v;
        topArtist = k;
      }
    });

    return {
      platform: pid,
      minutes,
      trackCount: pResolved.length,
      totalPlays,
      topArtist,
      topTrack: bestTrack?.title,
      topGenre: summary?.topGenre,
    };
  });

  const totalMinutes = rawPlatformStats.reduce((s, p) => s + p.minutes, 0);
  const platformBreakdown: PlatformBreakdownItem[] = rawPlatformStats.map((p) => ({
    ...p,
    percentage: totalMinutes > 0 ? (p.minutes / totalMinutes) * 100 : 0,
  }));

  const duplicateGroupsMerged = mergedTracks.filter((t) => t.contributions.length > 1).length;
  const crossPlatformTrackCount = mergedTracks.filter((t) => t.crossPlatformCount > 1).length;
  const activePlatformCount = platformBreakdown.filter((p) => p.minutes > 0).length;
  const rankOnlyEntryCount = calibratedTracks.filter((t) => t.isRankEstimated).length;

  return {
    totalMinutes,
    totalHours: Number((totalMinutes / 60).toFixed(1)),
    equivalentDays: Number((totalMinutes / 60 / 24).toFixed(1)),
    activePlatformCount,
    platformBreakdown,
    mergedTracks,
    rawTrackCount: calibratedTracks.length,
    uniqueTrackCount: mergedTracks.length,
    duplicateGroupsMerged,
    crossPlatformTrackCount,
    rankOnlyEntryCount,
  };
}

/**
 * Core cross-platform merge & deduplication engine for Annual Top Artists mode.
 */
export function buildUnifiedArtistReport(
  summaries: Record<PlatformId, PlatformSummary>,
  rawArtists: RawArtistEntry[],
  options: ArtistMergeOptions
): UnifiedArtistReport {
  const activeArtists = rawArtists.filter((a) => summaries[a.platform]?.enabled !== false);

  interface PreparedArtistMeta {
    entry: RawArtistEntry;
    artistNorm: ReturnType<typeof canonicalizeArtist>;
    overrideKey?: string;
    groupKey: string;
  }

  const metaById = new Map<string, PreparedArtistMeta>();
  const calibrationInputs: CalibratedEntryInput<RawArtistEntry>[] = activeArtists.map((entry) => {
    const artistNorm = canonicalizeArtist(entry.name);
    const baseKey = `artist::${artistNorm.key}`;
    const overrideKey =
      options.manualGroupOverrides[entry.id] || options.manualGroupOverrides[baseKey];
    const groupKey = overrideKey || baseKey;
    const explicit = resolveExplicitStats(
      entry.totalMinutes,
      entry.playCount,
      DEFAULT_TRACK_DURATION_SEC,
      options.completionRate
    );

    metaById.set(entry.id, {
      entry,
      artistNorm,
      overrideKey,
      groupKey,
    });

    return {
      rawId: entry.id,
      entry,
      platform: entry.platform,
      groupKey,
      explicitRank: entry.rank && entry.rank > 0 ? Math.round(entry.rank) : undefined,
      durationSec: DEFAULT_TRACK_DURATION_SEC,
      hasExplicitStats: explicit.hasExplicitStats,
      explicitPlays: explicit.playCount,
      explicitMinutes: explicit.minutes,
      isEstimatedFromPlays: explicit.isEstimatedMinutes,
    };
  });

  const calibratedArtists = deduplicateAndCalibrateEntries(
    calibrationInputs,
    summaries,
    "artists",
    options.completionRate,
    options.rankWeightMode || "balanced"
  );

  interface ArtistBucket {
    groupKey: string;
    canonicalName: string;
    contributions: ArtistPlatformContribution[];
    reasons: Set<string>;
  }

  const buckets = new Map<string, ArtistBucket>();

  for (const resolved of calibratedArtists) {
    const meta = metaById.get(resolved.rawId);
    if (!meta) continue;
    const { entry, artistNorm, overrideKey, groupKey } = meta;

    let bucket = buckets.get(groupKey);
    if (!bucket) {
      bucket = {
        groupKey,
        canonicalName: artistNorm.canonical,
        contributions: [],
        reasons: new Set<string>(),
      };
      buckets.set(groupKey, bucket);
    }

    if (overrideKey) {
      bucket.reasons.add("跨语种/手动合并");
    } else if (artistNorm.usedAlias) {
      bucket.reasons.add("跨语种别名对齐");
    }

    bucket.contributions.push({
      rawId: entry.id,
      platform: entry.platform,
      rawName: entry.name,
      playCount: resolved.playCount,
      minutes: resolved.minutes,
      isEstimatedMinutes: resolved.isEstimatedMinutes,
      isRankEstimated: resolved.isRankEstimated || undefined,
      sourceRank: resolved.sourceRank,
      rankCalibrationSource: resolved.rankCalibrationSource,
      source: entry.source,
    });
  }

  const mergedArtists: MergedArtistEntry[] = Array.from(buckets.values()).map((bucket, idx) => {
    const totalMinutes = bucket.contributions.reduce((s, c) => s + c.minutes, 0);
    const totalPlays = bucket.contributions.reduce((s, c) => s + c.playCount, 0);
    const isEstimatedMinutes = bucket.contributions.some((c) => c.isEstimatedMinutes);
    const hasRankEstimated = bucket.contributions.some((c) => c.isRankEstimated);
    const distinctPlatforms = PLATFORM_ORDER.filter((pid) =>
      bucket.contributions.some((c) => c.platform === pid)
    );

    let matchReason = "单平台记录";
    if (bucket.contributions.length > 1) {
      matchReason =
        bucket.reasons.size > 0 ? Array.from(bucket.reasons).join(" + ") : "同名歌手合并";
    }

    return {
      id: `merged-artist-${idx}-${bucket.groupKey}`,
      groupKey: bucket.groupKey,
      displayName: bucket.canonicalName,
      totalMinutes,
      totalPlays,
      isEstimatedMinutes,
      hasRankEstimated: hasRankEstimated || undefined,
      contributions: bucket.contributions.sort((a, b) => b.minutes - a.minutes),
      distinctPlatforms,
      crossPlatformCount: distinctPlatforms.length,
      matchReason,
    };
  });

  mergedArtists.sort((a, b) => b.totalMinutes - a.totalMinutes || b.totalPlays - a.totalPlays);

  const rawPlatformStats = PLATFORM_ORDER.map((pid) => {
    const summary = summaries[pid];
    const pResolved = calibratedArtists.filter((a) => a.platform === pid);
    const artistsMinutesSum = pResolved.reduce((sum, a) => sum + a.minutes, 0);
    const totalPlays = pResolved.reduce((sum, a) => sum + a.playCount, 0);

    const minutes =
      summary?.enabled === false
        ? 0
        : Math.max(summary?.totalMinutes || 0, artistsMinutesSum);

    let bestArtist: { name: string; mins: number } | undefined;
    for (const item of pResolved) {
      const meta = metaById.get(item.rawId);
      const ca = meta ? meta.artistNorm.canonical : canonicalizeArtist(item.entry.name).canonical;
      if (!bestArtist || item.minutes > bestArtist.mins) {
        bestArtist = { name: ca, mins: item.minutes };
      }
    }

    return {
      platform: pid,
      minutes,
      trackCount: pResolved.length,
      totalPlays,
      topArtist: bestArtist?.name,
      topGenre: summary?.topGenre,
    };
  });

  const totalMinutes = rawPlatformStats.reduce((s, p) => s + p.minutes, 0);
  const platformBreakdown: PlatformBreakdownItem[] = rawPlatformStats.map((p) => ({
    ...p,
    percentage: totalMinutes > 0 ? (p.minutes / totalMinutes) * 100 : 0,
  }));

  const duplicateGroupsMerged = mergedArtists.filter((a) => a.contributions.length > 1).length;
  const crossPlatformArtistCount = mergedArtists.filter((a) => a.crossPlatformCount > 1).length;
  const activePlatformCount = platformBreakdown.filter((p) => p.minutes > 0).length;
  const rankOnlyEntryCount = calibratedArtists.filter((a) => a.isRankEstimated).length;

  return {
    totalMinutes,
    totalHours: Number((totalMinutes / 60).toFixed(1)),
    equivalentDays: Number((totalMinutes / 60 / 24).toFixed(1)),
    activePlatformCount,
    platformBreakdown,
    mergedArtists,
    rawArtistCount: calibratedArtists.length,
    uniqueArtistCount: mergedArtists.length,
    duplicateGroupsMerged,
    crossPlatformArtistCount,
    rankOnlyEntryCount,
  };
}
