import { db } from '../db/database';
import {
  AppLanguage,
  BodyStatEntry,
  CardioLog,
  CardioType,
  Exercise,
  UserProfile,
  WorkoutLog,
} from '../types';
import { triggerDownloadFile } from './backup';
import {
  buildCardioSummaryDetails,
  estimateCardioCalories,
  getCardioLabel,
} from './cardio';

export interface AppleHealthWorkoutPayload {
  workoutType: string;
  startISO: string;
  endISO: string;
  durationMinutes: number;
  estimatedCaloriesKcal: number;
  totalVolumeKg?: number;
  workingSets?: number;
  title: string;
  summaryText: string;
}

/**
 * Estimates active calories burned for strength training using standard ~5.0 METs adjusted by working sets density.
 */
export function estimateStrengthCalories(
  durationSec: number,
  bodyWeightKg: number,
  totalWorkingSets: number
): number {
  const hours = Math.max(durationSec / 3600, 0.05);
  const weight = bodyWeightKg > 30 ? bodyWeightKg : 70;
  const density = totalWorkingSets / Math.max(durationSec / 60, 10);
  const met = Math.min(6.2, Math.max(4.0, 4.5 + density * 1.1));
  return Math.round(met * weight * hours);
}

// iOS Shortcuts "Get Dates from Input" drops/fails on ISO "T"/".000Z"; local YYYY-MM-DD HH:mm:ss parses reliably.
export function formatShortcutDate(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function buildAppleHealthPayload(
  log: WorkoutLog,
  bodyWeightKg: number,
  lang: AppLanguage = 'zh-TW'
): AppleHealthWorkoutPayload {
  const durationMinutes = Math.max(1, Math.round(log.durationSec / 60));
  const kcal = estimateStrengthCalories(
    log.durationSec,
    bodyWeightKg,
    log.totalWorkingSets
  );

  return {
    workoutType: 'Traditional Strength Training',
    startISO: formatShortcutDate(log.startedAt),
    endISO: formatShortcutDate(log.endedAt),
    durationMinutes,
    estimatedCaloriesKcal: kcal,
    totalVolumeKg: Math.round(log.totalVolumeKg),
    workingSets: log.totalWorkingSets,
    title: `GymBook · ${log.dayName}`,
    summaryText:
      lang === 'en'
        ? `GymBook Strength: ${log.dayName} | ${log.totalWorkingSets} working sets | ${Math.round(
            log.totalVolumeKg
          )} kg volume | ${durationMinutes} min | ~${kcal} kcal`
        : `GymBook 重訓記錄：${log.dayName}｜完成 ${log.totalWorkingSets} 正式組｜總容量 ${Math.round(
            log.totalVolumeKg
          )} kg｜時長 ${durationMinutes} 分鐘｜約消耗 ${kcal} kcal`,
  };
}

export function buildAppleCardioPayload(
  log: CardioLog,
  lang: AppLanguage = 'zh-TW'
): AppleHealthWorkoutPayload {
  const label = getCardioLabel(log.type, lang);
  const durationMinutes = Math.max(1, Math.round(log.durationSec / 60));
  const endedAt = log.startedAt + log.durationSec * 1000;
  const activity =
    log.type === 'treadmill_incline_walk'
      ? 'Walking'
      : log.type === 'stairmaster'
      ? 'Stair Climbing'
      : log.type === 'treadmill_run'
      ? 'Running'
      : log.type === 'elliptical'
      ? 'Elliptical'
      : log.type === 'stationary_bike'
      ? 'Cycling'
      : log.type === 'rowing_machine'
      ? 'Rowing'
      : 'Mixed Cardio';

  return {
    workoutType: activity,
    startISO: formatShortcutDate(log.startedAt),
    endISO: formatShortcutDate(endedAt),
    durationMinutes,
    estimatedCaloriesKcal: log.estimatedCalories,
    title: lang === 'en' ? `GymBook Cardio · ${label}` : `GymBook 有氧 · ${label}`,
    summaryText:
      lang === 'en'
        ? `GymBook Cardio: ${label} | ${buildCardioSummaryDetails(log, 'en')}`
        : `GymBook 有氧紀錄：${label}｜${buildCardioSummaryDetails(log, 'zh-TW')}`,
  };
}

// shortcut: iOS 15+ blocks unsigned .shortcut installs from web apps; replace shortcuts://create-shortcut with an iCloud share link once a signed shortcut is hosted.
export const APPLE_SHORTCUT_CREATE_URL = 'shortcuts://create-shortcut';

export function buildAppleShortcutRunUrl(
  shortcutName: string,
  payload: AppleHealthWorkoutPayload
): string {
  const encodedName = encodeURIComponent(shortcutName.trim() || 'GymBook Log Workout');
  const encodedText = encodeURIComponent(JSON.stringify(payload));
  return `shortcuts://run-shortcut?name=${encodedName}&input=text&text=${encodedText}`;
}

export function syncWorkoutViaAppleShortcut(
  shortcutName: string,
  payload: AppleHealthWorkoutPayload
): { launched: boolean; copiedJson: string; url: string } {
  const json = JSON.stringify(payload);
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      // Do not await clipboard write so iOS Safari/PWA keeps the user tap gesture for shortcuts:// navigation.
      void navigator.clipboard.writeText(json).catch(() => {});
    }
  } catch {
    // Fallback ignored
  }

  const url = buildAppleShortcutRunUrl(shortcutName, payload);

  try {
    window.location.href = url;
    return { launched: true, copiedJson: json, url };
  } catch {
    return { launched: false, copiedJson: json, url };
  }
}

export function exportWorkoutsToCsv(
  logs: WorkoutLog[],
  exercisesMap: Record<string, Exercise>,
  lang: AppLanguage = 'zh-TW'
): void {
  const header = (
    lang === 'en'
      ? ['Date', 'Program', 'Day', 'Exercise (ZH)', 'Exercise (EN)', 'Set', 'Set Type', 'Weight (kg)', 'Reps', 'RIR']
      : ['日期', '課表名稱', '訓練日', '動作中文', '動作英文', '組序', '組別類型', '重量(kg)', '次數', 'RIR']
  ).join(',');

  const rows: string[] = [header];
  const sorted = [...logs].sort((a, b) => b.startedAt - a.startedAt);
  for (const log of sorted) {
    const dateStr = new Date(log.startedAt).toISOString().slice(0, 10);
    for (const ex of log.exercises) {
      const info = exercisesMap[ex.exerciseId];
      ex.sets.forEach((s, idx) => {
        if (!s.completed) return;
        const cells = [
          dateStr,
          `"${log.routineName.replaceAll('"', '""')}"`,
          `"${log.dayName.replaceAll('"', '""')}"`,
          `"${(info?.nameZh ?? ex.exerciseId).replaceAll('"', '""')}"`,
          `"${(info?.nameEn ?? '').replaceAll('"', '""')}"`,
          String(idx + 1),
          s.setType,
          String(s.weightKg),
          String(s.reps),
          s.rir !== undefined ? String(s.rir) : '',
        ];
        rows.push(cells.join(','));
      });
    }
  }

  const bom = '\uFEFF';
  triggerDownloadFile(
    `gymbook-workouts-${new Date().toISOString().slice(0, 10)}.csv`,
    bom + rows.join('\n'),
    'text/csv;charset=utf-8'
  );
}

export function exportCardioLogsToCsv(
  logs: CardioLog[],
  lang: AppLanguage = 'zh-TW'
): void {
  const header = (
    lang === 'en'
      ? ['Date Time', 'Machine Type', 'Duration (min)', 'Est. Burn (kcal)', 'Incline (%)', 'Speed (km/h)', 'Level', 'Floors', 'Distance (km)', 'Avg HR (bpm)', 'Post-Workout', 'Notes']
      : ['日期時間', '器材類型', '時長(分鐘)', '估算消耗(kcal)', '坡度(%)', '速度(km/h)', '阻力等級', '樓層數', '距離(km)', '平均心率(bpm)', '重訓後燃脂', '備註']
  ).join(',');

  const sorted = [...logs].sort((a, b) => b.startedAt - a.startedAt);
  const rows = sorted.map((c) => {
    const dt = new Date(c.startedAt).toISOString().replace('T', ' ').slice(0, 16);
    const label = getCardioLabel(c.type, lang);
    return [
      dt,
      `"${label}"`,
      String(Math.max(1, Math.round(c.durationSec / 60))),
      String(c.estimatedCalories),
      c.inclinePct ?? '',
      c.speedKmh ?? '',
      c.level ?? '',
      c.floors ?? '',
      c.distanceKm ?? '',
      c.avgHeartRate ?? '',
      c.postWorkout ? (lang === 'en' ? 'Yes' : '是') : (lang === 'en' ? 'No' : '否'),
      `"${(c.note ?? '').replaceAll('"', '""')}"`,
    ].join(',');
  });

  const bom = '\uFEFF';
  triggerDownloadFile(
    `gymbook-cardio-${new Date().toISOString().slice(0, 10)}.csv`,
    bom + [header, ...rows].join('\n'),
    'text/csv;charset=utf-8'
  );
}

export function exportBodyStatsToCsv(
  stats: BodyStatEntry[],
  lang: AppLanguage = 'zh-TW'
): void {
  const header = (
    lang === 'en'
      ? ['Date', 'Source', 'Location', 'Height (cm)', 'Weight (kg)', 'SMM (kg)', 'Body Fat Mass (kg)', 'Body Fat (%)', 'BMI', 'Score', 'Visceral Fat', 'BMR (kcal)', 'WHR', 'TBW (kg)', 'ECW/TBW', 'Left Arm (kg)', 'Right Arm (kg)', 'Trunk (kg)', 'Left Leg (kg)', 'Right Leg (kg)', 'Chest (cm)', 'Arm (cm)', 'Waist (cm)', 'Thigh (cm)', 'Notes']
      : ['日期', '來源', '地點', '身高(cm)', '體重(kg)', '骨骼肌重(kg)', '體脂肪重(kg)', '體脂率(%)', 'BMI', 'InBody分數', '內臟脂肪等級', '基礎代謝(kcal)', '腰臀比', '總水分(kg)', 'ECW/TBW', '左上肢(kg)', '右上肢(kg)', '軀幹(kg)', '左下肢(kg)', '右下肢(kg)', '胸圍(cm)', '臂圍(cm)', '腰圍(cm)', '腿圍(cm)', '備註']
  ).join(',');
  const sorted = [...stats].sort((a, b) => a.date.localeCompare(b.date));
  const rows = sorted.map((s) =>
    [
      s.date,
      s.source ?? 'manual',
      `"${(s.gymLocation ?? '').replaceAll('"', '""')}"`,
      s.heightCm ?? '',
      s.weightKg,
      s.skeletalMuscleMassKg ?? '',
      s.bodyFatMassKg ?? '',
      s.bodyFatPct ?? '',
      s.bmi ?? '',
      s.inbodyScore ?? '',
      s.visceralFatLevel ?? '',
      s.bmrKcal ?? '',
      s.whr ?? '',
      s.totalBodyWaterKg ?? '',
      s.ecwRatio ?? '',
      s.segLeanLeftArmKg ?? '',
      s.segLeanRightArmKg ?? '',
      s.segLeanTrunkKg ?? '',
      s.segLeanLeftLegKg ?? '',
      s.segLeanRightLegKg ?? '',
      s.chestCm ?? '',
      s.armCm ?? '',
      s.waistCm ?? '',
      s.thighCm ?? '',
      `"${(s.note ?? '').replaceAll('"', '""')}"`,
    ].join(',')
  );

  const bom = '\uFEFF';
  triggerDownloadFile(
    `gymbook-bodystats-${new Date().toISOString().slice(0, 10)}.csv`,
    bom + [header, ...rows].join('\n'),
    'text/csv;charset=utf-8'
  );
}

// shortcut: iOS Safari and Home Screen PWAs isolate IndexedDB, so Open URLs auto-imports in Safari while Home Screen PWA users use Copy to Clipboard + 1-tap Import from Watch.
export const APPLE_HEALTH_IMPORT_TEMPLATE_QUERY =
  '#importHealth?type=&start=&duration=&kcal=&distance=&hr=&weight=&bf=';

export interface AppleHealthImportData {
  workout?: {
    kind: 'cardio' | 'strength';
    rawType: string;
    cardioType: CardioType;
    startedAt: number;
    durationSec: number;
    caloriesKcal?: number;
    distanceKm?: number;
    avgHeartRate?: number;
  };
  bodyStat?: {
    date: string; // local YYYY-MM-DD
    weightKg?: number;
    bodyFatPct?: number;
  };
}

export function extractImportHealthPayload(
  hash: string,
  search: string
): string | null {
  const hashTrim = hash.trim();
  const hashMatch = /^#\/?importHealth(?:\?([\s\S]*)|=([\s\S]*))$/i.exec(hashTrim);
  if (hashMatch) {
    if (hashMatch[1] !== undefined) return hashMatch[1];
    if (hashMatch[2] !== undefined) {
      try {
        return decodeURIComponent(hashMatch[2]);
      } catch {
        return hashMatch[2];
      }
    }
  }

  const searchTrim = search.trim();
  if (searchTrim) {
    const params = new URLSearchParams(
      searchTrim.startsWith('?') ? searchTrim : `?${searchTrim}`
    );
    const val = params.get('importHealth');
    if (val !== null) return val;
  }
  return null;
}

function formatLocalYmd(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseNumberWithUnit(raw: string): { num: number; lower: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace(/(\d),(\d{3})(?!\d)/g, '$1$2').replace(',', '.');
  const match = /-?\d+(?:\.\d+)?/.exec(normalized);
  if (!match) return null;
  const num = Number(match[0]);
  if (!Number.isFinite(num)) return null;
  return { num, lower: trimmed.toLowerCase() };
}

function parseDurationSeconds(fields: Record<string, string>): number {
  const secVal = fields.durationsec;
  if (secVal) {
    const parsed = parseNumberWithUnit(secVal);
    if (parsed && parsed.num > 0) return Math.round(parsed.num);
  }

  const minVal = fields.durationmin ?? fields.minutes;
  if (minVal) {
    const parsed = parseNumberWithUnit(minVal);
    if (parsed && parsed.num > 0) return Math.round(parsed.num * 60);
  }

  const raw = fields.duration ?? fields.dur;
  if (!raw) return 0;
  const trimmed = raw.trim();
  if (!trimmed) return 0;

  const hms = /^(\d+):(\d{1,2}):(\d{1,2})$/.exec(trimmed);
  if (hms) {
    return Number(hms[1]) * 3600 + Number(hms[2]) * 60 + Number(hms[3]);
  }
  const msMatch = /^(\d+):(\d{1,2})$/.exec(trimmed);
  if (msMatch) {
    return Number(msMatch[1]) * 60 + Number(msMatch[2]);
  }

  const hrsMatch = /(\d+(?:\.\d+)?)\s*(?:hrs?|hours?|h|小時|時)(?![a-z])/i.exec(trimmed);
  const minsMatch = /(\d+(?:\.\d+)?)\s*(?:mins?|minutes?|m(?![si])|分鐘|分)/i.exec(trimmed);
  const secsMatch = /(\d+(?:\.\d+)?)\s*(?:secs?|seconds?|s|秒)(?![a-z])/i.exec(trimmed);
  if (hrsMatch || minsMatch || secsMatch) {
    const hrs = hrsMatch ? Number(hrsMatch[1]) : 0;
    const mins = minsMatch ? Number(minsMatch[1]) : 0;
    const secs = secsMatch ? Number(secsMatch[1]) : 0;
    return Math.max(0, Math.round(hrs * 3600 + mins * 60 + secs));
  }

  const bare = parseNumberWithUnit(trimmed);
  if (!bare || bare.num <= 0) return 0;
  return bare.num >= 240 ? Math.round(bare.num) : Math.round(bare.num * 60);
}

function parseFlexibleTimestamp(raw: string | undefined, fallbackDurationSec: number): number {
  const fallback = Date.now() - Math.max(60, fallbackDurationSec) * 1000;
  if (!raw || !raw.trim()) return fallback;
  const trimmed = raw.trim();

  if (/^\d{9,13}(?:\.\d+)?$/.test(trimmed)) {
    const n = Number(trimmed);
    if (Number.isFinite(n)) {
      return n < 1e11 ? Math.round(n * 1000) : Math.round(n);
    }
  }

  const cleaned = trimmed
    .replace(/\s+at\s+/i, ' ')
    .replace(/(\d{4})年(\d{1,2})月(\d{1,2})日/, '$1-$2-$3');
  const parsed = Date.parse(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function classifyCardioType(rawType: string): CardioType {
  const t = rawType.toLowerCase();
  if (/stair|step|climb|樓梯|登階|踏步/.test(t)) return 'stairmaster';
  if (/elliptical|cross\s*train|滑步|橢圓/.test(t)) return 'elliptical';
  if (/cycl|bik|spin|ride|單車|腳踏車|飛輪/.test(t)) return 'stationary_bike';
  if (/row|划船/.test(t)) return 'rowing_machine';
  if (/run|jog|sprint|跑步|慢跑/.test(t)) return 'treadmill_run';
  if (/walk|hik|treadmill|健走|爬坡|步行|徒步/.test(t)) return 'treadmill_incline_walk';
  return 'other_cardio';
}

function extractFieldsMap(rawInput: string): Record<string, string> {
  let payload = rawInput.trim();
  if (!payload) return {};

  if (/^https?:\/\//i.test(payload)) {
    try {
      const u = new URL(payload);
      const inner = extractImportHealthPayload(u.hash, u.search);
      if (inner !== null) {
        payload = inner;
      } else if (u.search) {
        payload = u.search;
      }
    } catch {
      const hashIdx = payload.indexOf('#');
      if (hashIdx >= 0) payload = payload.slice(hashIdx);
    }
  }

  if (/^(?:#\/?|\/)?importHealth[?=]/i.test(payload)) {
    const extracted = extractImportHealthPayload(
      payload.startsWith('#') ? payload : `#${payload.replace(/^\?/, '')}`,
      payload.startsWith('?') ? payload : ''
    );
    if (extracted !== null) payload = extracted;
  }

  const fields: Record<string, string> = {};
  const addField = (k: string, v: string) => {
    const cleanKey = k.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanVal = v.trim();
    if (cleanKey && cleanVal) {
      fields[cleanKey] = cleanVal;
    }
  };

  if (payload.startsWith('{')) {
    try {
      const obj = JSON.parse(payload) as Record<string, unknown>;
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        for (const [k, v] of Object.entries(obj)) {
          if (v !== undefined && v !== null && typeof v !== 'object') {
            addField(k, String(v));
          }
        }
        return fields;
      }
    } catch {
      // Fall through to query/line parsing
    }
  }

  let queryCandidate = payload;
  if (!queryCandidate.includes('=') && queryCandidate.includes('%3D')) {
    try {
      queryCandidate = decodeURIComponent(queryCandidate);
    } catch {
      // ignore
    }
  }

  if (
    queryCandidate.startsWith('?') ||
    (!queryCandidate.includes('\n') && queryCandidate.includes('='))
  ) {
    const params = new URLSearchParams(
      queryCandidate.startsWith('?') ? queryCandidate.slice(1) : queryCandidate
    );
    let foundAny = false;
    params.forEach((v, k) => {
      foundAny = true;
      addField(k, v);
    });
    if (foundAny) return fields;
  }

  for (const line of payload.split(/\r?\n/)) {
    const match = /^\s*([a-zA-Z0-9_\s-]+?)\s*[:=]\s*(.+?)\s*$/.exec(line);
    if (match) {
      addField(match[1], match[2]);
    }
  }
  return fields;
}

function pickField(fields: Record<string, string>, keys: string[]): string | undefined {
  for (const key of keys) {
    const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (fields[normalized]) return fields[normalized];
  }
  return undefined;
}

export function parseAppleHealthImport(raw: string): AppleHealthImportData | null {
  const fields = extractFieldsMap(raw);
  if (Object.keys(fields).length === 0) return null;

  const rawType =
    pickField(fields, ['type', 'workoutType', 'activity', 'activityType', 'workout']) ?? '';
  const rawStart = pickField(fields, ['start', 'startDate', 'startISO', 'date']);
  const durationSecRaw = parseDurationSeconds(fields);

  const kcalParsed = parseNumberWithUnit(
    pickField(fields, [
      'kcal',
      'calories',
      'activeEnergy',
      'energy',
      'estimatedCaloriesKcal',
    ]) ?? ''
  );
  const caloriesKcal =
    kcalParsed && kcalParsed.num > 0
      ? Math.min(
          10000,
          Math.max(
            1,
            Math.round(
              /kj|kilojoule/.test(kcalParsed.lower) ? kcalParsed.num / 4.184 : kcalParsed.num
            )
          )
        )
      : undefined;

  const distParsed = parseNumberWithUnit(
    pickField(fields, ['distanceKm', 'distance', 'dist']) ?? ''
  );
  let distanceKm: number | undefined;
  if (distParsed && distParsed.num > 0) {
    const km = /\bmi(?:le|les)?\b/.test(distParsed.lower)
      ? distParsed.num * 1.60934
      : /\b(?:m|meter|meters)\b|公尺/.test(distParsed.lower) && !/km/.test(distParsed.lower)
      ? distParsed.num / 1000
      : distParsed.num;
    if (km > 0 && km <= 500) {
      distanceKm = Math.round(km * 100) / 100;
    }
  }

  const hrParsed = parseNumberWithUnit(
    pickField(fields, ['hr', 'avgHr', 'heartRate', 'avgHeartRate']) ?? ''
  );
  const avgHeartRate =
    hrParsed && hrParsed.num >= 30 && hrParsed.num <= 240
      ? Math.round(hrParsed.num)
      : undefined;

  const weightParsed = parseNumberWithUnit(
    pickField(fields, ['weightKg', 'weight', 'bodyWeight', 'bodyWeightKg']) ?? ''
  );
  let weightKg: number | undefined;
  if (weightParsed && weightParsed.num > 0) {
    const kg = /lbs?\b|磅/.test(weightParsed.lower)
      ? weightParsed.num * 0.45359237
      : weightParsed.num;
    if (kg >= 20 && kg <= 300) {
      weightKg = Math.round(kg * 10) / 10;
    }
  }

  const bfParsed = parseNumberWithUnit(
    pickField(fields, ['bf', 'bodyFat', 'bodyFatPct', 'pbf', 'bodyFatPercentage']) ?? ''
  );
  let bodyFatPct: number | undefined;
  if (bfParsed && bfParsed.num > 0) {
    const pct = bfParsed.num < 1 ? bfParsed.num * 100 : bfParsed.num;
    if (pct >= 2 && pct <= 70) {
      bodyFatPct = Math.round(pct * 10) / 10;
    }
  }

  const hasWorkout =
    durationSecRaw > 0 || (Boolean(rawType.trim()) && (caloriesKcal ?? 0) > 0);
  const effectiveDurationSec = durationSecRaw > 0 ? durationSecRaw : hasWorkout ? 1800 : 0;
  const startedAt = parseFlexibleTimestamp(rawStart, effectiveDurationSec);

  let workout: AppleHealthImportData['workout'];
  if (hasWorkout) {
    const isStrength =
      /(strength|weight\s*training|lift|hypertrophy|powerlift|muscle|resistance|重訓|肌力|力量|阻力訓練)/i.test(
        rawType
      );
    workout = {
      kind: isStrength ? 'strength' : 'cardio',
      rawType: rawType.trim() || 'Workout',
      cardioType: classifyCardioType(rawType),
      startedAt,
      durationSec: Math.max(60, effectiveDurationSec),
      caloriesKcal,
      distanceKm,
      avgHeartRate,
    };
  }

  let bodyStat: AppleHealthImportData['bodyStat'];
  if (weightKg !== undefined || bodyFatPct !== undefined) {
    bodyStat = {
      date: formatLocalYmd(startedAt),
      weightKg,
      bodyFatPct,
    };
  }

  if (!workout && !bodyStat) return null;
  return { workout, bodyStat };
}

export async function saveAppleHealthImport(
  data: AppleHealthImportData,
  profile: UserProfile
): Promise<{
  savedCount: number;
  skippedDuplicates: number;
  summaryZh: string;
  summaryEn: string;
  targetSubTab: 'cardio' | 'body' | 'history';
}> {
  let savedCount = 0;
  let skippedDuplicates = 0;
  const savedPartsZh: string[] = [];
  const savedPartsEn: string[] = [];
  let targetSubTab: 'cardio' | 'body' | 'history' = 'cardio';

  if (data.workout) {
    const w = data.workout;
    if (w.kind === 'cardio') {
      const existingCardio = await db.cardioLogs.toArray();
      const isDup = existingCardio.some(
        (c) => c.type === w.cardioType && Math.abs(c.startedAt - w.startedAt) <= 120_000
      );
      if (isDup) {
        skippedDuplicates++;
      } else {
        const calories =
          w.caloriesKcal ??
          estimateCardioCalories({
            type: w.cardioType,
            durationSec: w.durationSec,
            bodyWeightKg: profile.bodyWeightKg,
          });
        const entry: CardioLog = {
          id: `cardio_watch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: w.cardioType,
          startedAt: w.startedAt,
          durationSec: w.durationSec,
          estimatedCalories: Math.max(1, Math.round(calories)),
          distanceKm: w.distanceKm,
          avgHeartRate: w.avgHeartRate,
          note: w.rawType ? `Apple Watch (${w.rawType})` : 'Apple Watch',
        };
        await db.cardioLogs.put(entry);
        savedCount++;
        targetSubTab = 'cardio';
        const mins = Math.max(1, Math.round(w.durationSec / 60));
        savedPartsZh.push(
          `${getCardioLabel(w.cardioType, 'zh-TW')} ${mins}分鐘 (~${entry.estimatedCalories} kcal)`
        );
        savedPartsEn.push(
          `${getCardioLabel(w.cardioType, 'en')} ${mins}m (~${entry.estimatedCalories} kcal)`
        );
      }
    } else {
      const existingWorkouts = await db.workoutLogs.toArray();
      const isDup = existingWorkouts.some(
        (l) => Math.abs(l.startedAt - w.startedAt) <= 5 * 60_000
      );
      if (isDup) {
        skippedDuplicates++;
      } else {
        const noteParts = [
          'Apple Watch',
          w.caloriesKcal ? `${w.caloriesKcal} kcal` : '',
          w.avgHeartRate ? `${w.avgHeartRate} bpm` : '',
        ].filter(Boolean);
        const entry: WorkoutLog = {
          id: `watch_lift_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          routineName: 'Apple Watch',
          dayName: w.rawType || 'Apple Watch Strength',
          startedAt: w.startedAt,
          endedAt: w.startedAt + w.durationSec * 1000,
          durationSec: w.durationSec,
          totalVolumeKg: 0,
          totalWorkingSets: 0,
          exercises: [],
          notes: noteParts.join(' · '),
        };
        await db.workoutLogs.put(entry);
        savedCount++;
        targetSubTab = 'history';
        const mins = Math.max(1, Math.round(w.durationSec / 60));
        savedPartsZh.push(`重訓紀錄 ${mins}分鐘`);
        savedPartsEn.push(`Strength session (${mins}m)`);
      }
    }
  }

  if (data.bodyStat) {
    const b = data.bodyStat;
    const sameDateStats = await db.bodyStats.where('date').equals(b.date).toArray();
    const isExactDup = sameDateStats.some(
      (s) =>
        (b.weightKg === undefined || Math.abs(s.weightKg - b.weightKg) < 0.05) &&
        (b.bodyFatPct === undefined ||
          (s.bodyFatPct !== undefined && Math.abs(s.bodyFatPct - b.bodyFatPct) < 0.05))
    );

    if (isExactDup) {
      skippedDuplicates++;
    } else {
      const enrichTarget = sameDateStats.find(
        (s) =>
          b.bodyFatPct !== undefined &&
          s.bodyFatPct === undefined &&
          (b.weightKg === undefined || Math.abs(s.weightKg - b.weightKg) < 0.5)
      );
      if (enrichTarget) {
        await db.bodyStats.update(enrichTarget.id, {
          bodyFatPct: b.bodyFatPct,
          weightKg: b.weightKg ?? enrichTarget.weightKg,
        });
      } else {
        const entry: BodyStatEntry = {
          id: `stat_watch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          date: b.date,
          source: 'manual',
          weightKg: b.weightKg ?? profile.bodyWeightKg,
          bodyFatPct: b.bodyFatPct,
          note: 'Apple Health',
          createdAt: Date.now(),
        };
        await db.bodyStats.put(entry);
      }

      if (b.weightKg !== undefined) {
        await db.profile.update('default', {
          bodyWeightKg: b.weightKg,
          updatedAt: Date.now(),
        });
      }

      savedCount++;
      if (!data.workout) targetSubTab = 'body';
      const bits: string[] = [];
      if (b.weightKg !== undefined) bits.push(`${b.weightKg} kg`);
      if (b.bodyFatPct !== undefined) bits.push(`${b.bodyFatPct}%`);
      savedPartsZh.push(`體態 ${bits.join(' / ')}`);
      savedPartsEn.push(`Body Stats (${bits.join(', ')})`);
    }
  }

  let summaryZh = '未偵測到可匯入的 Apple Watch / 健康欄位。';
  let summaryEn = 'No importable Apple Watch / Health metrics found.';

  if (savedCount > 0) {
    summaryZh = `已從 Apple Watch / Health 匯入：${savedPartsZh.join('、')}${
      skippedDuplicates > 0 ? `（略過 ${skippedDuplicates} 筆重複）` : ''
    }`;
    summaryEn = `Imported from Apple Watch / Health: ${savedPartsEn.join(' + ')}${
      skippedDuplicates > 0 ? ` (${skippedDuplicates} duplicate skipped)` : ''
    }`;
  } else if (skippedDuplicates > 0) {
    summaryZh = '此 Apple Watch / Health 紀錄已存在，未重複新增。';
    summaryEn = 'This Apple Watch / Health entry was already imported (skipped duplicate).';
  }

  return {
    savedCount,
    skippedDuplicates,
    summaryZh,
    summaryEn,
    targetSubTab,
  };
}

