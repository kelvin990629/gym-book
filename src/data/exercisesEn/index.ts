import type { ExerciseEnContent } from '../../i18n';
import { ARMS_EXERCISES_EN } from './arms';
import { BACK_EXERCISES_EN } from './back';
import { CHEST_EXERCISES_EN } from './chest';
import { CORE_EXERCISES_EN } from './core';
import { LEGS_EXERCISES_EN } from './legs';
import { POSTURE_EXERCISES_EN } from './posture';
import { SHOULDERS_EXERCISES_EN } from './shoulders';

export const EXERCISES_EN_MAP: Record<string, ExerciseEnContent> = {
  ...CHEST_EXERCISES_EN,
  ...BACK_EXERCISES_EN,
  ...SHOULDERS_EXERCISES_EN,
  ...ARMS_EXERCISES_EN,
  ...LEGS_EXERCISES_EN,
  ...CORE_EXERCISES_EN,
  ...POSTURE_EXERCISES_EN,
};
