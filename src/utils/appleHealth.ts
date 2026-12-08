import { AppLanguage, BodyStatEntry, CardioLog, Exercise, WorkoutLog } from '../types';
import { triggerDownloadFile } from './backup';
import { buildCardioSummaryDetails, getCardioLabel } from './cardio';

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
