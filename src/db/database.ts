import Dexie, { Table } from 'dexie';
import { BUILT_IN_TEMPLATES } from '../data/templates';
import {
  ActiveSession,
  BodyStatEntry,
  Exercise,
  ExerciseOverride,
  Routine,
  UserProfile,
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
  defaultCompoundRestSec: 150,
  defaultIsolationRestSec: 75,
  appleShortcutName: 'GymBook Log Workout',
  updatedAt: Date.now(),
};

class GymBookDatabase extends Dexie {
  profile!: Table<UserProfile, 'default'>;
  customExercises!: Table<Exercise, string>;
  exerciseOverrides!: Table<ExerciseOverride, string>;
  routines!: Table<Routine, string>;
  workoutLogs!: Table<WorkoutLog, string>;
  bodyStats!: Table<BodyStatEntry, string>;
  activeSession!: Table<ActiveSession, 'current'>;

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
    }
  })();
  return initPromise;
}
