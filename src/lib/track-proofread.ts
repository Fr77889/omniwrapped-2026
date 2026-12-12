export interface ProofreadTrackInput {
  title: string;
  artist: string;
  playCount?: number;
  totalMinutes?: number;
  rank?: number;
}

export interface ProofreadTrackOutput extends ProofreadTrackInput {
  autoCorrected: boolean;
  originalOcrTitle?: string;
  originalOcrArtist?: string;
  proofreadNote?: string;
}

/**
 * Tier 1: Zero-latency local rulebook for high-frequency OCR misreads of
 * Traditional / rare Kanji / popular Mandopop & Cantopop titles and artists.
 */
const TITLE_TYPO_RULES: Array<{ pattern: RegExp; replacement: string; note: string }> = [
  { pattern: /^[嘉喆噐喜吉]{1,2}[帖贴貼]街$/i, replacement: "囍帖街", note: "粤语经典《囍帖街》生僻字校对" },
  { pattern: /^兰亭[叙序敘]$/, replacement: "兰亭序", note: "曲名形近字校对" },
  { pattern: /^烟花易[冷玲]$/, replacement: "烟花易冷", note: "曲名形近字校对" },
  { pattern: /^发如[雪雷]$/, replacement: "发如雪", note: "曲名形近字校对" },
  { pattern: /^浮[垮夸誇]$/, replacement: "浮夸", note: "曲名形近字校对" },
  { pattern: /^陀[飞飛][轮輪沦]$/, replacement: "陀飞轮", note: "曲名形近字校对" },
  { pattern: /^杀死那个石家[座庄莊]人$/, replacement: "杀死那个石家庄人", note: "曲名形近字校对" },
  { pattern: /^七里[香春]$/, replacement: "七里香", note: "曲名形近字校对" },
];

const ARTIST_TYPO_RULES: Array<{ pattern: RegExp; replacement: string; note: string }> = [
  { pattern: /^周杰[沦论伦倫]$/, replacement: "周杰伦", note: "歌手名形近字校对" },
  { pattern: /^陈[亦奕][讯迅訊]$/, replacement: "陈奕迅", note: "歌手名形近字校对" },
  { pattern: /^陶[吉哲喆]$/, replacement: "陶喆", note: "歌手名生僻字校对" },
  { pattern: /^林俊[捷杰傑]$/, replacement: "林俊杰", note: "歌手名形近字校对" },
  { pattern: /^邓紫[琪棋]$/, replacement: "邓紫棋", note: "歌手名形近字校对" },
  { pattern: /^谢安[棋琪琦]$/, replacement: "谢安琪", note: "歌手名形近字校对" },
  { pattern: /^米津玄[狮师師]$/, replacement: "米津玄师", note: "歌手名形近字校对" },
  { pattern: /^草东没有[排派][对對]$/, replacement: "草东没有派对", note: "乐队名形近字校对" },
  { pattern: /^万能青年旅[点店]$/, replacement: "万能青年旅店", note: "乐队名形近字校对" },
  { pattern: /^薛之[廉谦謙]$/, replacement: "薛之谦", note: "歌手名形近字校对" },
  { pattern: /^林[有宥]嘉$/, replacement: "林宥嘉", note: "歌手名形近字校对" },
  { pattern: /^陈[奇绮綺]贞$/, replacement: "陈绮贞", note: "歌手名形近字校对" },
];

export function proofreadTracksLocally(tracks: ProofreadTrackInput[]): ProofreadTrackOutput[] {
  return tracks.map((t) => {
    let title = t.title.trim();
    let artist = t.artist.trim();
    const notes: string[] = [];

    for (const rule of TITLE_TYPO_RULES) {
      if (rule.pattern.test(title) && title !== rule.replacement) {
        title = rule.replacement;
        notes.push(rule.note);
        break;
      }
    }

    for (const rule of ARTIST_TYPO_RULES) {
      if (rule.pattern.test(artist) && artist !== rule.replacement) {
        artist = rule.replacement;
        notes.push(rule.note);
        break;
      }
    }

    const changed = title !== t.title.trim() || artist !== t.artist.trim();
    return {
      ...t,
      title,
      artist,
      autoCorrected: changed,
      originalOcrTitle: title !== t.title.trim() ? t.title.trim() : undefined,
      originalOcrArtist: artist !== t.artist.trim() ? t.artist.trim() : undefined,
      proofreadNote: notes.length > 0 ? notes.join("；") : undefined,
    };
  });
}

/**
 * Tier 2: Fast text-only LLM discography proofreader.
 * Cross-checks OCR-extracted titles & artists against real Mandopop/Cantopop/J-Pop/Western
 * discography to fix rare/Traditional character misreads (e.g. 嘉帖街 -> 囍帖街, 陶吉 -> 陶喆).
 */
export async function proofreadTracksWithAI(
  tracks: ProofreadTrackInput[],
  config: { apiKey: string; baseUrl: string; model: string }
): Promise<ProofreadTrackOutput[]> {
  // Always run zero-latency local rules first
  const localChecked = proofreadTracksLocally(tracks);

  if (localChecked.length === 0 || !config.apiKey) {
    return localChecked;
  }

  try {
    const isOpenAI = config.baseUrl.includes("api.openai.com");
    const compactInput = localChecked.map((t, i) => ({
      i,
      title: t.title,
      artist: t.artist,
    }));

    const res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.0,
        max_tokens: 600,
        ...(isOpenAI ? { response_format: { type: "json_object" } } : {}),
        messages: [
          {
            role: "system",
            content:
              "你是华语/粤语/欧美/日韩流行音乐曲库校对专家。审查 OCR 从截图识别出的歌名与歌手名，纠正明显的繁体/生僻字或形近字识别错误（如把《囍帖街》误识为《嘉帖街》《喆帖街》《喜贴街》，把《陶喆》误识为《陶吉》等）。仅修正高度确信的错别字，不要擅自改写本来正确的歌名或翻译语言。返回纯 JSON：{\"fixes\":[{\"i\":0,\"title\":\"正确歌名\",\"artist\":\"正确歌手\",\"note\":\"简短纠错原因\"}]}，无错误返回{\"fixes\":[]}。",
          },
          {
            role: "user",
            content: JSON.stringify(compactInput),
          },
        ],
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) return localChecked;

    const data = await res.json();
    const content: string = data?.choices?.[0]?.message?.content || "";
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");
    if (start === -1 || end === -1) return localChecked;

    const parsed = JSON.parse(content.slice(start, end + 1));
    const fixes = Array.isArray(parsed.fixes) ? parsed.fixes : [];

    const result = [...localChecked];
    for (const fix of fixes) {
      const idx = Number(fix?.i);
      if (!Number.isInteger(idx) || idx < 0 || idx >= result.length) continue;

      const cur = result[idx];
      const nextTitle = typeof fix.title === "string" && fix.title.trim() ? fix.title.trim() : cur.title;
      const nextArtist = typeof fix.artist === "string" && fix.artist.trim() ? fix.artist.trim() : cur.artist;

      if (nextTitle !== cur.title || nextArtist !== cur.artist) {
        result[idx] = {
          ...cur,
          title: nextTitle,
          artist: nextArtist,
          autoCorrected: true,
          originalOcrTitle:
            cur.originalOcrTitle || (nextTitle !== cur.title ? cur.title : undefined),
          originalOcrArtist:
            cur.originalOcrArtist || (nextArtist !== cur.artist ? cur.artist : undefined),
          proofreadNote:
            typeof fix.note === "string" && fix.note.trim()
              ? fix.note.trim()
              : cur.proofreadNote || "AI 曲库校对已自动纠错",
        };
      }
    }

    return result;
  } catch {
    // Graceful fallback to local rules if AI proofread times out
    return localChecked;
  }
}

export interface ProofreadArtistInput {
  name: string;
  playCount?: number;
  totalMinutes?: number;
  rank?: number;
}

export interface ProofreadArtistOutput extends ProofreadArtistInput {
  autoCorrected: boolean;
  originalOcrName?: string;
  proofreadNote?: string;
}

export function proofreadArtistsLocally(
  artists: ProofreadArtistInput[]
): ProofreadArtistOutput[] {
  return artists.map((a) => {
    let name = a.name.trim();
    let note: string | undefined;

    for (const rule of ARTIST_TYPO_RULES) {
      if (rule.pattern.test(name) && name !== rule.replacement) {
        name = rule.replacement;
        note = rule.note;
        break;
      }
    }

    const changed = name !== a.name.trim();
    return {
      ...a,
      name,
      autoCorrected: changed,
      originalOcrName: changed ? a.name.trim() : undefined,
      proofreadNote: note,
    };
  });
}

/**
 * Tier 2: Fast text-only LLM artist name proofreader.
 */
export async function proofreadArtistsWithAI(
  artists: ProofreadArtistInput[],
  config: { apiKey: string; baseUrl: string; model: string }
): Promise<ProofreadArtistOutput[]> {
  const localChecked = proofreadArtistsLocally(artists);

  if (localChecked.length === 0 || !config.apiKey) {
    return localChecked;
  }

  try {
    const isOpenAI = config.baseUrl.includes("api.openai.com");
    const compactInput = localChecked.map((a, i) => ({
      i,
      name: a.name,
    }));

    const res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.0,
        max_tokens: 500,
        ...(isOpenAI ? { response_format: { type: "json_object" } } : {}),
        messages: [
          {
            role: "system",
            content:
              "你是华语/粤语/欧美/日韩流行音乐艺人名称校对专家。审查 OCR 从截图识别出的歌手或乐队名，纠正明显的繁体/生僻字或形近字识别错误（如把「陶喆」误识为「陶吉」，把「陈奕迅」误识为「陈亦讯」等）。仅修正高度确信的错别字，不要擅自翻译语言或改写本来正确的名称。返回纯 JSON：{\"fixes\":[{\"i\":0,\"name\":\"正确歌手名\",\"note\":\"简短纠错原因\"}]}，无错误返回{\"fixes\":[]}。",
          },
          {
            role: "user",
            content: JSON.stringify(compactInput),
          },
        ],
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) return localChecked;

    const data = await res.json();
    const content: string = data?.choices?.[0]?.message?.content || "";
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");
    if (start === -1 || end === -1) return localChecked;

    const parsed = JSON.parse(content.slice(start, end + 1));
    const fixes = Array.isArray(parsed.fixes) ? parsed.fixes : [];

    const result = [...localChecked];
    for (const fix of fixes) {
      const idx = Number(fix?.i);
      if (!Number.isInteger(idx) || idx < 0 || idx >= result.length) continue;

      const cur = result[idx];
      const nextName =
        typeof fix.name === "string" && fix.name.trim() ? fix.name.trim() : cur.name;

      if (nextName !== cur.name) {
        result[idx] = {
          ...cur,
          name: nextName,
          autoCorrected: true,
          originalOcrName: cur.originalOcrName || cur.name,
          proofreadNote:
            typeof fix.note === "string" && fix.note.trim()
              ? fix.note.trim()
              : cur.proofreadNote || "已校对歌手名",
        };
      }
    }

    return result;
  } catch {
    return localChecked;
  }
}
