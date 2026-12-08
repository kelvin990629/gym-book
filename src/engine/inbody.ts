import { BodyStatEntry } from '../types';

export interface InBodyDeltas {
  weightKg?: number;
  skeletalMuscleMassKg?: number;
  bodyFatMassKg?: number;
  bodyFatPct?: number;
  inbodyScore?: number;
  visceralFatLevel?: number;
  bmrKcal?: number;
}

export interface InBodySymmetryReport {
  leftArmKg?: number;
  rightArmKg?: number;
  armDiffPct?: number;
  leftLegKg?: number;
  rightLegKg?: number;
  legDiffPct?: number;
  trunkKg?: number;
  upperLowerNoteZh?: string;
  imbalanceAlertsZh: string[];
}

export interface InBodyAnalysisReport {
  totalCount: number;
  inbodyCount: number;
  latest: BodyStatEntry;
  previous?: BodyStatEntry;
  first?: BodyStatEntry;
  deltas?: InBodyDeltas;
  bodyType?: {
    code: 'D' | 'I' | 'C';
    labelZh: string;
    detailZh: string;
  };
  cycleVerdict?: {
    code: 'recomp' | 'lean_bulk' | 'dirty_bulk' | 'good_cut' | 'muscle_loss' | 'stable';
    titleZh: string;
    detailZh: string;
  };
  ffmKg?: number;
  ffmi?: {
    value: number;
    labelZh: string;
  };
  nutritionTargets?: {
    bmrKcal: number;
    estimatedTdeeKcal: number;
    leanBulkKcal: number;
    cutKcal: number;
    proteinMinG: number;
    proteinMaxG: number;
  };
  symmetry?: InBodySymmetryReport;
  ecwStatus?: {
    ratio: number;
    level: 'normal' | 'elevated' | 'low';
    noteZh: string;
  };
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function stripReferenceRanges(input: string): string {
  // Remove bracketed reference ranges such as (28.5 - 34.9) or [10.0~20.0]
  return input
    .replace(/\([^)]*\d+[^)]*[-~–—][^)]*\)/g, ' ')
    .replace(/\[[^\]]*\d+[^\]]*[-~–—][^\]]*\]/g, ' ')
    .replace(/（[^）]*\d+[^）]*[-~–—][^）]*）/g, ' ');
}

function extractFirstNumber(
  text: string,
  patterns: RegExp[],
  minVal: number,
  maxVal: number
): number | undefined {
  for (const re of patterns) {
    const m = text.match(re);
    if (m && m[1]) {
      const val = Number(m[1].replace(',', '.'));
      if (Number.isFinite(val) && val >= minVal && val <= maxVal) {
        return val;
      }
    }
  }
  return undefined;
}

/**
 * Parses text copied from 24/7 Fitness InBody paper reports (via iPhone Live Text)
 * or InBody App summaries in Traditional Chinese, Simplified Chinese, or English.
 */
export function parseInBodyRawText(rawText: string): Partial<BodyStatEntry> {
  const cleaned = stripReferenceRanges(rawText).replace(/\r/g, '\n');
  const out: Partial<BodyStatEntry> = {
    source: 'inbody',
    gymLocation: '24/7 Fitness',
  };

  // Date: YYYY-MM-DD / YYYY.MM.DD / YYYY/MM/DD
  const dateMatch = cleaned.match(/(20\d{2})[./-](\d{1,2})[./-](\d{1,2})/);
  if (dateMatch) {
    const y = dateMatch[1];
    const m = dateMatch[2].padStart(2, '0');
    const d = dateMatch[3].padStart(2, '0');
    out.date = `${y}-${m}-${d}`;
  }

  out.heightCm = extractFirstNumber(
    cleaned,
    [/(?:身高|Height)[^\d\n]{0,16}(\d{2,3}(?:\.\d+)?)\s*(?:cm|公分)?/i],
    120,
    230
  );

  out.weightKg = extractFirstNumber(
    cleaned,
    [
      /(?:體重|体重|Weight)[^\d\n]{0,20}(\d{2,3}(?:\.\d+)?)\s*(?:kg|公斤)?/i,
    ],
    30,
    250
  );

  out.skeletalMuscleMassKg = extractFirstNumber(
    cleaned,
    [
      /(?:骨骼肌重|骨骼肌量|骨骼肌|SMM|Skeletal\s*Muscle\s*Mass)[^\d\n]{0,20}(\d{1,3}(?:\.\d+)?)\s*(?:kg)?/i,
    ],
    10,
    120
  );

  // Put Body Fat Mass before PBF carefully
  out.bodyFatMassKg = extractFirstNumber(
    cleaned,
    [
      /(?:體脂肪重|體脂肪量|体脂肪|BFM|Body\s*Fat\s*Mass)[^\d\n]{0,20}(\d{1,2}(?:\.\d+)?)\s*(?:kg|公斤)/i,
      /(?:體脂肪重|體脂肪量|BFM|Body\s*Fat\s*Mass)[^\d\n%]{0,16}(\d{1,2}(?:\.\d+)?)(?!\s*%)/i,
    ],
    1,
    120
  );

  out.bodyFatPct = extractFirstNumber(
    cleaned,
    [
      /(?:體脂率|體脂肪率|体脂率|PBF|Percent\s*Body\s*Fat)[^\d\n]{0,20}(\d{1,2}(?:\.\d+)?)\s*%?/i,
    ],
    2,
    65
  );

  out.bmi = extractFirstNumber(
    cleaned,
    [/(?:BMI|身體質量指數)[^\d\n]{0,16}(\d{1,2}(?:\.\d+)?)/i],
    10,
    60
  );

  out.inbodyScore = extractFirstNumber(
    cleaned,
    [/(?:InBody\s*分數|InBody\s*評分|InBody\s*Score|綜合評估|健康評分)[^\d\n]{0,20}(\d{2,3})(?:\s*\/\s*100|\s*分|\s*pts?)?/i],
    20,
    115
  );

  out.visceralFatLevel = extractFirstNumber(
    cleaned,
    [/(?:內臟脂肪等級|內臟脂肪指數|內臟脂肪|Visceral\s*Fat(?:\s*Level)?|VFL)[^\d\n]{0,20}(?:Level\s*)?(\d{1,2}(?:\.\d+)?)/i],
    1,
    30
  );

  out.bmrKcal = extractFirstNumber(
    cleaned,
    [/(?:基礎代謝率|基礎代謝|BMR|Basal\s*Metabolic\s*Rate)[^\d\n]{0,20}(\d{3,4})\s*(?:kcal|大卡)?/i],
    800,
    4500
  );

  out.whr = extractFirstNumber(
    cleaned,
    [/(?:腰臀比|腰臀圍比|WHR|Waist[-\s]*Hip\s*Ratio)[^\d\n]{0,16}(0\.\d{2}|1\.\d{2})/i],
    0.5,
    1.5
  );

  out.totalBodyWaterKg = extractFirstNumber(
    cleaned,
    [/(?:身體總水分|總水分|TBW|Total\s*Body\s*Water)[^\d\n]{0,20}(\d{2}(?:\.\d+)?)/i],
    15,
    90
  );

  out.proteinKg = extractFirstNumber(
    cleaned,
    [/(?:蛋白質|Protein)[^\d\n]{0,16}(\d{1,2}(?:\.\d+)?)/i],
    3,
    30
  );

  out.mineralsKg = extractFirstNumber(
    cleaned,
    [/(?:無機鹽|礦物質|Minerals)[^\d\n]{0,16}(\d(?:\.\d+)?)/i],
    1,
    12
  );

  out.ecwRatio = extractFirstNumber(
    cleaned,
    [/(?:ECW\s*\/\s*TBW|細胞外水分比(?:率)?|水分比率)[^\d\n]{0,20}(0\.\d{3})/i],
    0.3,
    0.48
  );

  out.muscleControlKg = extractFirstNumber(
    cleaned,
    [/(?:肌肉控制|Muscle\s*Control)[^\d\n+-]{0,16}([+-]?\d{1,2}(?:\.\d+)?)/i],
    -40,
    50
  );

  out.fatControlKg = extractFirstNumber(
    cleaned,
    [/(?:脂肪控制|Fat\s*Control)[^\d\n+-]{0,16}([+-]?\d{1,2}(?:\.\d+)?)/i],
    -60,
    40
  );

  // Segmental Lean Mass
  out.segLeanLeftArmKg = extractFirstNumber(
    cleaned,
    [/(?:左上肢|左臂|Left\s*Arm)[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*(?:kg)?/i],
    0.5,
    15
  );
  out.segLeanRightArmKg = extractFirstNumber(
    cleaned,
    [/(?:右上肢|右臂|Right\s*Arm)[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*(?:kg)?/i],
    0.5,
    15
  );
  out.segLeanTrunkKg = extractFirstNumber(
    cleaned,
    [/(?:軀幹|躯干|Trunk)[^\d\n]{0,20}(\d{1,2}(?:\.\d+)?)\s*(?:kg)?/i],
    8,
    60
  );
  out.segLeanLeftLegKg = extractFirstNumber(
    cleaned,
    [/(?:左下肢|左腿|Left\s*Leg)[^\d\n]{0,20}(\d{1,2}(?:\.\d+)?)\s*(?:kg)?/i],
    2,
    30
  );
  out.segLeanRightLegKg = extractFirstNumber(
    cleaned,
    [/(?:右下肢|右腿|Right\s*Leg)[^\d\n]{0,20}(\d{1,2}(?:\.\d+)?)\s*(?:kg)?/i],
    2,
    30
  );

  return out;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuote = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuote && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuote = !inQuote;
      }
    } else if (ch === delimiter && !inQuote) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

/**
 * Parses CSV or TSV exported from GymBook, LookinBody, or custom spreadsheets.
 */
export function parseInBodyCsv(csvText: string): BodyStatEntry[] {
  const clean = csvText.replace(/^\uFEFF/, '').trim();
  if (!clean) return [];
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const headers = splitCsvLine(lines[0], delimiter).map((h) => h.toLowerCase());

  const findCol = (keywords: string[]): number =>
    headers.findIndex((h) => keywords.some((kw) => h.includes(kw)));

  const idxDate = findCol(['日期', 'date', 'test date']);
  const idxLoc = findCol(['地點', '健身房', 'gym', 'location']);
  const idxHeight = findCol(['身高', 'height']);
  const idxWeight = findCol(['體重', '体重', 'weight']);
  const idxSmm = findCol(['骨骼肌', 'smm', 'skeletal muscle']);
  const idxBfm = findCol(['體脂肪重', '體脂重', 'bfm', 'body fat mass']);
  const idxPbf = findCol(['體脂率', '體脂肪率', 'pbf', 'percent body fat']);
  const idxBmi = findCol(['bmi']);
  const idxScore = findCol(['分數', '評分', 'score']);
  const idxVfl = findCol(['內臟脂肪', 'visceral', 'vfl']);
  const idxBmr = findCol(['基礎代謝', 'bmr']);
  const idxWhr = findCol(['腰臀比', 'whr']);
  const idxTbw = findCol(['總水分', 'tbw']);
  const idxEcw = findCol(['ecw']);
  const idxLA = findCol(['左上肢', 'left arm']);
  const idxRA = findCol(['右上肢', 'right arm']);
  const idxTr = findCol(['軀幹', 'trunk']);
  const idxLL = findCol(['左下肢', 'left leg']);
  const idxRL = findCol(['右下肢', 'right leg']);
  const idxNote = findCol(['備註', 'note']);

  if (idxWeight === -1) return [];

  const parseNum = (cells: string[], idx: number): number | undefined => {
    if (idx < 0 || idx >= cells.length) return undefined;
    const raw = cells[idx].replace(/[^\d.-]/g, '');
    if (!raw) return undefined;
    const n = Number(raw);
    return Number.isFinite(n) ? n : undefined;
  };

  const results: BodyStatEntry[] = [];
  const now = Date.now();

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i], delimiter);
    const weightKg = parseNum(cells, idxWeight);
    if (!weightKg || weightKg <= 0) continue;

    let dateStr =
      idxDate >= 0 && cells[idxDate]
        ? cells[idxDate].replace(/\//g, '-').replace(/\./g, '-').slice(0, 10)
        : new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      dateStr = new Date().toISOString().slice(0, 10);
    }

    results.push({
      id: `inbody_csv_${now}_${i}`,
      date: dateStr,
      source: 'inbody',
      gymLocation: idxLoc >= 0 && cells[idxLoc] ? cells[idxLoc] : '24/7 Fitness',
      heightCm: parseNum(cells, idxHeight),
      weightKg,
      skeletalMuscleMassKg: parseNum(cells, idxSmm),
      bodyFatMassKg: parseNum(cells, idxBfm),
      bodyFatPct: parseNum(cells, idxPbf),
      bmi: parseNum(cells, idxBmi),
      inbodyScore: parseNum(cells, idxScore),
      visceralFatLevel: parseNum(cells, idxVfl),
      bmrKcal: parseNum(cells, idxBmr),
      whr: parseNum(cells, idxWhr),
      totalBodyWaterKg: parseNum(cells, idxTbw),
      ecwRatio: parseNum(cells, idxEcw),
      segLeanLeftArmKg: parseNum(cells, idxLA),
      segLeanRightArmKg: parseNum(cells, idxRA),
      segLeanTrunkKg: parseNum(cells, idxTr),
      segLeanLeftLegKg: parseNum(cells, idxLL),
      segLeanRightLegKg: parseNum(cells, idxRL),
      note: idxNote >= 0 && cells[idxNote] ? cells[idxNote] : undefined,
      createdAt: now + i,
    });
  }

  return results.sort((a, b) => a.date.localeCompare(b.date));
}

export function generateInBodyCsvTemplate(): string {
  const bom = '\uFEFF';
  const header =
    '日期,地點,身高(cm),體重(kg),骨骼肌重(kg),體脂肪重(kg),體脂率(%),BMI,InBody分數,內臟脂肪等級,基礎代謝(kcal),腰臀比,ECW/TBW,左上肢(kg),右上肢(kg),軀幹(kg),左下肢(kg),右下肢(kg),備註';
  const row1 =
    '2026-10-15,24/7 Fitness,175,73.5,33.2,13.6,18.5,24.0,78,6,1690,0.86,0.381,3.15,3.22,26.1,8.85,8.92,開始增肌週期前基準';
  const row2 =
    '2026-12-01,24/7 Fitness,175,74.2,34.6,12.2,16.4,24.2,83,5,1728,0.84,0.379,3.31,3.35,27.0,9.18,9.24,6週訓練後進步';
  return `${bom}${header}\n${row1}\n${row2}`;
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('無法讀取圖片'));
    reader.readAsDataURL(file);
  });
}

/**
 * Calls Gemini Vision directly from the browser using the user's local Gemini API Key
 * to extract structured fields from a 24/7 Fitness InBody paper report or App screenshot.
 */
export async function extractInBodyFromImageWithGemini(
  file: File,
  apiKey: string
): Promise<Partial<BodyStatEntry>> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('請先輸入 Gemini API Key');
  }

  const base64 = await fileToBase64(file);
  const mimeType = file.type || 'image/jpeg';

  const prompt = `You are reading an InBody body composition report photo or app screenshot (typically from 24/7 Fitness Hong Kong/Taiwan).
Extract ONLY the actual measured values (NEVER extract the normal reference range inside parentheses/brackets).
Return a JSON object with these exact keys (omit or set null for any field not clearly visible):
{
  "date": "YYYY-MM-DD",
  "heightCm": number,
  "weightKg": number,
  "skeletalMuscleMassKg": number,
  "bodyFatMassKg": number,
  "bodyFatPct": number,
  "bmi": number,
  "inbodyScore": number,
  "visceralFatLevel": number,
  "bmrKcal": number,
  "whr": number,
  "totalBodyWaterKg": number,
  "proteinKg": number,
  "mineralsKg": number,
  "ecwRatio": number,
  "muscleControlKg": number,
  "fatControlKg": number,
  "segLeanLeftArmKg": number,
  "segLeanRightArmKg": number,
  "segLeanTrunkKg": number,
  "segLeanLeftLegKg": number,
  "segLeanRightLegKg": number
}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      cleanKey
    )}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: base64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.1,
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini 圖片辨識失敗 (${res.status})：${errText}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('AI 未能從圖片辨識出資料，請確認圖片清晰或改用「原況文字貼上」。');
  }

  const parsed = JSON.parse(text) as Record<string, unknown>;
  const num = (k: string): number | undefined => {
    const v = parsed[k];
    return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
  };

  return {
    source: 'inbody',
    gymLocation: '24/7 Fitness',
    date: typeof parsed.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
      ? parsed.date
      : undefined,
    heightCm: num('heightCm'),
    weightKg: num('weightKg'),
    skeletalMuscleMassKg: num('skeletalMuscleMassKg'),
    bodyFatMassKg: num('bodyFatMassKg'),
    bodyFatPct: num('bodyFatPct'),
    bmi: num('bmi'),
    inbodyScore: num('inbodyScore'),
    visceralFatLevel: num('visceralFatLevel'),
    bmrKcal: num('bmrKcal'),
    whr: num('whr'),
    totalBodyWaterKg: num('totalBodyWaterKg'),
    proteinKg: num('proteinKg'),
    mineralsKg: num('mineralsKg'),
    ecwRatio: num('ecwRatio'),
    muscleControlKg: num('muscleControlKg'),
    fatControlKg: num('fatControlKg'),
    segLeanLeftArmKg: num('segLeanLeftArmKg'),
    segLeanRightArmKg: num('segLeanRightArmKg'),
    segLeanTrunkKg: num('segLeanTrunkKg'),
    segLeanLeftLegKg: num('segLeanLeftLegKg'),
    segLeanRightLegKg: num('segLeanRightLegKg'),
  };
}

/**
 * Generates deep body-composition insights, C/I/D shape diagnosis, FFMI, TDEE/Protein,
 * segmental muscle symmetry analysis, and cycle progression verdict.
 */
export function analyzeInBodyHistory(
  entries: BodyStatEntry[],
  fallbackHeightCm?: number,
  daysPerWeek = 4
): InBodyAnalysisReport | null {
  if (entries.length === 0) return null;

  const sorted = [...entries].sort((a, b) =>
    a.date === b.date ? a.createdAt - b.createdAt : a.date.localeCompare(b.date)
  );
  const inbodyEntries = sorted.filter(
    (e) =>
      e.source === 'inbody' ||
      e.skeletalMuscleMassKg !== undefined ||
      e.bodyFatMassKg !== undefined ||
      e.inbodyScore !== undefined
  );

  const latest = sorted[sorted.length - 1];
  const previous = sorted.length >= 2 ? sorted[sorted.length - 2] : undefined;
  const first = sorted.length >= 2 ? sorted[0] : undefined;

  const diff = (a?: number, b?: number) =>
    a !== undefined && b !== undefined ? round1(a - b) : undefined;

  const deltas: InBodyDeltas | undefined = previous
    ? {
        weightKg: diff(latest.weightKg, previous.weightKg),
        skeletalMuscleMassKg: diff(latest.skeletalMuscleMassKg, previous.skeletalMuscleMassKg),
        bodyFatMassKg: diff(latest.bodyFatMassKg, previous.bodyFatMassKg),
        bodyFatPct: diff(latest.bodyFatPct, previous.bodyFatPct),
        inbodyScore: diff(latest.inbodyScore, previous.inbodyScore),
        visceralFatLevel: diff(latest.visceralFatLevel, previous.visceralFatLevel),
        bmrKcal:
          latest.bmrKcal !== undefined && previous.bmrKcal !== undefined
            ? Math.round(latest.bmrKcal - previous.bmrKcal)
            : undefined,
      }
    : undefined;

  // 1. C/I/D Body Composition Shape Classification
  let bodyType: InBodyAnalysisReport['bodyType'];
  if (latest.skeletalMuscleMassKg !== undefined && latest.weightKg > 0) {
    const smmPct = (latest.skeletalMuscleMassKg / latest.weightKg) * 100;
    const pbf =
      latest.bodyFatPct ??
      (latest.bodyFatMassKg !== undefined
        ? (latest.bodyFatMassKg / latest.weightKg) * 100
        : undefined);

    if (smmPct >= 44 && (pbf === undefined || pbf <= 20)) {
      bodyType = {
        code: 'D',
        labelZh: 'D 型體態 · 運動員健美型',
        detailZh: `骨骼肌佔體重 ${smmPct.toFixed(1)}%（極高肌肉比例）且體脂控制得宜，是最理想的運動體組成曲線。`,
      };
    } else if (smmPct < 39 && (pbf === undefined || pbf >= 22)) {
      bodyType = {
        code: 'C',
        labelZh: 'C 型體態 · 需體態重組型',
        detailZh: `目前骨骼肌比例 (${smmPct.toFixed(1)}%) 相對體脂偏低，建議高蛋白飲食搭配漸進重訓，優先增肌同時控制熱量。`,
      };
    } else {
      bodyType = {
        code: 'I',
        labelZh: 'I 型體態 · 標準均衡型',
        detailZh: `體重、骨骼肌比例 (${smmPct.toFixed(1)}%) 與體脂處於均衡軌道；持續保持蛋白質與複合動作漸進即可向 D 型邁進！`,
      };
    }
  }

  // 2. Cycle Verdict between latest & previous
  let cycleVerdict: InBodyAnalysisReport['cycleVerdict'];
  if (previous && deltas) {
    const dSmm = deltas.skeletalMuscleMassKg;
    const dBfm = deltas.bodyFatMassKg;
    const dW = deltas.weightKg ?? 0;

    if (dSmm !== undefined && dBfm !== undefined) {
      if (dSmm >= 0.2 && dBfm <= -0.2) {
        cycleVerdict = {
          code: 'recomp',
          titleZh: '完美體態重組 (Body Recomposition)',
          detailZh: `骨骼肌 +${dSmm} kg 的同時脂肪 -${Math.abs(dBfm)} kg！證明目前訓練量、睡眠與蛋白質攝取完全命中甜點。`,
        };
      } else if (dSmm >= 0.2 && dBfm > -0.2 && dSmm >= Math.max(0.1, dBfm)) {
        cycleVerdict = {
          code: 'lean_bulk',
          titleZh: '高品質乾淨增肌 (Lean Bulk)',
          detailZh: `總重增加中肌肉漲幅 (+${dSmm} kg) 優於脂肪 (${dBfm >= 0 ? '+' : ''}${dBfm} kg)，繼續維持 200–300 kcal 溫和熱量盈餘。`,
        };
      } else if (dSmm > 0 && dBfm > dSmm * 1.4 && dBfm >= 0.5) {
        cycleVerdict = {
          code: 'dirty_bulk',
          titleZh: '脂肪增幅高於肌肉（熱量盈餘偏高）',
          detailZh: `近期脂肪增加 +${dBfm} kg 大於骨骼肌 +${dSmm} kg，建議每日熱量微調下修 150–250 kcal 讓增肌更純淨。`,
        };
      } else if (dBfm <= -0.3 && dSmm >= -0.2) {
        cycleVerdict = {
          code: 'good_cut',
          titleZh: '精準減脂保肌成功 (Quality Cut)',
          detailZh: `體脂下降 ${dBfm} kg 而骨骼肌成功保留 (${dSmm >= 0 ? '+' : ''}${dSmm} kg)，減脂配速非常健康！`,
        };
      } else if (dSmm <= -0.4 && dW < 0) {
        cycleVerdict = {
          code: 'muscle_loss',
          titleZh: '掉肌警訊：瘦體重流失偏高',
          detailZh: `骨骼肌下降 ${dSmm} kg！請檢查是否熱量赤字過大、蛋白質低於 1.8g/kg，或重訓重量掉太多。`,
        };
      } else {
        cycleVerdict = {
          code: 'stable',
          titleZh: '體組成維持期（變化微小）',
          detailZh: '各項數據波動在機器誤差範圍內；若目標為增肌或減脂，可微調每日熱量 ±250 kcal 並檢視課表漸進超負荷。',
        };
      }
    }
  }

  // 3. FFM & FFMI
  const heightCm = latest.heightCm ?? fallbackHeightCm;
  let ffmKg: number | undefined;
  let ffmi: InBodyAnalysisReport['ffmi'];

  if (latest.bodyFatMassKg !== undefined) {
    ffmKg = round1(latest.weightKg - latest.bodyFatMassKg);
  } else if (latest.bodyFatPct !== undefined) {
    ffmKg = round1(latest.weightKg * (1 - latest.bodyFatPct / 100));
  }

  if (ffmKg !== undefined && heightCm && heightCm > 100) {
    const hM = heightCm / 100;
    const val = round1(ffmKg / (hM * hM) + 6.1 * (1.8 - hM));
    let labelZh = '一般健身水準';
    if (val >= 24) labelZh = '自然健美高階體格';
    else if (val >= 22) labelZh = '優秀重訓運動員體格';
    else if (val >= 20) labelZh = '中階規律重訓體格';
    else if (val < 18) labelZh = '具極大增肌潛力區間';
    ffmi = { value: val, labelZh };
  }

  // 4. Nutrition Targets from BMR
  const bmrKcal =
    latest.bmrKcal ??
    (ffmKg !== undefined ? Math.round(370 + 21.6 * ffmKg) : Math.round(latest.weightKg * 22.5));
  const actFactor = daysPerWeek >= 5 ? 1.55 : daysPerWeek >= 3 ? 1.45 : 1.32;
  const estimatedTdeeKcal = Math.round(bmrKcal * actFactor);
  const nutritionTargets = {
    bmrKcal: Math.round(bmrKcal),
    estimatedTdeeKcal,
    leanBulkKcal: estimatedTdeeKcal + 250,
    cutKcal: Math.max(Math.round(bmrKcal + 100), estimatedTdeeKcal - 400),
    proteinMinG: Math.round(latest.weightKg * 1.6),
    proteinMaxG: Math.round(latest.weightKg * 2.2),
  };

  // 5. Segmental Muscle Symmetry
  let symmetry: InBodySymmetryReport | undefined;
  if (
    latest.segLeanLeftArmKg !== undefined ||
    latest.segLeanRightArmKg !== undefined ||
    latest.segLeanLeftLegKg !== undefined ||
    latest.segLeanRightLegKg !== undefined ||
    latest.segLeanTrunkKg !== undefined
  ) {
    const alerts: string[] = [];
    let armDiffPct: number | undefined;
    let legDiffPct: number | undefined;

    if (latest.segLeanLeftArmKg && latest.segLeanRightArmKg) {
      const avg = (latest.segLeanLeftArmKg + latest.segLeanRightArmKg) / 2;
      armDiffPct = round1(((latest.segLeanRightArmKg - latest.segLeanLeftArmKg) / avg) * 100);
      if (Math.abs(armDiffPct) >= 5) {
        const weaker = armDiffPct > 0 ? '左上肢' : '右上肢';
        alerts.push(
          `左右上肢肌肉量相差 ${Math.abs(armDiffPct)}%（${weaker}較弱），建議安排單臂啞鈴划船、貝葉斯單臂彎舉由弱側先起手定次數。`
        );
      }
    }

    if (latest.segLeanLeftLegKg && latest.segLeanRightLegKg) {
      const avg = (latest.segLeanLeftLegKg + latest.segLeanRightLegKg) / 2;
      legDiffPct = round1(((latest.segLeanRightLegKg - latest.segLeanLeftLegKg) / avg) * 100);
      if (Math.abs(legDiffPct) >= 5) {
        const weaker = legDiffPct > 0 ? '左下肢' : '右下肢';
        alerts.push(
          `左右下肢肌肉量相差 ${Math.abs(legDiffPct)}%（${weaker}較弱），建議用保加利亞分腿蹲、單腳登階由弱腳先做補齊。`
        );
      }
    }

    let upperLowerNoteZh: string | undefined;
    if (latest.segLeanLeftArmKg && latest.segLeanRightArmKg && latest.segLeanLeftLegKg && latest.segLeanRightLegKg) {
      const armsSum = latest.segLeanLeftArmKg + latest.segLeanRightArmKg;
      const legsSum = latest.segLeanLeftLegKg + latest.segLeanRightLegKg;
      const ratio = round2(legsSum / armsSum);
      if (ratio < 2.4) {
        upperLowerNoteZh = `下肢/上肢肌肉比約 ${ratio}（偏重上肢），可增加深蹲、RDL 與單腿訓練佔比。`;
      } else {
        upperLowerNoteZh = `下肢/上肢肌肉比約 ${ratio}，上下肢發展相當均衡。`;
      }
    }

    symmetry = {
      leftArmKg: latest.segLeanLeftArmKg,
      rightArmKg: latest.segLeanRightArmKg,
      armDiffPct,
      leftLegKg: latest.segLeanLeftLegKg,
      rightLegKg: latest.segLeanRightLegKg,
      legDiffPct,
      trunkKg: latest.segLeanTrunkKg,
      upperLowerNoteZh,
      imbalanceAlertsZh: alerts,
    };
  }

  // 6. ECW/TBW Hydration & Fatigue Status
  let ecwStatus: InBodyAnalysisReport['ecwStatus'];
  if (latest.ecwRatio !== undefined) {
    if (latest.ecwRatio > 0.39) {
      ecwStatus = {
        ratio: latest.ecwRatio,
        level: 'elevated',
        noteZh: `細胞外水分比 (${latest.ecwRatio.toFixed(3)}) 高於 0.390，常見於高強度訓練後發炎水腫、熬夜或過勞，可檢視是否安排 1 週 Deload 減量恢復。`,
      };
    } else if (latest.ecwRatio < 0.36) {
      ecwStatus = {
        ratio: latest.ecwRatio,
        level: 'low',
        noteZh: `細胞外水分比 (${latest.ecwRatio.toFixed(3)}) 偏低，請留意測前是否脫水或補水不足。`,
      };
    } else {
      ecwStatus = {
        ratio: latest.ecwRatio,
        level: 'normal',
        noteZh: `細胞外水分比 (${latest.ecwRatio.toFixed(3)}) 落於最佳健康區間 0.360–0.390，身體恢復與水分平衡理想！`,
      };
    }
  }

  return {
    totalCount: sorted.length,
    inbodyCount: inbodyEntries.length,
    latest,
    previous,
    first,
    deltas,
    bodyType,
    cycleVerdict,
    ffmKg,
    ffmi,
    nutritionTargets,
    symmetry,
    ecwStatus,
  };
}
