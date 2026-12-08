import { ALL_SUB_MUSCLE_IDS, SUB_MUSCLES } from '../data/muscles';
import {
  AppLanguage,
  EquipmentType,
  Exercise,
  ExperienceLevel,
  LoggedExercise,
  MuscleGroupId,
  Routine,
  RoutineDay,
  RoutineExerciseItem,
  SubMuscleId,
  TrainingGoal,
  UserProfile,
  VolumeLandmarks,
  WorkoutLog,
} from '../types';

export function getGoalLabel(goal: TrainingGoal, lang: AppLanguage): string {
  if (lang === 'en') {
    const en: Record<TrainingGoal, string> = {
      hypertrophy: 'Hypertrophy',
      strength: 'Max Strength',
      powerbuilding: 'Powerbuilding',
      cut: 'Fat Loss Cut',
    };
    return en[goal];
  }
  const zh: Record<TrainingGoal, string> = {
    hypertrophy: '肌肥大',
    strength: '最大肌力',
    powerbuilding: '力量＋增肌',
    cut: '減脂保肌',
  };
  return zh[goal];
}

export function getLevelLabel(level: ExperienceLevel, lang: AppLanguage): string {
  if (lang === 'en') {
    const en: Record<ExperienceLevel, string> = {
      beginner: 'Beginner (<1 yr)',
      intermediate: 'Intermediate (1–3 yrs)',
      advanced: 'Advanced (3+ yrs)',
    };
    return en[level];
  }
  const zh: Record<ExperienceLevel, string> = {
    beginner: '新手（1年內）',
    intermediate: '中階（1–3年）',
    advanced: '進階（3年以上）',
  };
  return zh[level];
}

export type VolumeStatus =
  | 'zero'
  | 'below_mev'
  | 'mev_to_mav'
  | 'optimal_mav'
  | 'approaching_mrv'
  | 'above_mrv';

export interface SubMuscleVolumeReport {
  subMuscleId: SubMuscleId;
  directSets: number;
  synergistSets: number;
  effectiveSets: number;
  landmarks: VolumeLandmarks;
  status: VolumeStatus;
  adviceZh: string;
}

export interface ExercisePrescription {
  setsMin: number;
  setsMax: number;
  repMin: number;
  repMax: number;
  rirMin: number;
  rirMax: number;
  restSec: number;
  tempo: string;
  rationaleZh: string;
}

export interface DoubleProgressionAdvice {
  action: 'increase_weight' | 'increase_reps' | 'hold_and_refine' | 'baseline';
  headlineZh: string;
  detailZh: string;
  suggestedWeightKg?: number;
}

export interface MuscleRecoveryItem {
  subMuscleId: SubMuscleId;
  weeklyEffectiveSets: number;
  hoursSinceLastTrained: number | null;
  recoveryPct: number; // 0-100
  status: 'fresh' | 'recovering' | 'fatigued';
}

/**
 * Returns personalized weekly effective set landmarks scaled for experience level and training goal.
 */
export function getPersonalizedLandmarks(
  subMuscleId: SubMuscleId,
  level: ExperienceLevel,
  goal: TrainingGoal
): VolumeLandmarks {
  const base = SUB_MUSCLES[subMuscleId].landmarks[level];
  let factor = 1;
  if (goal === 'cut') factor = 0.72; // Maintain muscle with lower volume under caloric deficit
  else if (goal === 'strength') factor = 0.85;
  else if (goal === 'powerbuilding') factor = 0.95;

  const scale = (v: number, minVal: number) => Math.max(minVal, Math.round(v * factor));
  const mev = scale(base.mev, 1);
  const mavMin = Math.max(mev + 1, scale(base.mavMin, 2));
  const mavMax = Math.max(mavMin + 1, scale(base.mavMax, 3));
  const mrv = Math.max(mavMax + 1, scale(base.mrv, 4));
  return { mev, mavMin, mavMax, mrv };
}

/**
 * Computes weekly effective sets for every sub-muscle across a routine.
 * Primary target receives 1.0x per working set; secondary synergists receive 0.5x.
 * Warmup sets are excluded.
 */
export function calculateRoutineWeeklyVolume(
  routine: Routine,
  exercisesMap: Record<string, Exercise>,
  profile: Pick<UserProfile, 'level' | 'goal'>,
  lang: AppLanguage = 'zh-TW'
): SubMuscleVolumeReport[] {
  const isEn = lang === 'en';
  const direct = new Map<SubMuscleId, number>();
  const synergist = new Map<SubMuscleId, number>();
  for (const id of ALL_SUB_MUSCLE_IDS) {
    direct.set(id, 0);
    synergist.set(id, 0);
  }

  for (const day of routine.days) {
    for (const item of day.exercises) {
      if (item.defaultSetType === 'warmup' || item.sets <= 0) continue;
      const ex = exercisesMap[item.exerciseId];
      if (!ex) continue;

      for (const pm of ex.primaryMuscles) {
        direct.set(pm, (direct.get(pm) ?? 0) + item.sets);
      }
      for (const sm of ex.secondaryMuscles) {
        synergist.set(sm, (synergist.get(sm) ?? 0) + item.sets * 0.5);
      }
    }
  }

  return ALL_SUB_MUSCLE_IDS.map((subMuscleId) => {
    const d = direct.get(subMuscleId) ?? 0;
    const s = synergist.get(subMuscleId) ?? 0;
    const effectiveSets = Math.round((d + s) * 10) / 10;
    const landmarks = getPersonalizedLandmarks(subMuscleId, profile.level, profile.goal);

    let status: VolumeStatus;
    let adviceZh: string;

    if (effectiveSets === 0) {
      status = 'zero';
      adviceZh = isEn
        ? 'Uncovered in this split — add at least 1 exercise to reach MEV.'
        : '目前課表尚未覆蓋此細部部位，建議至少安排 1 個相關動作達 MEV 門檻。';
    } else if (effectiveSets < landmarks.mev) {
      status = 'below_mev';
      adviceZh = isEn
        ? `Below MEV (need ≥${landmarks.mev} sets); add ${(landmarks.mev - effectiveSets).toFixed(1)} effective sets.`
        : `低於最低有效量（需 ≥${landmarks.mev} 組），可再補 ${(landmarks.mev - effectiveSets).toFixed(1)} 有效組避免成為弱項。`;
    } else if (effectiveSets < landmarks.mavMin) {
      status = 'mev_to_mav';
      adviceZh = isEn
        ? `Meets maintenance/growth MEV threshold; push toward ${landmarks.mavMin}–${landmarks.mavMax} sets for priority growth.`
        : `已達維持與成長門檻（MEV），若想重點發展可微增至 ${landmarks.mavMin}–${landmarks.mavMax} 組。`;
    } else if (effectiveSets <= landmarks.mavMax) {
      status = 'optimal_mav';
      adviceZh = isEn
        ? `Right inside optimal hypertrophy range (MAV ${landmarks.mavMin}–${landmarks.mavMax} sets)!`
        : `位於科學最佳增肌區間（MAV ${landmarks.mavMin}–${landmarks.mavMax} 組），刺激與恢復極平衡！`;
    } else if (effectiveSets <= landmarks.mrv) {
      status = 'approaching_mrv';
      adviceZh = isEn
        ? `High volume approaching MRV (${landmarks.mrv} sets); monitor sleep & joint recovery closely.`
        : `偏高訓練量（接近上限 ${landmarks.mrv} 組），需注意睡眠營養與離心恢復，僅建議週期衝刺期採用。`;
    } else {
      status = 'above_mrv';
      adviceZh = isEn
        ? `Exceeds estimated recovery cap (MRV ${landmarks.mrv} sets)! Trim 2–3 sets or alternate bi-weekly.`
        : `超過預估恢復上限（MRV ${landmarks.mrv} 組）！建議刪減 2–3 組或調整為隔週輪換以防過勞。`;
    }

    return {
      subMuscleId,
      directSets: d,
      synergistSets: s,
      effectiveSets,
      landmarks,
      status,
      adviceZh,
    };
  });
}

export const analyzeRoutineVolume = calculateRoutineWeeklyVolume;

/**
 * Recommends optimal sets, rep range, RIR, rest seconds, and tempo for a specific exercise & user profile.
 */
export function getRecommendedPrescription(
  exercise: Exercise,
  profile: Pick<UserProfile, 'goal' | 'level' | 'defaultCompoundRestSec' | 'defaultIsolationRestSec'>,
  lang: AppLanguage = 'zh-TW'
): ExercisePrescription {
  const { goal, level } = profile;
  const isEn = lang === 'en';

  const baseSets = (() => {
    if (level === 'beginner') return exercise.isCompound ? [2, 3] : [2, 3];
    if (level === 'intermediate') return exercise.isCompound ? [3, 4] : [3, 4];
    return exercise.isCompound ? [3, 5] : [3, 4];
  })();

  if (goal === 'strength' && exercise.isCompound) {
    return {
      setsMin: baseSets[0],
      setsMax: baseSets[1],
      repMin: 3,
      repMax: 6,
      rirMin: 1,
      rirMax: 3,
      restSec: Math.max(180, profile.defaultCompoundRestSec),
      tempo: '2-1-X-0',
      rationaleZh: isEn
        ? 'Strength compound bias: low reps with heavy mechanical tension and full rest keep bar speed crisp.'
        : '最大肌力導向複合大項：低次數高機械張力搭配長休息，確保神經系統充沛不變形。',
    };
  }

  if (goal === 'powerbuilding' && exercise.isCompound) {
    return {
      setsMin: baseSets[0],
      setsMax: baseSets[1],
      repMin: 5,
      repMax: 8,
      rirMin: 1,
      rirMax: 2,
      restSec: Math.max(150, profile.defaultCompoundRestSec),
      tempo: '2-1-1-0',
      rationaleZh: isEn
        ? 'Powerbuilding zone: balances top-end neural strength gains with myofibrillar hypertrophy.'
        : '力量增肌混合區間：兼顧神經力量突破與肌纖維粗度累積。',
    };
  }

  if (goal === 'cut') {
    return {
      setsMin: Math.max(2, baseSets[0] - 1),
      setsMax: baseSets[1] - 1,
      repMin: exercise.isCompound ? 6 : 10,
      repMax: exercise.isCompound ? 10 : 15,
      rirMin: 1,
      rirMax: 2,
      restSec: exercise.isCompound
        ? Math.min(150, profile.defaultCompoundRestSec)
        : Math.min(75, profile.defaultIsolationRestSec),
      tempo: '2-1-1-0',
      rationaleZh: isEn
        ? 'Fat-loss retention mode: trimmed total sets preserve recovery while holding heavy tension to keep lean mass.'
        : '減脂保肌模式：精簡總組數避免恢復崩潰，同時保持足夠高負荷守住瘦體重。',
    };
  }

  if (exercise.isCompound) {
    return {
      setsMin: baseSets[0],
      setsMax: baseSets[1],
      repMin: 6,
      repMax: 12,
      rirMin: 1,
      rirMax: 2,
      restSec: profile.defaultCompoundRestSec,
      tempo: '3-1-1-0',
      rationaleZh: isEn
        ? 'Hypertrophy compound sweet spot: multi-joint loading at 1–2 RIR maximizes stimulus-to-fatigue ratio.'
        : '肌肥大複合黃金區間：多關節高負重搭配 1–2 次保留次數，獲得最佳刺激疲勞比。',
    };
  }

  const isSmallEndurance =
    exercise.primaryMuscles.includes('calves_soleus') ||
    exercise.primaryMuscles.includes('forearms') ||
    exercise.primaryMuscles.includes('rotator_cuff') ||
    exercise.primaryMuscles.includes('side_delts') ||
    exercise.primaryMuscles.includes('rear_delts');

  return {
    setsMin: baseSets[0],
    setsMax: baseSets[1],
    repMin: isSmallEndurance ? 12 : 10,
    repMax: isSmallEndurance ? 20 : 15,
    rirMin: 0,
    rirMax: 1,
    restSec: profile.defaultIsolationRestSec,
    tempo: '2-1-1-1',
    rationaleZh: isEn
      ? isSmallEndurance
        ? 'High-endurance small muscle isolation: higher reps with controlled pauses drive safe metabolic pump.'
        : 'Single-joint hypertrophy isolation: low joint stress allows training right down to 0–1 RIR.'
      : isSmallEndurance
      ? '耐疲勞小肌群孤立：較高次數結合頂峰或底端停頓，安全創造高度代謝壓力與泵感。'
      : '單關節孤立肌肥大：關節負荷低，可安心推進到接近完全力竭（RIR 0–1）。',
  };
}

/**
 * Double progression analyzer based on the previous logged session for an exercise.
 */
export function suggestNextTarget(
  exercise: Exercise,
  lastLogged: LoggedExercise | undefined,
  targetRepMin: number,
  targetRepMax: number,
  unit: 'kg' | 'lb',
  lang: AppLanguage = 'zh-TW'
): DoubleProgressionAdvice {
  const isEn = lang === 'en';
  if (!lastLogged) {
    return {
      action: 'baseline',
      headlineZh: isEn ? 'First Baseline Session' : '首次記錄基準日',
      detailZh: isEn
        ? `Pick a weight you can lift cleanly for ${targetRepMin}–${targetRepMax} reps at 1–2 RIR to establish your baseline.`
        : `選取能以標準動作完成 ${targetRepMin}–${targetRepMax} 下（保留 1–2 下餘力）的重量作為基準起點。`,
    };
  }

  const workingSets = lastLogged.sets.filter(
    (s) => s.completed && s.setType !== 'warmup' && s.reps > 0
  );

  if (workingSets.length === 0) {
    return {
      action: 'baseline',
      headlineZh: isEn ? 'Build Working-Set Baseline' : '建立正式組基準',
      detailZh: isEn
        ? `Aim for ${targetRepMin}–${targetRepMax} strict reps across your working sets.`
        : `目標完成 ${targetRepMin}–${targetRepMax} 下標準次數。`,
    };
  }

  const topWeightKg = Math.max(...workingSets.map((s) => s.weightKg));
  const allHitMax = workingSets.every((s) => s.reps >= targetRepMax);
  const avgReps =
    workingSets.reduce((sum, s) => sum + s.reps, 0) / workingSets.length;

  const formatW = (kg: number) => {
    if (unit === 'kg') return `${Math.round(kg * 4) / 4} kg`;
    const lb = Math.round((kg * 2.20462) / 2.5) * 2.5;
    return `${lb} lb`;
  };

  if (allHitMax && topWeightKg > 0) {
    const stepKg = exercise.isCompound ? 2.5 : 1.25;
    const nextKg = Math.round((topWeightKg + stepKg) * 4) / 4;
    return {
      action: 'increase_weight',
      headlineZh: isEn
        ? `Increase load to ${formatW(nextKg)}!`
        : `建議加重至 ${formatW(nextKg)}！`,
      detailZh: isEn
        ? `You hit ≥${targetRepMax} reps across all ${workingSets.length} sets last session — bump load and rebuild from ${targetRepMin} reps.`
        : `上次全部 ${workingSets.length} 組皆已達標 ≥${targetRepMax} 下，今天可上調重量並從 ${targetRepMin} 下重新累積。`,
      suggestedWeightKg: nextKg,
    };
  }

  if (avgReps >= targetRepMin) {
    return {
      action: 'increase_reps',
      headlineZh: isEn
        ? `Hold ${formatW(topWeightKg)} · Aim for +1 rep`
        : `維持 ${formatW(topWeightKg)} · 嘗試多做 +1 下`,
      detailZh: isEn
        ? `Last avg was ${avgReps.toFixed(1)} reps — build every set cleanly toward ${targetRepMax} reps before adding load.`
        : `上次平均 ${avgReps.toFixed(1)} 下，先在同重量把每組次數推向 ${targetRepMax} 下再升重。`,
      suggestedWeightKg: topWeightKg,
    };
  }

  return {
    action: 'hold_and_refine',
    headlineZh: isEn
      ? `Hold ${formatW(topWeightKg)} · Refine Technique`
      : `保持 ${formatW(topWeightKg)} · 專注動作標準`,
    detailZh: isEn
      ? `Slightly below the ${targetRepMin}-rep floor last time — own clean ROM & tempo today or trim 5% load.`
      : `上次略低於目標下限 ${targetRepMin} 下，今日先穩固行程與離心控制，若偏重可微降 5%。`,
    suggestedWeightKg: topWeightKg,
  };
}

/**
 * Computes recent 7-day weekly volume and recovery percentage per sub-muscle.
 */
export function calculateMuscleRecovery(
  logs: WorkoutLog[],
  exercisesMap: Record<string, Exercise>,
  nowMs: number = Date.now()
): Record<SubMuscleId, MuscleRecoveryItem> {
  const sevenDaysAgo = nowMs - 7 * 24 * 3600 * 1000;
  const result = {} as Record<SubMuscleId, MuscleRecoveryItem>;

  const weeklySets = new Map<SubMuscleId, number>();
  const lastTrainedAt = new Map<SubMuscleId, number>();

  for (const id of ALL_SUB_MUSCLE_IDS) {
    weeklySets.set(id, 0);
  }

  for (const log of logs) {
    const logTime = log.endedAt || log.startedAt;
    const within7d = logTime >= sevenDaysAgo;

    for (const loggedEx of log.exercises) {
      const ex = exercisesMap[loggedEx.exerciseId];
      if (!ex) continue;
      const validSets = loggedEx.sets.filter(
        (s) => s.completed && s.setType !== 'warmup'
      ).length;
      if (validSets === 0) continue;

      const updateMuscle = (m: SubMuscleId, weight: number) => {
        if (within7d) {
          weeklySets.set(m, (weeklySets.get(m) ?? 0) + validSets * weight);
        }
        const prev = lastTrainedAt.get(m);
        if (!prev || logTime > prev) {
          lastTrainedAt.set(m, logTime);
        }
      };

      ex.primaryMuscles.forEach((m) => updateMuscle(m, 1));
      ex.secondaryMuscles.forEach((m) => updateMuscle(m, 0.5));
    }
  }

  for (const id of ALL_SUB_MUSCLE_IDS) {
    const last = lastTrainedAt.get(id);
    const hrs = last ? Math.max(0, (nowMs - last) / (3600 * 1000)) : null;
    const reqHrs = SUB_MUSCLES[id].recoveryHours;
    const recoveryPct =
      hrs === null ? 100 : Math.min(100, Math.round((hrs / reqHrs) * 100));

    let status: MuscleRecoveryItem['status'] = 'fresh';
    if (recoveryPct < 60) status = 'fatigued';
    else if (recoveryPct < 90) status = 'recovering';

    result[id] = {
      subMuscleId: id,
      weeklyEffectiveSets: Math.round((weeklySets.get(id) ?? 0) * 10) / 10,
      hoursSinceLastTrained: hrs === null ? null : Math.round(hrs),
      recoveryPct,
      status,
    };
  }

  return result;
}

/**
 * Finds best substitutes prioritizing user's available equipment.
 */
export function findBestSubstitutes(
  exercise: Exercise,
  allExercises: Exercise[],
  availableEquipment?: EquipmentType[],
  limit = 4
): Exercise[] {
  const byId = Object.fromEntries(allExercises.map((e) => [e.id, e]));
  const eqSet = availableEquipment ? new Set(availableEquipment) : null;

  const curated = exercise.substitutes
    .map((id) => byId[id])
    .filter((e): e is Exercise => Boolean(e) && e.id !== exercise.id);

  const candidates = allExercises.filter(
    (e) => e.id !== exercise.id && e.groupId === exercise.groupId
  );

  const score = (cand: Exercise) => {
    let s = 0;
    const sharedPrimary = cand.primaryMuscles.filter((m) =>
      exercise.primaryMuscles.includes(m)
    ).length;
    s += sharedPrimary * 25;
    if (cand.movementPattern === exercise.movementPattern) s += 15;
    if (cand.isCompound === exercise.isCompound) s += 8;
    if (curated.some((c) => c.id === cand.id)) s += 20;
    if (eqSet && !eqSet.has(cand.equipment)) s -= 40;
    return s;
  };

  const merged = Array.from(new Set([...curated, ...candidates]));
  return merged.sort((a, b) => score(b) - score(a)).slice(0, limit);
}

export interface SmartRoutineInput {
  name?: string;
  goal: TrainingGoal;
  level: ExperienceLevel;
  daysPerWeek: number;
  availableEquipment: EquipmentType[];
  priorityGroups?: MuscleGroupId[];
  lang?: AppLanguage;
}

/**
 * Generates a scientifically balanced custom routine matching days/week, goal, experience level,
 * available gym equipment, and optional priority muscle groups.
 */
export function generateSmartRoutine(
  input: SmartRoutineInput,
  allExercises: Exercise[],
  lang?: AppLanguage
): Routine {
  const resolvedLang = lang ?? input.lang ?? 'zh-TW';
  const isEn = resolvedLang === 'en';
  const { goal, level, daysPerWeek, availableEquipment, priorityGroups = [] } = input;
  const eqSet = new Set(availableEquipment);
  const byId = Object.fromEntries(allExercises.map((e) => [e.id, e]));

  const pickAvailable = (preferredIds: string[]): Exercise | undefined => {
    for (const id of preferredIds) {
      const ex = byId[id];
      if (ex && eqSet.has(ex.equipment)) return ex;
    }
    const firstValid = preferredIds.map((id) => byId[id]).find(Boolean);
    if (!firstValid) return undefined;
    return (
      allExercises.find(
        (e) =>
          e.groupId === firstValid.groupId &&
          e.primaryMuscles.some((m) => firstValid.primaryMuscles.includes(m)) &&
          eqSet.has(e.equipment)
      ) ?? firstValid
    );
  };

  const makeItem = (
    preferredIds: string[],
    idx: number,
    dayIdx: number
  ): RoutineExerciseItem | null => {
    const ex = pickAvailable(preferredIds);
    if (!ex) return null;

    const rx = getRecommendedPrescription(
      ex,
      {
        goal,
        level,
        defaultCompoundRestSec: 150,
        defaultIsolationRestSec: 75,
      },
      resolvedLang
    );

    const isPriority = priorityGroups.includes(ex.groupId);
    const sets = Math.min(
      5,
      Math.max(2, rx.setsMin + (isPriority ? 1 : 0))
    );

    return {
      id: `gen_${dayIdx}_${idx}_${ex.id}`,
      exerciseId: ex.id,
      sets,
      repMin: rx.repMin,
      repMax: rx.repMax,
      targetRir: rx.rirMin,
      restSec: rx.restSec,
      defaultSetType: 'working',
    };
  };

  const buildDay = (
    dayIdx: number,
    name: string,
    focusZh: string,
    pools: string[][]
  ): RoutineDay => ({
    id: `gen_day_${dayIdx}`,
    name,
    focusZh,
    exercises: pools
      .map((pool, i) => makeItem(pool, i, dayIdx))
      .filter((x): x is RoutineExerciseItem => x !== null),
  });

  const pushPoolsA: string[][] = [
    ['bb_flat_bench', 'db_flat_press', 'machine_chest_press', 'pushups'],
    ['db_incline_press', 'smith_incline_press', 'bb_incline_bench', 'machine_incline_press'],
    ['pec_deck_fly', 'cable_mid_fly', 'db_incline_fly', 'svend_press'],
    ['seated_db_shoulder_press', 'machine_shoulder_press', 'standing_ohp', 'arnold_press'],
    ['cable_lateral_raise', 'db_lateral_raise', 'leaning_db_lateral_raise', 'machine_lateral_raise'],
    ['overhead_rope_triceps_ext', 'single_arm_overhead_db_ext', 'ez_skullcrusher', 'triceps_dips'],
    ['cable_rope_pushdown', 'cable_bar_pushdown', 'machine_triceps_ext', 'close_grip_bench'],
  ];

  const pushPoolsB: string[][] = [
    ['smith_incline_press', 'db_incline_press', 'bb_incline_bench', 'machine_incline_press'],
    ['chest_dips', 'cable_high_fly', 'bb_decline_bench', 'machine_chest_press'],
    ['cable_low_to_high_fly', 'db_incline_fly', 'pec_deck_fly', 'pushups'],
    ['db_lateral_raise', 'cable_lateral_raise', 'machine_lateral_raise', 'leaning_db_lateral_raise'],
    ['ez_skullcrusher', 'overhead_rope_triceps_ext', 'single_arm_overhead_db_ext', 'close_grip_bench'],
    ['cable_bar_pushdown', 'machine_triceps_ext', 'cable_rope_pushdown', 'triceps_dips'],
  ];

  const pullPoolsA: string[][] = [
    ['pullups', 'lat_pulldown_wide', 'chinups', 'inverted_row'],
    ['chest_supported_tbar_row', 'chest_supported_db_row', 'bb_bent_over_row', 'seated_cable_row_wide'],
    ['single_arm_lat_pulldown', 'lat_pulldown_neutral', 'single_arm_db_row', 'straight_arm_pulldown'],
    ['reverse_pec_deck', 'bent_over_db_rear_fly', 'cable_rear_delt_cross', 'cable_face_pull'],
    ['bayesian_cable_curl', 'incline_db_curl', 'db_alternating_curl', 'ez_bar_curl'],
    ['db_hammer_curl', 'cable_rope_hammer_curl', 'reverse_barbell_curl'],
    ['db_shrug', 'bb_shrug', 'farmers_walk'],
  ];

  const pullPoolsB: string[][] = [
    ['bb_bent_over_row', 'single_arm_db_row', 'machine_iso_row', 'inverted_row'],
    ['lat_pulldown_neutral', 'chinups', 'single_arm_lat_pulldown', 'pullups'],
    ['seated_cable_row_wide', 'chest_supported_db_row', 'kelso_shrug'],
    ['cable_face_pull', 'cable_rear_delt_cross', 'bent_over_db_rear_fly', 'reverse_pec_deck'],
    ['preacher_curl', 'spider_curl', 'concentration_curl', 'db_alternating_curl'],
    ['cable_rope_hammer_curl', 'db_hammer_curl', 'bb_wrist_curl'],
  ];

  const legsPoolsA: string[][] = [
    ['bb_high_bar_squat', 'goblet_squat', 'hack_squat', 'leg_press'],
    ['seated_leg_curl', 'lying_leg_curl', 'bb_rdl', 'db_rdl'],
    ['leg_press', 'bulgarian_split_squat', 'db_walking_lunge'],
    ['leg_extension', 'db_step_up', 'smith_squat'],
    ['hip_adduction_machine', 'copenhagen_plank', 'bb_low_bar_squat'],
    ['standing_calf_raise', 'leg_press_calf_raise', 'seated_calf_raise'],
    ['cable_kneeling_crunch', 'hanging_leg_raise', 'rkc_plank'],
  ];

  const legsPoolsB: string[][] = [
    ['bb_rdl', 'db_rdl', 'bb_sldl', 'back_extension_glute'],
    ['hack_squat', 'bb_front_squat', 'bulgarian_split_squat', 'goblet_squat'],
    ['bb_hip_thrust', 'machine_hip_thrust', 'cable_pull_through', 'back_extension_glute'],
    ['lying_leg_curl', 'seated_leg_curl', 'nordic_hamstring_curl'],
    ['hip_abduction_machine', 'cable_glute_kickback', 'db_walking_lunge'],
    ['seated_calf_raise', 'standing_calf_raise', 'leg_press_calf_raise'],
    ['hanging_leg_raise', 'ab_wheel_rollout', 'pallof_press'],
  ];

  const upperPoolsA: string[][] = [
    ['bb_flat_bench', 'db_flat_press', 'machine_chest_press', 'pushups'],
    ['bb_bent_over_row', 'chest_supported_tbar_row', 'single_arm_db_row', 'inverted_row'],
    ['db_incline_press', 'smith_incline_press', 'machine_incline_press', 'chest_dips'],
    ['lat_pulldown_wide', 'pullups', 'lat_pulldown_neutral'],
    ['db_lateral_raise', 'cable_lateral_raise', 'machine_lateral_raise'],
    ['ez_bar_curl', 'db_alternating_curl', 'bayesian_cable_curl'],
    ['cable_bar_pushdown', 'cable_rope_pushdown', 'single_arm_overhead_db_ext'],
  ];

  const upperPoolsB: string[][] = [
    ['db_incline_press', 'bb_incline_bench', 'smith_incline_press', 'pushups'],
    ['chinups', 'lat_pulldown_neutral', 'single_arm_lat_pulldown', 'inverted_row'],
    ['seated_db_shoulder_press', 'machine_shoulder_press', 'standing_ohp'],
    ['seated_cable_row_wide', 'chest_supported_db_row', 'machine_iso_row'],
    ['pec_deck_fly', 'cable_high_fly', 'db_incline_fly'],
    ['cable_face_pull', 'reverse_pec_deck', 'bent_over_db_rear_fly'],
    ['overhead_rope_triceps_ext', 'ez_skullcrusher', 'single_arm_overhead_db_ext'],
    ['incline_db_curl', 'preacher_curl', 'db_hammer_curl'],
  ];

  const fullBodyA: string[][] = [
    ['bb_high_bar_squat', 'goblet_squat', 'hack_squat', 'leg_press'],
    ['db_flat_press', 'bb_flat_bench', 'machine_chest_press', 'pushups'],
    ['seated_cable_row_close', 'single_arm_db_row', 'chest_supported_tbar_row', 'inverted_row'],
    ['seated_leg_curl', 'db_rdl', 'lying_leg_curl'],
    ['db_lateral_raise', 'cable_lateral_raise', 'leaning_db_lateral_raise'],
    ['rkc_plank', 'dead_bug', 'ab_wheel_rollout'],
  ];

  const fullBodyB: string[][] = [
    ['db_rdl', 'bb_rdl', 'back_extension_glute'],
    ['lat_pulldown_wide', 'pullups', 'chinups', 'single_arm_lat_pulldown'],
    ['seated_db_shoulder_press', 'standing_ohp', 'machine_shoulder_press', 'arnold_press'],
    ['leg_press', 'bulgarian_split_squat', 'db_walking_lunge', 'goblet_squat'],
    ['cable_face_pull', 'reverse_pec_deck', 'bent_over_db_rear_fly'],
    ['ez_bar_curl', 'db_alternating_curl'],
    ['cable_rope_pushdown', 'single_arm_overhead_db_ext'],
  ];

  const fullBodyC: string[][] = [
    ['bulgarian_split_squat', 'db_walking_lunge', 'hack_squat', 'goblet_squat'],
    ['db_incline_press', 'bb_incline_bench', 'smith_incline_press', 'chest_dips'],
    ['single_arm_db_row', 'chest_supported_db_row', 'bb_bent_over_row', 'inverted_row'],
    ['bb_hip_thrust', 'machine_hip_thrust', 'cable_pull_through', 'back_extension_glute'],
    ['standing_calf_raise', 'seated_calf_raise', 'leg_press_calf_raise'],
    ['cable_kneeling_crunch', 'hanging_leg_raise', 'pallof_press'],
  ];

  let days: RoutineDay[] = [];
  if (daysPerWeek <= 2) {
    days = isEn
      ? [
          buildDay(1, 'Day 1 · Full Body A (Squat + Bench + Row + Core)', 'Balanced full-body tension', fullBodyA),
          buildDay(2, 'Day 2 · Full Body B (Hinge + OHP + Pulldown + Arms)', 'Posterior chain & upper balance', fullBodyB),
        ]
      : [
          buildDay(1, 'Day 1 · 全身訓練 A（蹲＋推＋划船＋核心）', '全身大肌群均勻刺激', fullBodyA),
          buildDay(2, 'Day 2 · 全身訓練 B（髖鉸鏈＋肩推＋下拉＋手臂）', '後鏈與上肢全面平衡', fullBodyB),
        ];
  } else if (daysPerWeek === 3) {
    days = isEn
      ? [
          buildDay(1, 'Day 1 · Full Body A (Squat + Flat Push + Row)', 'Anterior legs + horizontal push/pull', fullBodyA),
          buildDay(2, 'Day 2 · Full Body B (Hinge + OHP + Pulldown)', 'Posterior hinge + vertical push/pull', fullBodyB),
          buildDay(3, 'Day 3 · Full Body C (Unilateral + Incline + Calves)', 'Single-leg stability + weak-point work', fullBodyC),
        ]
      : [
          buildDay(1, 'Day 1 · 全身 A（蹲＋平推＋划船）', '下肢前鏈＋上肢水平推拉', fullBodyA),
          buildDay(2, 'Day 2 · 全身 B（硬舉系＋肩推＋下拉）', '後鏈髖伸＋上肢垂直推拉', fullBodyB),
          buildDay(3, 'Day 3 · 全身 C（單腿＋上胸＋小腿核心）', '單邊平衡＋細部肌群補強', fullBodyC),
        ];
  } else if (daysPerWeek === 4) {
    days = isEn
      ? [
          buildDay(1, 'Day 1 · Upper A (Horizontal Strength)', 'Primary chest & back + delts + arms', upperPoolsA),
          buildDay(2, 'Day 2 · Lower A (Squat & Quads)', 'Squat + leg curl + calves & core', legsPoolsA),
          buildDay(3, 'Day 3 · Upper B (Incline & Vertical)', 'Upper chest + rear/side delts + long-head arms', upperPoolsB),
          buildDay(4, 'Day 4 · Lower B (Posterior Chain & Glutes)', 'RDL + split squat + hip thrust + soleus', legsPoolsB),
        ]
      : [
          buildDay(1, 'Day 1 · Upper A（上肢水平主力）', '胸背主力＋中束＋手臂', upperPoolsA),
          buildDay(2, 'Day 2 · Lower A（股四深蹲主力）', '深蹲＋腿後勾＋小腿與核心', legsPoolsA),
          buildDay(3, 'Day 3 · Upper B（上斜垂直與上背）', '上胸＋肩＋後束＋長頭伸展', upperPoolsB),
          buildDay(4, 'Day 4 · Lower B（後鏈與臀部主力）', 'RDL＋單腿＋臀推＋比目魚', legsPoolsB),
        ];
  } else if (daysPerWeek === 5) {
    days = isEn
      ? [
          buildDay(1, 'Day 1 · Upper (Compound Strength)', 'Balanced upper compound stimulation', upperPoolsA),
          buildDay(2, 'Day 2 · Lower (Compound Base)', 'Squat + RDL + legs & core', legsPoolsA),
          buildDay(3, 'Day 3 · Push (Chest, Delts & Triceps)', 'Full chest angles + laterals + triceps', pushPoolsA),
          buildDay(4, 'Day 4 · Pull (Lats, Mid Back & Biceps)', 'Vertical & horizontal pull + rear delts + curls', pullPoolsA),
          buildDay(5, 'Day 5 · Legs (Glutes, Hack Squat & Calves)', 'Hack squat + hip thrust + unilateral + calves', legsPoolsB),
        ]
      : [
          buildDay(1, 'Day 1 · Upper（上肢綜合主軸）', '全上肢大重量平衡刺激', upperPoolsA),
          buildDay(2, 'Day 2 · Lower（下肢綜合主軸）', '深蹲＋RDL＋腿部與核心', legsPoolsA),
          buildDay(3, 'Day 3 · Push（胸肩三頭專項）', '全胸角度＋側平舉＋三頭', pushPoolsA),
          buildDay(4, 'Day 4 · Pull（背闊厚背與二頭）', '垂直與水平背＋後束＋二頭', pullPoolsA),
          buildDay(5, 'Day 5 · Legs（單腿臀大與精雕）', '哈克/臀推＋單腿＋內外展＋小腿', legsPoolsB),
        ];
  } else {
    days = isEn
      ? [
          buildDay(1, 'Day 1 · Push A (Flat Bench, Delts & Triceps)', 'Horizontal push + long-head triceps', pushPoolsA),
          buildDay(2, 'Day 2 · Pull A (Pull-Ups, Mid Back & Biceps)', 'Back width & thickness + biceps peak', pullPoolsA),
          buildDay(3, 'Day 3 · Legs A (Squats, Quads & Calves)', 'Quad dominant + hamstrings + abs', legsPoolsA),
          buildDay(4, 'Day 4 · Push B (Incline, Lower Chest & Delts)', 'Upper chest + shoulder width', pushPoolsB),
          buildDay(5, 'Day 5 · Pull B (Rows, Face Pull & Short Head)', 'Mid-back thickness + cuff + curls', pullPoolsB),
          buildDay(6, 'Day 6 · Legs B (RDL, Hip Thrust & Single-Leg)', 'Posterior hamstrings, glutes & obliques', legsPoolsB),
        ]
      : [
          buildDay(1, 'Day 1 · Push A（平胸＋肩推＋三頭）', '胸部推力與三頭長頭', pushPoolsA),
          buildDay(2, 'Day 2 · Pull A（引體＋中背＋二頭）', '背部寬厚度＋二頭長頭', pullPoolsA),
          buildDay(3, 'Day 3 · Legs A（深蹲＋股四＋小腿）', '股四主導＋膕繩＋腹直肌', legsPoolsA),
          buildDay(4, 'Day 4 · Push B（上胸＋下胸＋中束）', '鎖骨上胸與肩寬強化', pushPoolsB),
          buildDay(5, 'Day 5 · Pull B（划船＋臉拉＋短頭）', '中背厚實＋肩袖＋二頭短頭', pullPoolsB),
          buildDay(6, 'Day 6 · Legs B（RDL＋臀推＋單腿）', '後鏈膕繩臀部與側腹', legsPoolsB),
        ];
  }

  const ts = Date.now();
  return {
    id: `routine_${ts}`,
    name:
      input.name?.trim() ||
      (isEn
        ? `Custom ${days.length}-Day ${getGoalLabel(goal, 'en')} Split`
        : `專屬 ${days.length} 日${getGoalLabel(goal, 'zh-TW')}科學課表`),
    descriptionZh: isEn
      ? `Science-based split auto-configured for your equipment, ${getLevelLabel(level, 'en')} level, and ${getGoalLabel(goal, 'en')} goal.`
      : `依個人器材、${level === 'beginner' ? '新手' : level === 'intermediate' ? '中階' : '進階'}訓練年資與 ${getGoalLabel(goal, 'zh-TW')} 目標自動配置之科學分化課表。`,
    goal,
    daysPerWeek: days.length,
    days,
    createdAt: ts,
    updatedAt: ts,
  };
}
