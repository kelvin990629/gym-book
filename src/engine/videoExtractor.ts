import {
  AppLanguage,
  Exercise,
  PostureIssueId,
  VideoWorkoutExercise,
} from '../types';
import { extractYoutubeId } from '../utils/metrics';
import { isGeminiLocationUnsupportedError } from './inbody';

export function formatTimestamp(sec?: number): string {
  if (sec === undefined || !Number.isFinite(sec) || sec < 0) return '';
  const total = Math.floor(sec);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function parseTimestampToSeconds(raw: string): number | undefined {
  const clean = raw.trim();
  const hms = clean.match(/^(\d{1,2}):([0-5]\d):([0-5]\d)$/);
  if (hms) {
    return Number(hms[1]) * 3600 + Number(hms[2]) * 60 + Number(hms[3]);
  }
  const ms = clean.match(/^(\d{1,3}):([0-5]\d)$/);
  if (ms) {
    return Number(ms[1]) * 60 + Number(ms[2]);
  }
  return undefined;
}

export function normalizeVideoUrl(rawUrl: string): {
  url: string;
  youtubeId: string | null;
} {
  const trimmed = rawUrl.trim();
  const youtubeId = extractYoutubeId(trimmed);
  if (youtubeId) {
    return {
      url: `https://www.youtube.com/watch?v=${youtubeId}`,
      youtubeId,
    };
  }
  return { url: trimmed, youtubeId: null };
}

export async function fetchYoutubeMetadata(
  youtubeId: string
): Promise<{ title?: string; authorName?: string } | null> {
  if (!youtubeId) return null;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4500);
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${youtubeId}`
    )}&format=json`;
    const res = await fetch(oembedUrl, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string; author_name?: string };
    return {
      title: data.title?.trim() || undefined,
      authorName: data.author_name?.trim() || undefined,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

const KEYWORD_ID_HINTS: Array<{ pattern: RegExp; exerciseId: string }> = [
  { pattern: /chin\s*tuck|收下巴|烏龜頸/i, exerciseId: 'chin_tuck_isometric' },
  { pattern: /wall\s*angel|wall\s*slide|靠牆天使/i, exerciseId: 'wall_angel_slide' },
  { pattern: /y[\s-]*t[\s-]*w|ytw|俯臥飛鳥/i, exerciseId: 'prone_ytw_raise' },
  { pattern: /cat[\s-]*cow|貓牛/i, exerciseId: 'cat_cow_thoracic' },
  { pattern: /doorway.*stretch|門框.*伸展|chest.*stretch|開胸伸展/i, exerciseId: 'doorway_pec_stretch' },
  { pattern: /single[\s-]*leg.*bridge|單腳臀橋|單邊臀橋/i, exerciseId: 'single_leg_glute_bridge' },
  { pattern: /glute\s*bridge|臀橋/i, exerciseId: 'bodyweight_glute_bridge' },
  { pattern: /hip\s*thrust|臀推/i, exerciseId: 'bb_hip_thrust' },
  { pattern: /hip\s*flexor|髂腰肌/i, exerciseId: 'kneeling_hip_flexor_stretch' },
  { pattern: /external\s*rotation|肩外旋/i, exerciseId: 'db_external_rotation' },
  { pattern: /dead\s*bug|死蟲/i, exerciseId: 'dead_bug' },
  { pattern: /bird\s*dog|鳥狗/i, exerciseId: 'bird_dog' },
  { pattern: /side\s*plank|側棒/i, exerciseId: 'side_plank' },
  { pattern: /\bplank\b|平板撐|棒式/i, exerciseId: 'rkc_plank' },
  { pattern: /child'?s?\s*pose|嬰兒式/i, exerciseId: 'childs_pose_release' },
  { pattern: /good\s*morning|早安式/i, exerciseId: 'bb_good_morning' },
  { pattern: /goblet\s*squat|高腳杯深蹲/i, exerciseId: 'goblet_squat' },
  { pattern: /bulgarian\s*split|保加利亞/i, exerciseId: 'bulgarian_split_squat' },
  { pattern: /rdl|romanian\s*deadlift|羅馬尼亞/i, exerciseId: 'db_rdl' },
  { pattern: /dumbbell.*row|啞鈴.*划船|bent.*row/i, exerciseId: 'db_two_arm_bent_row' },
  { pattern: /push[\s-]*up|伏地挺身|俯臥撐/i, exerciseId: 'pushups' },
  { pattern: /lateral\s*raise|側平舉/i, exerciseId: 'db_lateral_raise' },
  { pattern: /lunge|弓箭步/i, exerciseId: 'db_walking_lunge' },
];

function normalizeTokenText(s: string): string {
  return s
    .toLowerCase()
    .replace(/（[^）]*）|\([^)]*\)/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchBuiltInExercise(
  rawName: string,
  allExercises: Exercise[]
): Exercise | undefined {
  const clean = rawName.trim();
  if (!clean) return undefined;

  // 1. High-confidence posture / home exercise keyword hints
  for (const hint of KEYWORD_ID_HINTS) {
    if (hint.pattern.test(clean)) {
      const found = allExercises.find((e) => e.id === hint.exerciseId);
      if (found) return found;
    }
  }

  // 2. Normalized substring & token overlap against Zh, En, and aliases
  const normInput = normalizeTokenText(clean);
  if (!normInput) return undefined;
  const tokens = normInput.split(' ').filter((t) => t.length >= 2);

  let bestScore = 0;
  let bestEx: Exercise | undefined;

  for (const ex of allExercises) {
    const candidates = [ex.nameZh, ex.nameEn, ...(ex.aliases ?? [])];
    for (const cand of candidates) {
      const normCand = normalizeTokenText(cand);
      if (!normCand) continue;
      if (normCand === normInput) return ex;
      if (normInput.includes(normCand) && normCand.length >= 4) {
        const sc = 80 + normCand.length;
        if (sc > bestScore) {
          bestScore = sc;
          bestEx = ex;
        }
      } else if (normCand.includes(normInput) && normInput.length >= 4) {
        const sc = 70 + normInput.length;
        if (sc > bestScore) {
          bestScore = sc;
          bestEx = ex;
        }
      } else if (tokens.length > 0) {
        const candTokens = new Set(normCand.split(' ').filter((t) => t.length >= 2));
        let overlap = 0;
        for (const t of tokens) {
          if (candTokens.has(t)) overlap++;
        }
        if (overlap >= 2 || (overlap === 1 && tokens.length === 1 && tokens[0].length >= 5)) {
          const sc = overlap * 25;
          if (sc > bestScore) {
            bestScore = sc;
            bestEx = ex;
          }
        }
      }
    }
  }

  return bestScore >= 40 ? bestEx : undefined;
}

const SKIP_CHAPTER_REGEX =
  /^(?:intro|introduction|outro|conclusion|ending|warm\s*up\s*talk|開場|前言|片頭|結尾|片尾|總結|訂閱|按讚|注意|注意事項|器材介紹|結束)/i;

function detectEquipment(
  text: string
): 'bodyweight' | 'dumbbell' | 'barbell' {
  if (/槓鈴|barbell|\bBB\b|空槓/i.test(text)) return 'barbell';
  if (/啞鈴|dumbbell|\bDB\b|水瓶|水壺/i.test(text)) return 'dumbbell';
  return 'bodyweight';
}

function defaultProgressionTip(
  equipment: 'bodyweight' | 'dumbbell' | 'barbell',
  matched?: Exercise,
  lang: AppLanguage = 'zh-TW'
): string {
  if (lang === 'en') {
    if (equipment === 'barbell') {
      return 'Start with an empty or light barbell focusing on joint alignment; add weight only after hitting clean reps without compensation.';
    }
    if (equipment === 'dumbbell') {
      return 'Start with light 1–3 kg dumbbells, nail mind-muscle connection, then bump load modestly every 1–2 weeks.';
    }
    return 'Master clean bodyweight reps and smooth breathing before holding light 1–2 kg dumbbells.';
  }
  if (matched?.recommendedTipsZh) return matched.recommendedTipsZh;
  if (equipment === 'barbell') {
    return '先用空槓或輕配重專注標準關節角度，完成所有目標次數且無代償再小幅加重。';
  }
  if (equipment === 'dumbbell') {
    return '建議從 1–3kg 輕啞鈴開始，掌握目標肌群發力後再每 1–2 週微調增加重量。';
  }
  return '先以純徒手穩定控制呼吸與姿勢，完全無腰痠／聳肩後可手持 1–2kg 啞鈴進階。';
}

export function parseVideoWorkoutText(
  rawText: string,
  allExercises: Exercise[],
  lang: AppLanguage = 'zh-TW'
): VideoWorkoutExercise[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 2);

  const items: VideoWorkoutExercise[] = [];
  const now = Date.now();

  lines.forEach((origLine, idx) => {
    let line = origLine;

    let timestampSec: number | undefined;
    const tsMatch = line.match(/(?:^|[\s([【])(\d{1,2}:[0-5]\d(?::[0-5]\d)?)(?:[\s)\]]*[-–—|:]\s*|\s+)/);
    if (tsMatch) {
      timestampSec = parseTimestampToSeconds(tsMatch[1]);
      line = line.replace(tsMatch[0], ' ').trim();
    }

    line = line
      .replace(/^(?:第\s*\d+\s*[個組項節]|\d+[.)、:\s]+|[①②③④⑤⑥⑦⑧⑨⑩•\-*▪▶]+\s*)/, '')
      .trim();

    if (!line || SKIP_CHAPTER_REGEX.test(line)) return;

    let sets = 2;
    let trackingMode: 'reps' | 'time' = 'reps';
    let targetReps: number | undefined;
    let targetDurationSec: number | undefined;
    let suggestedWeightKg: number | undefined;

    const sxTimeMatch = line.match(
      /(\d{1,2})\s*(?:組|sets?)?\s*[x×*]\s*(\d{1,3})\s*(秒|s|sec|secs|seconds|分|分鐘|min|mins)/i
    );
    if (sxTimeMatch) {
      sets = Math.min(8, Math.max(1, Number(sxTimeMatch[1])));
      const val = Number(sxTimeMatch[2]);
      const unit = sxTimeMatch[3].toLowerCase();
      trackingMode = 'time';
      targetDurationSec = unit.startsWith('m') || unit.includes('分') ? val * 60 : val;
      line = line.replace(sxTimeMatch[0], ' ').trim();
    } else {
      const sxRepsMatch = line.match(
        /(\d{1,2})\s*(?:組|sets?)?\s*[x×*]\s*(\d{1,3})\s*(?:下|次|reps?)?/i
      );
      if (sxRepsMatch) {
        sets = Math.min(8, Math.max(1, Number(sxRepsMatch[1])));
        targetReps = Math.min(100, Math.max(1, Number(sxRepsMatch[2])));
        trackingMode = 'reps';
        line = line.replace(sxRepsMatch[0], ' ').trim();
      } else {
        const setsOnly = line.match(/(\d{1,2})\s*(?:組|sets?)/i);
        if (setsOnly) {
          sets = Math.min(8, Math.max(1, Number(setsOnly[1])));
          line = line.replace(setsOnly[0], ' ').trim();
        }
        const timeMatch = line.match(
          /(\d{1,3})\s*(秒鐘?|secs?|seconds?|s\b|分鐘?|mins?)/i
        );
        if (timeMatch) {
          const val = Number(timeMatch[1]);
          const unit = timeMatch[2].toLowerCase();
          trackingMode = 'time';
          targetDurationSec = unit.startsWith('m') || unit.includes('分') ? val * 60 : val;
          line = line.replace(timeMatch[0], ' ').trim();
        } else {
          const repsMatch = line.match(/(\d{1,3})\s*(?:下|次|reps?)/i);
          if (repsMatch) {
            trackingMode = 'reps';
            targetReps = Math.min(100, Math.max(1, Number(repsMatch[1])));
            line = line.replace(repsMatch[0], ' ').trim();
          }
        }
      }
    }

    const weightMatch = line.match(/(\d+(?:\.\d+)?)\s*(kg|公斤|lb|磅)/i);
    if (weightMatch) {
      const val = Number(weightMatch[1]);
      const unit = weightMatch[2].toLowerCase();
      suggestedWeightKg =
        unit === 'lb' || unit === '磅'
          ? Math.round((val / 2.20462) * 10) / 10
          : val;
      line = line.replace(weightMatch[0], ' ').trim();
    }

    const equipment = detectEquipment(origLine);
    const cleanedName = line
      .replace(/^[\s\-–—:|/、]+|[\s\-–—:|/、()（）]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleanedName || cleanedName.length < 2) return;

    const matched = matchBuiltInExercise(cleanedName, allExercises);

    items.push({
      id: `vwe_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      nameZh: lang === 'en' ? matched?.nameEn || cleanedName : cleanedName,
      nameEn: matched?.nameEn,
      matchedExerciseId: matched?.id,
      timestampSec,
      trackingMode,
      sets,
      targetReps: trackingMode === 'reps' ? targetReps ?? 12 : undefined,
      targetDurationSec: trackingMode === 'time' ? targetDurationSec ?? 45 : undefined,
      equipment,
      suggestedWeightKg,
      weightProgressionTipZh: defaultProgressionTip(equipment, matched, lang),
      formCueZh: lang === 'en' ? undefined : matched?.formSteps.cueZh,
      commonMistakeZh: lang === 'en' ? undefined : matched?.commonErrors[0]?.mistakeZh,
    });
  });

  return items;
}

interface GeminiExtractedExercise {
  nameZh?: string;
  nameEn?: string;
  timestampSec?: number | null;
  trackingMode?: string;
  sets?: number;
  targetReps?: number | null;
  targetDurationSec?: number | null;
  equipment?: string;
  formCueZh?: string;
  commonMistakeZh?: string;
  weightProgressionTipZh?: string;
}

interface GeminiVideoExtractionResponse {
  title?: string;
  postureTags?: string[];
  exercises?: GeminiExtractedExercise[];
}

export async function extractWorkoutFromVideoWithGemini(
  videoUrl: string,
  apiKey: string,
  allExercises: Exercise[],
  lang: AppLanguage = 'zh-TW'
): Promise<{
  title?: string;
  postureTags: PostureIssueId[];
  exercises: VideoWorkoutExercise[];
}> {
  const isEn = lang === 'en';
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error(
      isEn
        ? 'Please enter your Gemini API Key first (stored strictly on this device).'
        : '請先填寫你的 Gemini API Key（僅存於本機裝置）'
    );
  }

  const { url: canonicalUrl, youtubeId } = normalizeVideoUrl(videoUrl);
  if (!youtubeId) {
    throw new Error(
      isEn
        ? 'AI direct video parsing requires a public YouTube URL; for other platforms paste the description/chapters for free instant parsing.'
        : 'AI 直接看片功能僅支援公開的 YouTube 影片連結；其他平台影片請貼上簡介或動作清單進行免費解析！'
    );
  }

  const prompt = isEn
    ? `Analyze this YouTube posture or workout follow-along video and extract all exercises cleanly in English.
For each exercise provide:
1. nameZh: Concise English exercise name
2. nameEn: Standard exercise name in English
3. timestampSec: Starting timestamp in whole seconds (null if unclear)
4. trackingMode: "time" for timed holds/stretches (e.g., 30s, 45s), otherwise "reps"
5. sets: Recommended sets (integer 1–5; typically 1–2 per circuit)
6. targetReps: Target reps when trackingMode is "reps", else null
7. targetDurationSec: Target duration seconds when trackingMode is "time", else null
8. equipment: "bodyweight", "dumbbell", or "barbell"
9. formCueZh: 1 crisp key form cue in English
10. commonMistakeZh: 1 common mistake warning in English (e.g., shrugging traps, low-back arch)
11. weightProgressionTipZh: 1 short safe tip in English for progressing to light home dumbbells (1–5 kg) or barbell.
Also tag applicable postureTags ("rounded_shoulders", "forward_head", "anterior_pelvic_tilt", "pelvic_asymmetry").`
    : `請分析這支 YouTube 健身或體態矯正教學影片，列出裡面教學／跟練的所有動作清單（使用繁體中文，保留常用英文動作名於 nameEn）。
對每個動作請盡可能整理：
1. nameZh：動作名稱（繁體中文）
2. nameEn：英文動作名（可選）
3. timestampSec：動作在影片出現的起始秒數（整數，無則 null）
4. trackingMode：若影片是計時維持或伸展（如 30秒、45秒）填 "time"，若是算次數（如 12下）填 "reps"
5. sets：建議組數（1-5 的整數，跟練影片若一輪通常填 1 或 2）
6. targetReps：若是 reps 模式填目標次數，否則 null
7. targetDurationSec：若是 time 模式填目標秒數（如 30、45），否則 null
8. equipment：目前影片用的器材，"bodyweight"、"dumbbell" 或 "barbell"
9. formCueZh：1 句最重要的姿勢發力要領（繁體中文）
10. commonMistakeZh：1 句最常見錯誤提醒（例如聳肩、凹腰代償）
11. weightProgressionTipZh：給想在家進階使用輕啞鈴（1-5kg）或槓鈴的簡短安全加負重建議（繁體中文）

同時評估整支影片適合哪些體態問題（postureTags 可選值："rounded_shoulders", "forward_head", "anterior_pelvic_tilt", "pelvic_asymmetry"）。`;

  const responseSchema = {
    type: 'object',
    properties: {
      title: { type: 'string' },
      postureTags: {
        type: 'array',
        items: { type: 'string' },
      },
      exercises: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            nameZh: { type: 'string' },
            nameEn: { type: 'string' },
            timestampSec: { type: ['integer', 'null'] },
            trackingMode: { type: 'string', enum: ['reps', 'time'] },
            sets: { type: 'integer' },
            targetReps: { type: ['integer', 'null'] },
            targetDurationSec: { type: ['integer', 'null'] },
            equipment: {
              type: 'string',
              enum: ['bodyweight', 'dumbbell', 'barbell'],
            },
            formCueZh: { type: 'string' },
            commonMistakeZh: { type: 'string' },
            weightProgressionTipZh: { type: 'string' },
          },
          required: ['nameZh', 'trackingMode', 'sets', 'equipment'],
        },
      },
    },
    required: ['exercises'],
  };

  const res = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/interactions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cleanKey,
      },
      body: JSON.stringify({
        model: 'gemini-4-hydrogen',
        store: false,
        input: [
          { type: 'text', text: prompt },
          { type: 'video', uri: canonicalUrl },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: responseSchema,
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    if (isGeminiLocationUnsupportedError(res.status, errText)) {
      throw new Error(
        isEn
          ? 'Gemini API is not supported in your current region (e.g. Hong Kong). Switch to "No Key: Paste Chapters / List" or add exercises manually.'
          : '目前所在地區（如香港）不支援 Gemini 雲端 API。請切換至「免金鑰：貼上簡介／時間軸」或點擊「+ 新增動作」手動加入！'
      );
    }
    throw new Error(
      isEn ? `Gemini video analysis failed (${res.status}): ${errText}` : `Gemini 影片解析失敗 (${res.status})：${errText}`
    );
  }

  const data = (await res.json()) as {
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; text?: string }>;
    }>;
    output_text?: string;
  };

  const outputSteps = (data.steps ?? []).filter((s) => s.type === 'model_output');
  const lastStep = outputSteps[outputSteps.length - 1];
  const rawJson =
    lastStep?.content
      ?.filter((c) => c.type === 'text' && typeof c.text === 'string')
      .map((c) => c.text!)
      .join('') ||
    data.output_text ||
    '';

  if (!rawJson.trim()) {
    throw new Error(
      isEn
        ? 'AI returned no exercise list. Ensure the YouTube video is public or paste the description to parse freely.'
        : 'AI 未回傳動作清單，請確認影片為公開 YouTube 連結或改用貼上簡介解析。'
    );
  }

  const parsed = JSON.parse(rawJson) as GeminiVideoExtractionResponse;
  const rawList = Array.isArray(parsed.exercises) ? parsed.exercises : [];

  const validPostureSet = new Set<PostureIssueId>([
    'rounded_shoulders',
    'forward_head',
    'anterior_pelvic_tilt',
    'pelvic_asymmetry',
  ]);
  const postureTags = (parsed.postureTags ?? []).filter((t): t is PostureIssueId =>
    validPostureSet.has(t as PostureIssueId)
  );

  const now = Date.now();
  const exercises: VideoWorkoutExercise[] = rawList
    .filter((item) => item.nameZh && item.nameZh.trim().length > 0)
    .map((item, idx) => {
      const nameZh = item.nameZh!.trim();
      const matched =
        matchBuiltInExercise(nameZh, allExercises) ??
        (item.nameEn ? matchBuiltInExercise(item.nameEn, allExercises) : undefined);

      const trackingMode: 'reps' | 'time' =
        item.trackingMode === 'time' ? 'time' : 'reps';
      const equipment: 'bodyweight' | 'dumbbell' | 'barbell' =
        item.equipment === 'barbell'
          ? 'barbell'
          : item.equipment === 'dumbbell'
          ? 'dumbbell'
          : 'bodyweight';

      return {
        id: `vwe_ai_${now}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        nameZh,
        nameEn: item.nameEn?.trim() || matched?.nameEn,
        matchedExerciseId: matched?.id,
        timestampSec:
          typeof item.timestampSec === 'number' && item.timestampSec >= 0
            ? Math.round(item.timestampSec)
            : undefined,
        trackingMode,
        sets: Math.min(8, Math.max(1, Math.round(item.sets ?? 2))),
        targetReps:
          trackingMode === 'reps'
            ? Math.min(100, Math.max(1, Math.round(item.targetReps ?? 12)))
            : undefined,
        targetDurationSec:
          trackingMode === 'time'
            ? Math.min(300, Math.max(5, Math.round(item.targetDurationSec ?? 45)))
            : undefined,
        equipment,
        weightProgressionTipZh:
          item.weightProgressionTipZh?.trim() ||
          defaultProgressionTip(equipment, matched),
        formCueZh: item.formCueZh?.trim() || matched?.formSteps.cueZh,
        commonMistakeZh:
          item.commonMistakeZh?.trim() || matched?.commonErrors[0]?.mistakeZh,
      };
    });

  return {
    title: parsed.title?.trim() || undefined,
    postureTags,
    exercises,
  };
}
