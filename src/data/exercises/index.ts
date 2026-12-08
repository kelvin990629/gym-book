import {
  EquipmentType,
  Exercise,
  ExerciseDifficulty,
  ResistanceProfile,
  SetType,
} from '../../types';
import { CHEST_EXERCISES } from './chest';
import { BACK_EXERCISES } from './back';
import { SHOULDERS_EXERCISES } from './shoulders';
import { ARMS_EXERCISES } from './arms';
import { LEGS_EXERCISES } from './legs';
import { CORE_EXERCISES } from './core';
import { POSTURE_EXERCISES } from './posture';

export const BUILT_IN_EXERCISES: Exercise[] = [
  ...CHEST_EXERCISES,
  ...BACK_EXERCISES,
  ...SHOULDERS_EXERCISES,
  ...ARMS_EXERCISES,
  ...LEGS_EXERCISES,
  ...CORE_EXERCISES,
  ...POSTURE_EXERCISES,
];

export const BUILT_IN_EXERCISE_MAP: Record<string, Exercise> = Object.fromEntries(
  BUILT_IN_EXERCISES.map((ex) => [ex.id, ex])
);

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  barbell: '槓鈴 Barbell',
  dumbbell: '啞鈴 Dumbbell',
  cable: '滑輪繩索 Cable',
  machine: '固定器械 Machine',
  smith: '史密斯機 Smith',
  bodyweight: '徒手／自重 Bodyweight',
  kettlebell: '壺鈴 Kettlebell',
  ez_bar: 'W槓／曲槓 EZ-Bar',
};

export const RESISTANCE_LABELS: Record<ResistanceProfile, string> = {
  stretched: '拉伸位極限張力',
  midrange: '中段全程穩定張力',
  shortened: '頂峰收縮最強張力',
};

export const DIFFICULTY_LABELS: Record<ExerciseDifficulty, string> = {
  beginner: '入門友善',
  intermediate: '中階進階',
  advanced: '高階技術',
};

export const SET_TYPE_LABELS: Record<
  SetType,
  { short: string; nameZh: string; badgeClass: string }
> = {
  warmup: {
    short: 'W',
    nameZh: '暖身組',
    badgeClass: 'bg-[var(--info-soft)] text-[var(--info)] border-[var(--info)]/30',
  },
  working: {
    short: '正',
    nameZh: '正式組',
    badgeClass: 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)]',
  },
  dropset: {
    short: 'D',
    nameZh: '遞減組',
    badgeClass: 'bg-[var(--warn-soft)] text-[var(--warn)] border-[var(--warn)]/30',
  },
  superset: {
    short: 'S',
    nameZh: '超級組',
    badgeClass: 'bg-[var(--ok-soft)] text-[var(--ok)] border-[var(--ok)]/30',
  },
  rest_pause: {
    short: 'RP',
    nameZh: '休息暫停',
    badgeClass: 'bg-[var(--info-soft)] text-[var(--info)] border-[var(--info)]/30',
  },
  failure: {
    short: 'F',
    nameZh: '力竭組',
    badgeClass: 'bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger)]/30',
  },
};

export function getFreeDbImageUrls(freeDbId?: string): [string, string] | null {
  if (!freeDbId) return null;
  const base = `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${freeDbId}`;
  return [`${base}/0.jpg`, `${base}/1.jpg`];
}
