import { NextRequest, NextResponse } from "next/server";
import { PlatformId, StudioBoardMode } from "@/types/music";
import { proofreadArtistsWithAI, proofreadTracksWithAI } from "@/lib/track-proofread";

interface ParseScreenshotBody {
  imageBase64: string;
  platformHint?: PlatformId;
  mode?: StudioBoardMode;
}

// Per-IP daily quota guard for free public usage
const dailyQuotaMap = new Map<string, { dateKey: string; count: number }>();

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "local-client";
}

function checkAndConsumeDailyQuota(ip: string): {
  allowed: boolean;
  remaining: number;
  limit: number;
} {
  const limit = Math.max(1, Number(process.env.FREE_DAILY_OCR_LIMIT || 15));
  const todayKey = new Date().toISOString().slice(0, 10);
  const existing = dailyQuotaMap.get(ip);

  if (!existing || existing.dateKey !== todayKey) {
    dailyQuotaMap.set(ip, { dateKey: todayKey, count: 1 });
    return { allowed: true, remaining: limit - 1, limit };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, limit };
  }

  existing.count += 1;
  dailyQuotaMap.set(ip, existing);
  return { allowed: true, remaining: Math.max(0, limit - existing.count), limit };
}

const PLATFORM_NAMES_CN: Record<PlatformId, string> = {
  netease: "网易云音乐",
  qq: "QQ音乐",
  spotify: "Spotify",
  apple: "Apple Music",
};

const SYSTEM_PROMPT_TRACKS = `提取手机端音乐年度报告截图中的结构化数据，仅输出合法纯 JSON：
{"totalMinutes":number|null,"listeningDays":number|null,"topGenre":string|null,"tracks":[{"title":"歌名","artist":"歌手(无则填未知歌手)","playCount":number|null,"totalMinutes":number|null,"rank":number|null}]}
规则：1.小时乘60转整数totalMinutes；2.按图中顺位提取全部Top单曲进tracks，无单曲返回[]；3.若图中有明确数字名次(如1~10、#6)填入rank，无明确编号填null；4.忽略营销装饰文案，勿臆造数字，看不清填null。`;

const SYSTEM_PROMPT_ARTISTS = `提取手机端音乐年度报告截图中的年度总时长与年度歌手/艺人榜单数据，仅输出合法纯 JSON：
{"totalMinutes":number|null,"listeningDays":number|null,"topGenre":string|null,"artists":[{"name":"歌手/乐队名","playCount":number|null,"totalMinutes":number|null,"rank":number|null}]}
规则：1.总时长若为小时乘60转整数totalMinutes；2.按图中顺位提取全部Top歌手/乐队进artists，无歌手返回[]；3.单个歌手时长若为小时同样乘60转整数totalMinutes；4.若图中有明确数字名次(如1~10、#6)填入rank，无明确编号填null；5.忽略营销装饰文案，勿臆造数字，看不清填null。`;

function extractJsonObject(text: string): Record<string, unknown> {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("模型未返回合法 JSON 内容");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ParseScreenshotBody;

    if (!body?.imageBase64 || !body.imageBase64.startsWith("data:image/")) {
      return NextResponse.json(
        { error: "请上传有效的图片文件（PNG / JPG / WebP）。" },
        { status: 400 }
      );
    }

    if (body.imageBase64.length > 4 * 1024 * 1024) {
      return NextResponse.json(
        { error: "单张图片体积过大，请重试让页面自动压缩后再识别。" },
        { status: 413 }
      );
    }

    // Exclusively use server-managed API credentials from environment variables
    const apiKey = process.env.AI_API_KEY?.trim() || "";
    const baseUrl = (
      process.env.AI_BASE_URL?.trim() || "https://open.bigmodel.cn/api/paas/v4"
    ).replace(/\/+$/, "");
    const model = process.env.AI_MODEL?.trim() || "glm-4v-flash";

    if (!apiKey) {
      return NextResponse.json(
        {
          serviceNotConfigured: true,
          error: "识图服务暂时不可用，请稍后重试或使用「粘贴/手录」导入。",
        },
        { status: 503 }
      );
    }

    const ip = getClientIp(req);
    const quota = checkAndConsumeDailyQuota(ip);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: `今日免费识图次数（${quota.limit} 张/天）已用完，明天会自动恢复，也可以先使用「粘贴/手录」导入。`,
        },
        { status: 429 }
      );
    }

    const validPlatforms: PlatformId[] = ["netease", "qq", "spotify", "apple"];
    const selectedPlatform: PlatformId = validPlatforms.includes(body.platformHint as PlatformId)
      ? (body.platformHint as PlatformId)
      : "netease";
    const boardMode: StudioBoardMode = body.mode === "artists" ? "artists" : "tracks";

    const userPrompt =
      boardMode === "artists"
        ? `这张截图来自「${PLATFORM_NAMES_CN[selectedPlatform]}」。请提取图中的年度总时长以及年度歌手/乐队榜单（含各自收听时长或次数，若图中未显示则填 null），输出纯 JSON。`
        : `这张截图来自「${PLATFORM_NAMES_CN[selectedPlatform]}」。请专注精准提取图中的年度总时长与歌曲/歌手/播放次数数据，输出纯 JSON。`;

    const isOpenAI = baseUrl.includes("api.openai.com");

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 700,
        ...(isOpenAI ? { response_format: { type: "json_object" } } : {}),
        messages: [
          {
            role: "system",
            content: boardMode === "artists" ? SYSTEM_PROMPT_ARTISTS : SYSTEM_PROMPT_TRACKS,
          },
          {
            role: "user",
            content: [
              { type: "text", text: userPrompt },
              {
                type: "image_url",
                image_url: {
                  url: body.imageBase64,
                  ...(isOpenAI ? { detail: "auto" } : {}),
                },
              },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(45000),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      console.error("[parse-screenshot] Upstream vision API error:", response.status, errText);
      return NextResponse.json(
        { error: "识图服务暂时繁忙，请稍等几秒后重试。" },
        { status: 502 }
      );
    }

    const completion = await response.json();
    const content: string = completion?.choices?.[0]?.message?.content || "";
    const parsed = extractJsonObject(content);

    const textModel = process.env.AI_TEXT_MODEL?.trim() || model;

    if (boardMode === "artists") {
      const rawArtists = Array.isArray(parsed.artists) ? parsed.artists : [];
      const extractedArtists = rawArtists
        .filter((a: Record<string, unknown>) => a && typeof a.name === "string" && a.name.trim())
        .map((a: Record<string, unknown>) => ({
          name: String(a.name).trim(),
          playCount:
            typeof a.playCount === "number" && a.playCount > 0 ? Math.round(a.playCount) : undefined,
          totalMinutes:
            typeof a.totalMinutes === "number" && a.totalMinutes > 0
              ? Math.round(a.totalMinutes)
              : undefined,
          rank:
            typeof a.rank === "number" && Number.isFinite(a.rank) && a.rank >= 1 && a.rank <= 200
              ? Math.round(a.rank)
              : undefined,
        }));

      const proofreadList = await proofreadArtistsWithAI(extractedArtists, {
        apiKey,
        baseUrl,
        model: textModel,
      });

      const correctedCount = proofreadList.filter((a) => a.autoCorrected).length;

      const normalizedArtists = proofreadList.map((a, idx) => ({
        id: `ocr-artist-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        platform: selectedPlatform,
        name: a.name,
        playCount: a.playCount,
        totalMinutes: a.totalMinutes,
        rank: a.rank ?? idx + 1,
        source: "screenshot" as const,
        autoCorrected: a.autoCorrected || undefined,
        originalOcrName: a.originalOcrName,
        proofreadNote: a.proofreadNote,
      }));

      return NextResponse.json({
        ok: true,
        mode: "artists",
        platform: selectedPlatform,
        totalMinutes:
          typeof parsed.totalMinutes === "number" && parsed.totalMinutes > 0
            ? Math.round(parsed.totalMinutes)
            : null,
        listeningDays:
          typeof parsed.listeningDays === "number" && parsed.listeningDays > 0
            ? Math.round(parsed.listeningDays)
            : null,
        topGenre: typeof parsed.topGenre === "string" ? parsed.topGenre.trim() : null,
        artists: normalizedArtists,
        correctedCount,
        remainingQuota: quota.remaining,
      });
    }

    const rawTracks = Array.isArray(parsed.tracks) ? parsed.tracks : [];
    const extractedTracks = rawTracks
      .filter((t: Record<string, unknown>) => t && typeof t.title === "string" && t.title.trim())
      .map((t: Record<string, unknown>) => ({
        title: String(t.title).trim(),
        artist: typeof t.artist === "string" && t.artist.trim() ? t.artist.trim() : "未知歌手",
        playCount:
          typeof t.playCount === "number" && t.playCount > 0 ? Math.round(t.playCount) : undefined,
        totalMinutes:
          typeof t.totalMinutes === "number" && t.totalMinutes > 0
            ? Math.round(t.totalMinutes)
            : undefined,
        rank:
          typeof t.rank === "number" && Number.isFinite(t.rank) && t.rank >= 1 && t.rank <= 200
            ? Math.round(t.rank)
            : undefined,
      }));

    // Post-OCR discography proofreading pass (fixes Traditional / rare Kanji misreads like 嘉帖街 -> 囍帖街)
    const proofreadList = await proofreadTracksWithAI(extractedTracks, {
      apiKey,
      baseUrl,
      model: textModel,
    });

    const correctedCount = proofreadList.filter((t) => t.autoCorrected).length;

    const normalizedTracks = proofreadList.map((t, idx) => ({
      id: `ocr-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      platform: selectedPlatform,
      title: t.title,
      artist: t.artist,
      playCount: t.playCount,
      totalMinutes: t.totalMinutes,
      rank: t.rank ?? idx + 1,
      source: "screenshot" as const,
      autoCorrected: t.autoCorrected || undefined,
      originalOcrTitle: t.originalOcrTitle,
      originalOcrArtist: t.originalOcrArtist,
      proofreadNote: t.proofreadNote,
    }));

    return NextResponse.json({
      ok: true,
      platform: selectedPlatform,
      totalMinutes:
        typeof parsed.totalMinutes === "number" && parsed.totalMinutes > 0
          ? Math.round(parsed.totalMinutes)
          : null,
      listeningDays:
        typeof parsed.listeningDays === "number" && parsed.listeningDays > 0
          ? Math.round(parsed.listeningDays)
          : null,
      topGenre: typeof parsed.topGenre === "string" ? parsed.topGenre.trim() : null,
      tracks: normalizedTracks,
      correctedCount,
      confidenceNote:
        typeof parsed.confidenceNote === "string"
          ? parsed.confidenceNote
          : `成功提取 ${normalizedTracks.length} 首曲目`,
      remainingQuota: quota.remaining,
    });
  } catch (err) {
    console.error("[parse-screenshot] Error:", err);
    return NextResponse.json({ error: "截图识别失败，请确保截图文字清晰后重试。" }, { status: 500 });
  }
}
