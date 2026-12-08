import Dexie, { Table } from 'dexie';
import { BUILT_IN_TEMPLATES } from '../data/templates';
import {
  ActiveSession,
  BodyStatEntry,
  CardioLog,
  Exercise,
  ExerciseOverride,
  Routine,
  UserProfile,
  VideoWorkout,
  VideoWorkoutLog,
  WorkoutLog,
} from '../types';

export const DEFAULT_USER_PROFILE: UserProfile = {
  id: 'default',
  goal: 'hypertrophy',
  level: 'intermediate',
  daysPerWeek: 4,
  availableEquipment: [
    'barbell',
    'dumbbell',
    'cable',
    'machine',
    'smith',
    'bodyweight',
    'kettlebell',
    'ez_bar',
  ],
  weightUnit: 'kg',
  bodyWeightKg: 72,
  theme: 'dark',
  language: 'zh-TW',
  defaultCompoundRestSec: 150,
  defaultIsolationRestSec: 75,
  appleShortcutName: 'GymBook Log Workout',
  updatedAt: Date.now(),
};

const POSTURE_SEED_FLAG = 'gymbook_seeded_posture_tpls_v1';

class GymBookDatabase extends Dexie {
  profile!: Table<UserProfile, 'default'>;
  customExercises!: Table<Exercise, string>;
  exerciseOverrides!: Table<ExerciseOverride, string>;
  routines!: Table<Routine, string>;
  workoutLogs!: Table<WorkoutLog, string>;
  bodyStats!: Table<BodyStatEntry, string>;
  activeSession!: Table<ActiveSession, 'current'>;
  videoWorkouts!: Table<VideoWorkout, string>;
  videoLogs!: Table<VideoWorkoutLog, string>;
  cardioLogs!: Table<CardioLog, string>;

  constructor() {
    super('GymBookDB');
    this.version(1).stores({
      profile: 'id',
      customExercises: 'id, groupId, nameZh, nameEn',
      exerciseOverrides: 'exerciseId, isFavorite',
      routines: 'id, goal, daysPerWeek, isTemplate, updatedAt',
      workoutLogs: 'id, startedAt, endedAt, routineId',
      bodyStats: 'id, date, createdAt',
      activeSession: 'id',
    });

    this.version(2).stores({
      profile: 'id',
      customExercises: 'id, groupId, nameZh, nameEn',
      exerciseOverrides: 'exerciseId, isFavorite',
      routines: 'id, goal, daysPerWeek, isTemplate, updatedAt',
      workoutLogs: 'id, startedAt, endedAt, routineId',
      bodyStats: 'id, date, createdAt',
      activeSession: 'id',
      videoWorkouts: 'id, updatedAt',
      videoLogs: 'id, videoWorkoutId, completedAt',
    });

    this.version(3).stores({
      profile: 'id',
      customExercises: 'id, groupId, nameZh, nameEn',
      exerciseOverrides: 'exerciseId, isFavorite',
      routines: 'id, goal, daysPerWeek, isTemplate, updatedAt',
      workoutLogs: 'id, startedAt, endedAt, routineId',
      bodyStats: 'id, date, createdAt',
      activeSession: 'id',
      videoWorkouts: 'id, updatedAt',
      videoLogs: 'id, videoWorkoutId, completedAt',
      cardioLogs: 'id, startedAt, type, linkedWorkoutLogId',
    });
  }
}

export const db = new GymBookDatabase();

let initPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const existingProfile = await db.profile.get('default');
    if (!existingProfile) {
      await db.profile.put(DEFAULT_USER_PROFILE);
    }

    const routineCount = await db.routines.count();
    if (routineCount === 0) {
      await db.routines.bulkPut(BUILT_IN_TEMPLATES);
      try {
        window.localStorage.setItem(POSTURE_SEED_FLAG, '1');
      } catch {
        // ignore storage restrictions
      }
    } else {
      let alreadySeeded = false;
      try {
        alreadySeeded = window.localStorage.getItem(POSTURE_SEED_FLAG) === '1';
      } catch {
        alreadySeeded = false;
      }
      if (!alreadySeeded) {
        const postureTemplates = BUILT_IN_TEMPLATES.filter(
          (r) => r.id === 'tpl_posture_home_bw' || r.id === 'tpl_home_db_bb_3d'
        );
        if (postureTemplates.length > 0) {
          await db.routines.bulkPut(postureTemplates);
        }
        try {
          window.localStorage.setItem(POSTURE_SEED_FLAG, '1');
        } catch {
          // ignore
        }
      }
    }
  })();
  return initPromise;
}
