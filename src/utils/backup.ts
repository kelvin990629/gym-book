import { db } from '../db/database';
import {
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

export interface GymBookBackupPayload {
  schema: 'gymbook.backup.v1';
  exportedAt: number;
  profile: UserProfile;
  customExercises: Exercise[];
  exerciseOverrides: ExerciseOverride[];
  routines: Routine[];
  workoutLogs: WorkoutLog[];
  bodyStats: BodyStatEntry[];
  videoWorkouts?: VideoWorkout[];
  videoLogs?: VideoWorkoutLog[];
  cardioLogs?: CardioLog[];
}

export async function buildBackupPayload(): Promise<GymBookBackupPayload> {
  const [
    profile,
    customExercises,
    exerciseOverrides,
    routines,
    workoutLogs,
    bodyStats,
    videoWorkouts,
    videoLogs,
    cardioLogs,
  ] = await Promise.all([
    db.profile.get('default'),
    db.customExercises.toArray(),
    db.exerciseOverrides.toArray(),
    db.routines.toArray(),
    db.workoutLogs.toArray(),
    db.bodyStats.toArray(),
    db.videoWorkouts.toArray(),
    db.videoLogs.toArray(),
    db.cardioLogs.toArray(),
  ]);

  return {
    schema: 'gymbook.backup.v1',
    exportedAt: Date.now(),
    profile: profile!,
    customExercises,
    exerciseOverrides,
    routines,
    workoutLogs,
    bodyStats,
    videoWorkouts,
    videoLogs,
    cardioLogs,
  };
}

export function validateBackupPayload(raw: unknown): raw is GymBookBackupPayload {
  if (!raw || typeof raw !== 'object') return false;
  const data = raw as Partial<GymBookBackupPayload>;
  return (
    data.schema === 'gymbook.backup.v1' &&
    typeof data.exportedAt === 'number' &&
    Array.isArray(data.routines) &&
    Array.isArray(data.workoutLogs) &&
    Array.isArray(data.bodyStats)
  );
}

export async function importBackupPayload(
  payload: GymBookBackupPayload,
  mode: 'merge' | 'replace'
): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.profile,
      db.customExercises,
      db.exerciseOverrides,
      db.routines,
      db.workoutLogs,
      db.bodyStats,
      db.videoWorkouts,
      db.videoLogs,
      db.cardioLogs,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.customExercises.clear(),
          db.exerciseOverrides.clear(),
          db.routines.clear(),
          db.workoutLogs.clear(),
          db.bodyStats.clear(),
          db.videoWorkouts.clear(),
          db.videoLogs.clear(),
          db.cardioLogs.clear(),
        ]);
      }

      if (payload.profile) {
        const current = await db.profile.get('default');
        if (mode === 'replace' || !current || payload.profile.updatedAt > current.updatedAt) {
          await db.profile.put({
            ...current,
            ...payload.profile,
            id: 'default',
            githubToken: current?.githubToken ?? payload.profile.githubToken,
            gistId: current?.gistId ?? payload.profile.gistId,
            geminiApiKey: current?.geminiApiKey ?? payload.profile.geminiApiKey,
          });
        }
      }

      if (payload.customExercises?.length) {
        await db.customExercises.bulkPut(payload.customExercises);
      }
      if (payload.exerciseOverrides?.length) {
        for (const ov of payload.exerciseOverrides) {
          const existing = await db.exerciseOverrides.get(ov.exerciseId);
          if (!existing || ov.updatedAt >= existing.updatedAt || mode === 'replace') {
            await db.exerciseOverrides.put(ov);
          }
        }
      }
      if (payload.routines?.length) {
        for (const r of payload.routines) {
          const existing = await db.routines.get(r.id);
          if (!existing || r.updatedAt >= existing.updatedAt || mode === 'replace') {
            await db.routines.put(r);
          }
        }
      }
      if (payload.workoutLogs?.length) {
        await db.workoutLogs.bulkPut(payload.workoutLogs);
      }
      if (payload.bodyStats?.length) {
        await db.bodyStats.bulkPut(payload.bodyStats);
      }
      if (payload.videoWorkouts?.length) {
        for (const vw of payload.videoWorkouts) {
          const existing = await db.videoWorkouts.get(vw.id);
          if (!existing || vw.updatedAt >= existing.updatedAt || mode === 'replace') {
            await db.videoWorkouts.put(vw);
          }
        }
      }
      if (payload.videoLogs?.length) {
        await db.videoLogs.bulkPut(payload.videoLogs);
      }
      if (payload.cardioLogs?.length) {
        await db.cardioLogs.bulkPut(payload.cardioLogs);
      }
    }
  );
}

export function triggerDownloadFile(
  filename: string,
  content: string,
  mime = 'application/json'
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
