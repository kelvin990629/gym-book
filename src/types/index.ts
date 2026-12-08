export type MuscleGroupId =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'arms'
  | 'legs'
  | 'core';

export type SubMuscleId =
  | 'upper_chest'
  | 'mid_chest'
  | 'lower_chest'
  | 'lats'
  | 'upper_back'
  | 'upper_traps'
  | 'lower_back'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'rotator_cuff'
  | 'biceps_long'
  | 'biceps_short'
  | 'brachialis'
  | 'triceps_long'
  | 'triceps_lateral_medial'
  | 'forearms'
  | 'quads'
  | 'hamstrings'
  | 'glutes_max'
  | 'glutes_med'
  | 'adductors'
  | 'calves_gastroc'
  | 'calves_soleus'
  | 'abs'
  | 'obliques'
  | 'transverse_core';

export type EquipmentType =
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'smith'
  | 'bodyweight'
  | 'kettlebell'
  | 'ez_bar';

export type SetType =
  | 'warmup'
  | 'working'
  | 'dropset'
  | 'superset'
  | 'rest_pause'
  | 'failure';

export type TrainingGoal = 'hypertrophy' | 'strength' | 'powerbuilding' | 'cut';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type ResistanceProfile = 'stretched' | 'midrange' | 'shortened';
export type ExerciseDifficulty = 'beginner' | 'intermediate' | 'advanced';

export type MovementPattern =
  | 'horizontal_push'
  | 'incline_push'
  | 'decline_push'
  | 'chest_fly'
  | 'vertical_pull'
  | 'horizontal_pull'
  | 'hip_hinge'
  | 'vertical_push'
  | 'lateral_raise'
  | 'rear_delt_fly'
  | 'external_rotation'
  | 'elbow_flexion'
  | 'elbow_extension'
  | 'wrist_curl'
  | 'squat'
  | 'lunge'
  | 'leg_extension'
  | 'leg_curl'
  | 'hip_thrust'
  | 'hip_abduction_adduction'
  | 'calf_raise'
  | 'spinal_flexion'
  | 'anti_extension_plank'
  | 'anti_rotation_rotation'
  | 'carry';

export interface VolumeLandmarks {
  mev: number;
  mavMin: number;
  mavMax: number;
  mrv: number;
}

export interface SubMuscleInfo {
  id: SubMuscleId;
  groupId: MuscleGroupId;
  nameZh: string;
  nameEn: string;
  functionZh: string;
  recoveryHours: 48 | 60 | 72;
  landmarks: Record<ExperienceLevel, VolumeLandmarks>;
}

export interface MuscleGroupInfo {
  id: MuscleGroupId;
  nameZh: string;
  nameEn: string;
  shortDescZh: string;
}

export interface CommonErrorItem {
  mistakeZh: string;
  whyBadZh: string;
  riskLevel: 'high' | 'medium' | 'low';
  fixZh: string;
}

export interface FormSteps {
  setupZh: string[];
  executionZh: string[];
  breathingZh: string;
  cueZh: string;
}

export interface Exercise {
  id: string;
  nameZh: string;
  nameEn: string;
  aliases?: string[];
  groupId: MuscleGroupId;
  primaryMuscles: SubMuscleId[];
  secondaryMuscles: SubMuscleId[];
  equipment: EquipmentType;
  isCompound: boolean;
  resistanceProfile: ResistanceProfile;
  difficulty: ExerciseDifficulty;
  movementPattern: MovementPattern;
  formSteps: FormSteps;
  commonErrors: CommonErrorItem[];
  substitutes: string[];
  recommendedTipsZh?: string;
  freeDbId?: string;
  youtubeQueryZh: string;
  youtubeQueryEn: string;
  isCustom?: boolean;
}

export interface ExerciseOverride {
  exerciseId: string;
  personalNote?: string;
  seatSetting?: string;
  gripSetting?: string;
  customYoutubeUrl?: string;
  isFavorite?: boolean;
  updatedAt: number;
}

export interface UserProfile {
  id: 'default';
  goal: TrainingGoal;
  level: ExperienceLevel;
  daysPerWeek: number;
  availableEquipment: EquipmentType[];
  weightUnit: 'kg' | 'lb';
  bodyWeightKg: number;
  heightCm?: number;
  theme: 'dark' | 'light';
  defaultCompoundRestSec: number;
  defaultIsolationRestSec: number;
  appleShortcutName: string;
  githubToken?: string;
  gistId?: string;
  geminiApiKey?: string;
  lastSyncAt?: number;
  updatedAt: number;
}

export interface RoutineExerciseItem {
  id: string;
  exerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
  targetRir: number;
  restSec: number;
  defaultSetType: SetType;
  supersetGroup?: string;
  note?: string;
}

export interface RoutineDay {
  id: string;
  name: string;
  focusZh: string;
  exercises: RoutineExerciseItem[];
}

export interface Routine {
  id: string;
  name: string;
  descriptionZh: string;
  goal: TrainingGoal;
  daysPerWeek: number;
  isTemplate?: boolean;
  days: RoutineDay[];
  createdAt: number;
  updatedAt: number;
}

export interface LoggedSet {
  id: string;
  setType: SetType;
  weightKg: number;
  reps: number;
  rir?: number;
  completed: boolean;
  completedAt?: number;
}

export interface LoggedExercise {
  id: string;
  exerciseId: string;
  supersetGroup?: string;
  note?: string;
  sets: LoggedSet[];
}

export interface WorkoutLog {
  id: string;
  routineId?: string;
  routineName: string;
  dayId?: string;
  dayName: string;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  totalVolumeKg: number;
  totalWorkingSets: number;
  exercises: LoggedExercise[];
  notes?: string;
}

export interface ActiveSession {
  id: 'current';
  routineId?: string;
  routineName: string;
  dayId?: string;
  dayName: string;
  startedAt: number;
  exercises: LoggedExercise[];
  notes?: string;
}

export interface BodyStatEntry {
  id: string;
  date: string; // YYYY-MM-DD
  source?: 'manual' | 'inbody';
  gymLocation?: string;
  heightCm?: number;
  weightKg: number;
  skeletalMuscleMassKg?: number;
  bodyFatMassKg?: number;
  bodyFatPct?: number;
  bmi?: number;
  inbodyScore?: number;
  visceralFatLevel?: number;
  bmrKcal?: number;
  whr?: number;
  totalBodyWaterKg?: number;
  proteinKg?: number;
  mineralsKg?: number;
  ecwRatio?: number;
  muscleControlKg?: number;
  fatControlKg?: number;
  segLeanLeftArmKg?: number;
  segLeanRightArmKg?: number;
  segLeanTrunkKg?: number;
  segLeanLeftLegKg?: number;
  segLeanRightLegKg?: number;
  chestCm?: number;
  armCm?: number;
  waistCm?: number;
  thighCm?: number;
  note?: string;
  createdAt: number;
}

export interface TrainingMethod {
  id: string;
  nameZh: string;
  nameEn: string;
  category: 'progression' | 'set_structure' | 'intensity' | 'biomechanics' | 'recovery';
  summaryZh: string;
  mechanismZh: string;
  howToStepsZh: string[];
  prosZh: string[];
  consZh: string[];
  bestForZh: string;
  exampleZh: string;
}

export type AppTab = 'atlas' | 'planner' | 'workout' | 'progress' | 'methods';
