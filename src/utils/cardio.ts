import { CardioLog, CardioType } from '../types';

export interface CardioPresetMeta {
  type: CardioType;
  labelZh: string;
  shortLabelZh: string;
  subtitleZh: string;
  appleHealthActivity: string;
  defaultDurationMin: number;
  defaultInclinePct?: number;
  defaultSpeedKmh?: number;
  defaultLevel?: number;
  baseMet: number;
  showInclineSpeed: boolean;
  showLevelFloors: boolean;
  showDistance: boolean;
  tipZh: string;
}

export const CARDIO_TYPE_ORDER: CardioType[] = [
  'treadmill_incline_walk',
  'stairmaster',
  'treadmill_run',
  'elliptical',
  'stationary_bike',
  'rowing_machine',
  'other_cardio',
];

export const CARDIO_PRESETS: Record<CardioType, CardioPresetMeta> = {
  treadmill_incline_walk: {
    type: 'treadmill_incline_walk',
    labelZh: '跑步機爬坡',
    shortLabelZh: '爬坡走路',
    subtitleZh: '低衝擊高效燃脂・重訓後首選',
    appleHealthActivity: 'Walking',
    defaultDurationMin: 30,
    defaultInclinePct: 12,
    defaultSpeedKmh: 4.8,
    baseMet: 6.2,
    showInclineSpeed: true,
    showLevelFloors: false,
    showDistance: true,
    tipZh: '建議雙手不要緊抓扶手借力，保持軀幹直立與自然擺臂；12% 坡度配 4.8 km/h 即可穩定維持 Zone 2 燃脂心率。',
  },
  stairmaster: {
    type: 'stairmaster',
    labelZh: '樓梯機',
    shortLabelZh: '樓梯機',
    subtitleZh: 'StairMaster・臀腿友善超高耗能',
    appleHealthActivity: 'Stair Climbing',
    defaultDurationMin: 20,
    defaultLevel: 7,
    baseMet: 8.8,
    showInclineSpeed: false,
    showLevelFloors: true,
    showDistance: false,
    tipZh: '全腳掌踩穩階梯再發力登階，避免聳肩趴在機台上；穩定速度連續踩 15–25 分鐘燃脂效率極高。',
  },
  treadmill_run: {
    type: 'treadmill_run',
    labelZh: '跑步機慢跑',
    shortLabelZh: '慢跑',
    subtitleZh: '提升心肺攝氧量與穩定耗能',
    appleHealthActivity: 'Running',
    defaultDurationMin: 25,
    defaultInclinePct: 1,
    defaultSpeedKmh: 8.5,
    baseMet: 9.0,
    showInclineSpeed: true,
    showLevelFloors: false,
    showDistance: true,
    tipZh: '建議預設設定 1% 坡度補償室內風阻，落地點維持在重心正下方，重訓腿日後可改為爬坡走路減少膝踝衝擊。',
  },
  elliptical: {
    type: 'elliptical',
    labelZh: '滑步機',
    shortLabelZh: '滑步機',
    subtitleZh: '零衝擊全身上下肢協調有氧',
    appleHealthActivity: 'Elliptical',
    defaultDurationMin: 25,
    defaultLevel: 6,
    baseMet: 6.4,
    showInclineSpeed: false,
    showLevelFloors: true,
    showDistance: true,
    tipZh: '腳跟貼實踏板勿踮腳尖，雙手主動推拉握把讓核心與背部共同參與。',
  },
  stationary_bike: {
    type: 'stationary_bike',
    labelZh: '室內單車',
    shortLabelZh: '室內單車',
    subtitleZh: '關節低負荷・高轉速或間歇踩踏',
    appleHealthActivity: 'Cycling',
    defaultDurationMin: 30,
    defaultLevel: 6,
    baseMet: 6.8,
    showInclineSpeed: false,
    showLevelFloors: false,
    showDistance: true,
    tipZh: '座墊高度調整至最低點時膝蓋微彎約 25–30°；重訓後適合中低阻力、高迴轉速放鬆雙腿同時燃脂。',
  },
  rowing_machine: {
    type: 'rowing_machine',
    labelZh: '划船機',
    shortLabelZh: '划船機',
    subtitleZh: '全身 85% 肌群動員的抗阻有氧',
    appleHealthActivity: 'Rowing',
    defaultDurationMin: 20,
    defaultLevel: 5,
    baseMet: 7.2,
    showInclineSpeed: false,
    showLevelFloors: false,
    showDistance: true,
    tipZh: '發力順序為「腿蹬 → 軀幹微後傾 → 手拉至下胸」，回放時順序相反，避免用腰背代償駝背拉槳。',
  },
  other_cardio: {
    type: 'other_cardio',
    labelZh: '其他有氧',
    shortLabelZh: '其他有氧',
    subtitleZh: '跳繩 /戰繩 / HIIT / 戶外快走',
    appleHealthActivity: 'Mixed Cardio',
    defaultDurationMin: 20,
    baseMet: 6.0,
    showInclineSpeed: false,
    showLevelFloors: false,
    showDistance: true,
    tipZh: '可紀錄於「備註」註明項目名稱（如跳繩、戰繩間歇或戶外快走），並按體感心率微調預估消耗熱量。',
  },
};

export interface CardioCalorieInput {
  type: CardioType;
  durationSec: number;
  bodyWeightKg?: number;
  inclinePct?: number;
  speedKmh?: number;
  level?: number;
}

/**
 * Estimates energy expenditure in kcal using ACSM metabolic equations for treadmill
 * walking/running and intensity-scaled METs for stair climber / elliptical / bike / rowing.
 */
export function estimateCardioCalories(input: CardioCalorieInput): number {
  const durationMin = Math.max(0, input.durationSec) / 60;
  if (durationMin <= 0) return 0;

  const weightKg = Math.max(35, Math.min(200, input.bodyWeightKg ?? 70));
  const preset = CARDIO_PRESETS[input.type];

  if (input.type === 'treadmill_incline_walk' || input.type === 'treadmill_run') {
    const defaultSpeed = preset.defaultSpeedKmh ?? (input.type === 'treadmill_incline_walk' ? 4.8 : 8.5);
    const speedKmh = Math.max(1.5, Math.min(22, input.speedKmh ?? defaultSpeed));
    const inclinePct = Math.max(0, Math.min(30, input.inclinePct ?? preset.defaultInclinePct ?? 0));
    const speedMMin = (speedKmh * 1000) / 60;
    const grade = inclinePct / 100;

    // ACSM Walking equation below 6.4 km/h or explicit incline walk; Running equation >= 6.4 km/h
    const useRunningEq = input.type === 'treadmill_run' && speedKmh >= 6.4;
    const vo2 = useRunningEq
      ? 3.5 + 0.2 * speedMMin + 0.9 * speedMMin * grade
      : 3.5 + 0.1 * speedMMin + 1.8 * speedMMin * grade;

    const kcalPerMin = (vo2 * weightKg) / 200;
    return Math.max(1, Math.round(kcalPerMin * durationMin));
  }

  let met = preset.baseMet;
  const level = input.level;

  if (typeof level === 'number' && Number.isFinite(level) && level > 0) {
    const clampedLevel = Math.min(25, Math.max(1, level));
    if (input.type === 'stairmaster') {
      met = 5.6 + clampedLevel * 0.45; // Lv.7 => 8.75 METs, Lv.12 => 11.0 METs
    } else if (input.type === 'elliptical') {
      met = 4.4 + clampedLevel * 0.34;
    } else if (input.type === 'stationary_bike') {
      met = 4.2 + clampedLevel * 0.42;
    } else if (input.type === 'rowing_machine') {
      met = 4.9 + clampedLevel * 0.44;
    } else {
      met = 4.5 + clampedLevel * 0.35;
    }
  }

  const kcalPerMin = (met * 3.5 * weightKg) / 200;
  return Math.max(1, Math.round(kcalPerMin * durationMin));
}

export function buildCardioSummaryDetails(log: CardioLog): string {
  const mins = Math.max(1, Math.round(log.durationSec / 60));
  const parts: string[] = [`${mins} 分鐘`];

  if (typeof log.inclinePct === 'number') parts.push(`坡度 ${log.inclinePct}%`);
  if (typeof log.speedKmh === 'number') parts.push(`${log.speedKmh} km/h`);
  if (typeof log.level === 'number') parts.push(`Lv.${log.level}`);
  if (typeof log.floors === 'number') parts.push(`${log.floors} 層`);
  if (typeof log.distanceKm === 'number') parts.push(`${log.distanceKm} km`);
  if (typeof log.avgHeartRate === 'number') parts.push(`${log.avgHeartRate} bpm`);
  parts.push(`${log.estimatedCalories} kcal`);

  return parts.join(' · ');
}
