import { BodyStatEntry, Exercise, WorkoutLog } from '../types';
import { triggerDownloadFile } from './backup';

export interface AppleHealthWorkoutPayload {
  workoutType: 'Traditional Strength Training';
  startISO: string;
  endISO: string;
  durationMinutes: number;
  estimatedCaloriesKcal: number;
  totalVolumeKg: number;
  workingSets: number;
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
  // ~5.0 MET base for vigorous resistance training, slight boost for high set density
  const density = totalWorkingSets / Math.max(durationSec / 60, 10);
  const met = Math.min(6.2, Math.max(4.0, 4.5 + density * 1.1));
  return Math.round(met * weight * hours);
}

export function buildAppleHealthPayload(
  log: WorkoutLog,
  bodyWeightKg: number
): AppleHealthWorkoutPayload {
  const durationMinutes = Math.max(1, Math.round(log.durationSec / 60));
  const kcal = estimateStrengthCalories(
    log.durationSec,
    bodyWeightKg,
    log.totalWorkingSets
  );

  return {
    workoutType: 'Traditional Strength Training',
    startISO: new Date(log.startedAt).toISOString(),
    endISO: new Date(log.endedAt).toISOString(),
    durationMinutes,
    estimatedCaloriesKcal: kcal,
    totalVolumeKg: Math.round(log.totalVolumeKg),
    workingSets: log.totalWorkingSets,
    title: `GymBook · ${log.dayName}`,
    summaryText: `GymBook 重訓記錄：${log.dayName}｜完成 ${log.totalWorkingSets} 正式組｜總容量 ${Math.round(
      log.totalVolumeKg
    )} kg｜時長 ${durationMinutes} 分鐘｜約消耗 ${kcal} kcal`,
  };
}

/**
 * Copies workout JSON payload to clipboard and launches Apple Shortcuts URL scheme
 * so iOS / Apple Watch users can log "Traditional Strength Training" directly into Apple Health.
 */
export async function syncWorkoutViaAppleShortcut(
  shortcutName: string,
  payload: AppleHealthWorkoutPayload
): Promise<{ launched: boolean; copiedJson: string }> {
  const json = JSON.stringify(payload);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(json);
    }
  } catch {
    // Fallback ignored; URL text input can still pass text if needed
  }

  const encodedName = encodeURIComponent(shortcutName.trim() || 'GymBook Log Workout');
  const shortcutUrl = `shortcuts://run-shortcut?name=${encodedName}&input=clipboard`;

  try {
    window.location.href = shortcutUrl;
    return { launched: true, copiedJson: json };
  } catch {
    return { launched: false, copiedJson: json };
  }
}

export function exportWorkoutsToCsv(
  logs: WorkoutLog[],
  exercisesMap: Record<string, Exercise>
): void {
  const header = [
    '日期',
    '課表名稱',
    '訓練日',
    '動作中文',
    '動作英文',
    '組序',
    '組別類型',
    '重量(kg)',
    '次數',
    'RIR',
  ].join(',');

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

export function exportBodyStatsToCsv(stats: BodyStatEntry[]): void {
  const header = [
    '日期',
    '來源',
    '地點',
    '身高(cm)',
    '體重(kg)',
    '骨骼肌重(kg)',
    '體脂肪重(kg)',
    '體脂率(%)',
    'BMI',
    'InBody分數',
    '內臟脂肪等級',
    '基礎代謝(kcal)',
    '腰臀比',
    '總水分(kg)',
    'ECW/TBW',
    '左上肢(kg)',
    '右上肢(kg)',
    '軀幹(kg)',
    '左下肢(kg)',
    '右下肢(kg)',
    '胸圍(cm)',
    '臂圍(cm)',
    '腰圍(cm)',
    '腿圍(cm)',
    '備註',
  ].join(',');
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
