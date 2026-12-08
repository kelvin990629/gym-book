import { AppLanguage, CardioLog, CardioType } from '../types';

export interface CardioPresetMeta {
  type: CardioType;
  labelZh: string;
  labelEn: string;
  shortLabelZh: string;
  shortLabelEn: string;
  subtitleZh: string;
  subtitleEn: string;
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
  tipEn: string;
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
    labelEn: 'Treadmill Incline Walk',
    shortLabelZh: '爬坡走路',
    shortLabelEn: 'Incline Walk',
    subtitleZh: '低衝擊高效燃脂・重訓後首選',
    subtitleEn: 'Low-impact Zone 2 fat burn · Post-lift staple',
    appleHealthActivity: 'Walking',
    defaultDurationMin: 30,
    defaultInclinePct: 12,
    defaultSpeedKmh: 4.8,
    baseMet: 6.2,
    showInclineSpeed: true,
    showLevelFloors: false,
    showDistance: true,
    tipZh: '建議雙手不要緊抓扶手借力，保持軀幹直立與自然擺臂；12% 坡度配 4.8 km/h 即可穩定維持 Zone 2 燃脂心率。',
    tipEn: 'Avoid hanging on the handrails; keep your torso upright with a natural arm swing. 12% incline at 4.8 km/h smoothly holds Zone 2 fat-burn heart rate.',
  },
  stairmaster: {
    type: 'stairmaster',
    labelZh: '樓梯機',
    labelEn: 'StairMaster',
    shortLabelZh: '樓梯機',
    shortLabelEn: 'StairMaster',
    subtitleZh: 'StairMaster・臀腿友善超高耗能',
    subtitleEn: 'Glute-friendly high calorie expenditure',
    appleHealthActivity: 'Stair Climbing',
    defaultDurationMin: 20,
    defaultLevel: 7,
    baseMet: 8.8,
    showInclineSpeed: false,
    showLevelFloors: true,
    showDistance: false,
    tipZh: '全腳掌踩實階梯再發力登階，避免聳肩趴在機台上；穩定速度連續踩 15–25 分鐘燃脂效率極高。',
    tipEn: 'Plant your full foot firmly on each step rather than tiptoeing, stay tall off the rails, and hold a steady pace for 15–25 minutes.',
  },
  treadmill_run: {
    type: 'treadmill_run',
    labelZh: '跑步機慢跑',
    labelEn: 'Treadmill Jog / Run',
    shortLabelZh: '慢跑',
    shortLabelEn: 'Treadmill Run',
    subtitleZh: '提升心肺攝氧量與穩定耗能',
    subtitleEn: 'Builds aerobic capacity & steady burn',
    appleHealthActivity: 'Running',
    defaultDurationMin: 25,
    defaultInclinePct: 1,
    defaultSpeedKmh: 8.5,
    baseMet: 9.0,
    showInclineSpeed: true,
    showLevelFloors: false,
    showDistance: true,
    tipZh: '建議預設設定 1% 坡度補償室內風阻，落地點維持在重心正下方，重訓腿日後可改為爬坡走路減少膝踝衝擊。',
    tipEn: 'Keep ~1% incline to offset indoor air resistance and land under your center of mass. Swap for incline walking on heavy leg days to spare joints.',
  },
  elliptical: {
    type: 'elliptical',
    labelZh: '滑步機',
    labelEn: 'Elliptical Trainer',
    shortLabelZh: '滑步機',
    shortLabelEn: 'Elliptical',
    subtitleZh: '零衝擊全身上下肢協調有氧',
    subtitleEn: 'Zero-impact full-body coordinated cardio',
    appleHealthActivity: 'Elliptical',
    defaultDurationMin: 25,
    defaultLevel: 6,
    baseMet: 6.4,
    showInclineSpeed: false,
    showLevelFloors: true,
    showDistance: true,
    tipZh: '腳跟貼實踏板勿踮腳尖，雙手主動推拉握把讓核心與背部共同參與。',
    tipEn: 'Keep heels planted on the pedals and actively push-pull the handles so upper back and core share the workload.',
  },
  stationary_bike: {
    type: 'stationary_bike',
    labelZh: '室內單車',
    labelEn: 'Stationary Bike',
    shortLabelZh: '室內單車',
    shortLabelEn: 'Cycling',
    subtitleZh: '關節低負荷・高轉速或間歇踩踏',
    subtitleEn: 'Joint-friendly steady cadence or intervals',
    appleHealthActivity: 'Cycling',
    defaultDurationMin: 30,
    defaultLevel: 6,
    baseMet: 6.8,
    showInclineSpeed: false,
    showLevelFloors: false,
    showDistance: true,
    tipZh: '座墊高度調整至最低點時膝蓋微彎約 25–30°；重訓後適合中低阻力、高迴轉速放鬆雙腿同時燃脂。',
    tipEn: 'Set seat height for a ~25–30° knee bend at the bottom stroke; moderate resistance with high RPM works great post-lifting.',
  },
  rowing_machine: {
    type: 'rowing_machine',
    labelZh: '划船機',
    labelEn: 'Rowing Machine',
    shortLabelZh: '划船機',
    shortLabelEn: 'Rowing',
    subtitleZh: '全身 85% 肌群動員的抗阻有氧',
    subtitleEn: 'Full-body low-impact ergometer conditioning',
    appleHealthActivity: 'Rowing',
    defaultDurationMin: 20,
    defaultLevel: 5,
    baseMet: 7.2,
    showInclineSpeed: false,
    showLevelFloors: false,
    showDistance: true,
    tipZh: '發力順序為「腿蹬 → 軀幹微後傾 → 手拉至下胸」，回放時順序相反，避免用腰背代償駝背拉槳。',
    tipEn: 'Drive in order: Legs → slight hip hinge → arm pull to lower ribs, reversing cleanly on recovery so lower back never rounds.',
  },
  other_cardio: {
    type: 'other_cardio',
    labelZh: '其他有氧',
    labelEn: 'Other Cardio',
    shortLabelZh: '其他有氧',
    shortLabelEn: 'Other',
    subtitleZh: '跳繩 / 戰繩 / HIIT / 戶外快走',
    subtitleEn: 'Jump rope / battle ropes / HIIT / brisk walk',
    appleHealthActivity: 'Mixed Cardio',
    defaultDurationMin: 20,
    baseMet: 6.0,
    showInclineSpeed: false,
    showLevelFloors: false,
    showDistance: true,
    tipZh: '可於「備註」註明項目名稱（如跳繩、戰繩間歇或戶外快走），並按體感心率微調預估消耗熱量。',
    tipEn: 'Log specific activity names in Notes (e.g., jump rope, sleds, brisk walk) and override calories with your watch reading if desired.',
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
      met = 5.6 + clampedLevel * 0.45;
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

export function getCardioLabel(type: CardioType, lang: AppLanguage): string {
  const meta = CARDIO_PRESETS[type];
  if (!meta) return type;
  return lang === 'en' ? meta.labelEn : meta.labelZh;
}

export function getCardioPresetText(type: CardioType, lang: AppLanguage): {
  label: string;
  shortLabel: string;
  subtitle: string;
  tip: string;
} {
  const m = CARDIO_PRESETS[type];
  return {
    label: lang === 'en' ? m.labelEn : m.labelZh,
    shortLabel: lang === 'en' ? m.shortLabelEn : m.shortLabelZh,
    subtitle: lang === 'en' ? m.subtitleEn : m.subtitleZh,
    tip: lang === 'en' ? m.tipEn : m.tipZh,
  };
}

export function buildCardioSummaryDetails(
  log: CardioLog,
  lang: AppLanguage = 'zh-TW'
): string {
  const mins = Math.max(1, Math.round(log.durationSec / 60));
  const parts: string[] = [lang === 'en' ? `${mins} min` : `${mins} 分鐘`];

  if (typeof log.inclinePct === 'number') {
    parts.push(lang === 'en' ? `Incline ${log.inclinePct}%` : `坡度 ${log.inclinePct}%`);
  }
  if (typeof log.speedKmh === 'number') parts.push(`${log.speedKmh} km/h`);
  if (typeof log.level === 'number') parts.push(`Lv.${log.level}`);
  if (typeof log.floors === 'number') {
    parts.push(lang === 'en' ? `${log.floors} floors` : `${log.floors} 層`);
  }
  if (typeof log.distanceKm === 'number') parts.push(`${log.distanceKm} km`);
  if (typeof log.avgHeartRate === 'number') parts.push(`${log.avgHeartRate} bpm`);
  parts.push(`${log.estimatedCalories} kcal`);

  return parts.join(' · ');
}
