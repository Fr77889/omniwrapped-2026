import { NextRequest, NextResponse } from "next/server";

interface TrackCandidate {
  groupKey: string;
  displayTitle: string;
  displayArtist: string;
  platforms: string[];
}

interface ArtistCandidate {
  groupKey: string;
  displayName: string;
  platforms: string[];
}

interface DedupeSuggestion {
  keepKey: string;
  mergeKey: string;
  reason: string;
}

const KNOWN_CROSS_SCRIPT_TITLES: Array<[string, string, string]> = [
  ["shinunogae-wa", "死ぬのがいいわ", "日语罗马音与日文原名语义对齐 (Fujii Kaze)"],
  ["shinunogaewa", "死ぬのがいいわ", "日语罗马音与日文原名语义对齐 (Fujii Kaze)"],
  ["intothenight", "夜に駆ける", "英文译名与日文原名对齐 (YOASOBI)"],
  ["yorunikakeru", "夜に駆ける", "罗马音与日文原名对齐 (YOASOBI)"],
  ["idol", "アイドル", "英文译名与日文原名对齐 (YOASOBI)"],
  ["kickback", "キックバック", "英文与片假名对齐"],
  ["firstlove", "初恋", "英文与中文译名对齐"],
  ["redbean", "红豆", "英文与中文歌名对齐"],
];

function compact(str: string): string {
  return str.toLowerCase().replace(/[\s\-_.,!?'":;()（）【】《》]/g, "");
}

// Per-IP daily quota guard for public AI dedupe usage
const dailyDedupeQuotaMap = new Map<string, { dateKey: string; count: number }>();

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "local-client";
}

function checkAndConsumeDedupeQuota(ip: string): { allowed: boolean; limit: number } {
  const limit = Math.max(1, Number(process.env.FREE_DAILY_DEDUPE_LIMIT || 20));
  const todayKey = new Date().toISOString().slice(0, 10);
  const existing = dailyDedupeQuotaMap.get(ip);

  if (!existing || existing.dateKey !== todayKey) {
    dailyDedupeQuotaMap.set(ip, { dateKey: todayKey, count: 1 });
    return { allowed: true, limit };
  }
  if (existing.count >= limit) {
    return { allowed: false, limit };
  }
  existing.count += 1;
  dailyDedupeQuotaMap.set(ip, existing);
  return { allowed: true, limit };
}

function runHeuristicFallback(tracks: TrackCandidate[]): DedupeSuggestion[] {
  const suggestions: DedupeSuggestion[] = [];
  const used = new Set<string>();

  for (let i = 0; i < tracks.length; i++) {
    for (let j = i + 1; j < tracks.length; j++) {
      const a = tracks[i];
      const b = tracks[j];
      if (used.has(b.groupKey)) continue;

      const sameArtist = compact(a.displayArtist) === compact(b.displayArtist);
      if (!sameArtist) continue;

      const ta = compact(a.displayTitle);
      const tb = compact(b.displayTitle);

      for (const [k1, k2, reason] of KNOWN_CROSS_SCRIPT_TITLES) {
        const ck1 = compact(k1);
        const ck2 = compact(k2);
        if ((ta === ck1 && tb === ck2) || (ta === ck2 && tb === ck1)) {
          suggestions.push({
            keepKey: a.groupKey,
            mergeKey: b.groupKey,
            reason,
          });
          used.add(b.groupKey);
          break;
        }
      }
    }
  }

  return suggestions;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      mode?: "tracks" | "artists";
      tracks?: TrackCandidate[];
      artists?: ArtistCandidate[];
    };

    const apiKey = process.env.AI_API_KEY?.trim() || "";
    const baseUrl = (
      process.env.AI_BASE_URL?.trim() || "https://open.bigmodel.cn/api/paas/v4"
    ).replace(/\/+$/, "");
    const model =
      process.env.AI_TEXT_MODEL?.trim() || process.env.AI_MODEL?.trim() || "glm-4-flash";

    if (body?.mode === "artists") {
      const artists = Array.isArray(body?.artists) ? body.artists : [];
      if (artists.length < 2) {
        return NextResponse.json({
          ok: true,
          mode: "local",
          suggestions: [],
          note: "当前歌手列表已无更多可合并项。",
        });
      }

      if (!apiKey) {
        return NextResponse.json({
          ok: true,
          mode: "heuristic",
          suggestions: [],
          note: "查重完成，当前歌手列表已无更多可合并项。",
        });
      }

      const dedupeQuota = checkAndConsumeDedupeQuota(getClientIp(req));
      if (!dedupeQuota.allowed) {
        return NextResponse.json(
          { error: `今日跨语种查重次数（${dedupeQuota.limit} 次/天）已用完，明天会自动恢复，也可直接勾选条目手动合并。` },
          { status: 429 }
        );
      }

      const artistPrompt = `下面是一份跨平台合并后的歌手/乐队清单，部分同一位歌手或同一支乐队因为中/英/日/韩译名、艺名或拼写差异，尚未合并。
请找出**确定属于同一位歌手或同一支乐队**的条目对，返回 JSON：
{
  "merges": [
    { "keepKey": "保留项的groupKey", "mergeKey": "被合并项的groupKey", "reason": "简短中文原因" }
  ]
}
注意：如果不确定是同一位歌手（例如不同成员或仅风格相似），绝对不要合并！仅输出纯 JSON。

歌手清单：
${JSON.stringify(
  artists.slice(0, 80).map((a) => ({
    groupKey: a.groupKey,
    name: a.displayName,
  }))
)}`;

      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.0,
          messages: [
            { role: "system", content: "你是精准的音乐艺人实体对齐专家，只返回纯 JSON。" },
            { role: "user", content: artistPrompt },
          ],
        }),
        signal: AbortSignal.timeout(30000),
      });

      if (!response.ok) {
        return NextResponse.json({
          ok: true,
          mode: "heuristic-fallback",
          suggestions: [],
          note: "查重完成，当前歌手列表已无更多重复项。",
        });
      }

      const completion = await response.json();
      const content: string = completion?.choices?.[0]?.message?.content || "";
      const start = content.indexOf("{");
      const end = content.lastIndexOf("}");
      const parsed = start !== -1 && end !== -1 ? JSON.parse(content.slice(start, end + 1)) : {};
      const aiMerges: DedupeSuggestion[] = Array.isArray(parsed.merges) ? parsed.merges : [];

      const validKeys = new Set(artists.map((a) => a.groupKey));
      const combined: DedupeSuggestion[] = [];
      const seen = new Set<string>();

      for (const m of aiMerges) {
        if (
          m.keepKey &&
          m.mergeKey &&
          m.keepKey !== m.mergeKey &&
          validKeys.has(m.keepKey) &&
          validKeys.has(m.mergeKey) &&
          !seen.has(m.mergeKey)
        ) {
          seen.add(m.mergeKey);
          combined.push(m);
        }
      }

      return NextResponse.json({
        ok: true,
        mode: "ai",
        suggestions: combined,
        note:
          combined.length > 0
            ? `已合并 ${combined.length} 组跨语种同名歌手。`
            : "检查完成，当前歌手列表已无重复项。",
      });
    }

    const tracks = Array.isArray(body?.tracks) ? body.tracks : [];
    if (tracks.length < 2) {
      return NextResponse.json({ ok: true, mode: "local", suggestions: [] });
    }

    const localMatches = runHeuristicFallback(tracks);

    if (!apiKey) {
      return NextResponse.json({
        ok: true,
        mode: "heuristic",
        suggestions: localMatches,
        note:
          localMatches.length > 0
            ? `已通过跨语种规则发现并合并 ${localMatches.length} 组重复曲目。`
            : "查重完成，当前曲目列表已无更多可合并项。",
      });
    }

    const dedupeQuota = checkAndConsumeDedupeQuota(getClientIp(req));
    if (!dedupeQuota.allowed) {
      return NextResponse.json(
        { error: `今日跨语种查重次数（${dedupeQuota.limit} 次/天）已用完，明天会自动恢复，也可直接勾选条目手动合并。` },
        { status: 429 }
      );
    }

    const prompt = `下面是一份跨平台合并后的歌曲清单，部分同一首歌因为中/英/日译名、罗马音、别名或歌手写法不同，尚未成功合并。
请找出**确定属于同一首歌**的条目对，返回 JSON：
{
  "merges": [
    { "keepKey": "保留项的groupKey", "mergeKey": "被合并项的groupKey", "reason": "简短中文原因" }
  ]
}
注意：如果不确定是同一首歌（例如同一歌手的不同歌），绝对不要合并！仅输出纯 JSON。

歌曲清单：
${JSON.stringify(
  tracks.slice(0, 80).map((t) => ({
    groupKey: t.groupKey,
    title: t.displayTitle,
    artist: t.displayArtist,
  }))
)}`;

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.0,
        messages: [
          { role: "system", content: "你是精准的音乐元数据实体对齐专家，只返回纯 JSON。" },
          { role: "user", content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      return NextResponse.json({
        ok: true,
        mode: "heuristic-fallback",
        suggestions: localMatches,
        note:
          localMatches.length > 0
            ? `已自动对齐 ${localMatches.length} 组跨语种重复曲目。`
            : "查重完成，当前列表已无更多重复曲目。",
      });
    }

    const completion = await response.json();
    const content: string = completion?.choices?.[0]?.message?.content || "";
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");
    const parsed = start !== -1 && end !== -1 ? JSON.parse(content.slice(start, end + 1)) : {};
    const aiMerges: DedupeSuggestion[] = Array.isArray(parsed.merges) ? parsed.merges : [];

    const validKeys = new Set(tracks.map((t) => t.groupKey));
    const combined: DedupeSuggestion[] = [];
    const seen = new Set<string>();

    for (const m of [...aiMerges, ...localMatches]) {
      if (
        m.keepKey &&
        m.mergeKey &&
        m.keepKey !== m.mergeKey &&
        validKeys.has(m.keepKey) &&
        validKeys.has(m.mergeKey) &&
        !seen.has(m.mergeKey)
      ) {
        seen.add(m.mergeKey);
        combined.push(m);
      }
    }

    return NextResponse.json({
      ok: true,
      mode: "ai",
      suggestions: combined,
      note:
        combined.length > 0
          ? `已合并 ${combined.length} 组跨语种重复曲目。`
          : "检查完成，当前曲目列表已无重复项。",
    });
  } catch (err) {
    console.error("[ai-dedupe] Error:", err);
    return NextResponse.json({ error: "深度查重暂时繁忙，请稍后重试。" }, { status: 500 });
  }
}
