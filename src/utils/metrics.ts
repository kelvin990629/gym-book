import { LoggedExercise, WorkoutLog } from '../types';

const KG_TO_LB = 2.2046226218;

export function kgToLb(kg: number): number {
  return kg * KG_TO_LB;
}

export function lbToKg(lb: number): number {
  return lb / KG_TO_LB;
}

export function toDisplayWeight(weightKg: number, unit: 'kg' | 'lb'): number {
  if (unit === 'kg') return Math.round(weightKg * 100) / 100;
  return Math.round(kgToLb(weightKg) * 10) / 10;
}

export function fromInputWeight(value: number, unit: 'kg' | 'lb'): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  if (unit === 'kg') return Math.round(value * 100) / 100;
  return Math.round(lbToKg(value) * 1000) / 1000;
}

export function formatWeight(weightKg: number, unit: 'kg' | 'lb'): string {
  const val = toDisplayWeight(weightKg, unit);
  return `${Number.isInteger(val) ? val : val.toFixed(1)} ${unit}`;
}

/**
 * Epley 1RM formula: weight * (1 + reps / 30).
 * For 1 rep returns exact weight; for > 12 reps caps slightly for sanity.
 */
export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  const effectiveReps = Math.min(reps, 20);
  return Math.round(weightKg * (1 + effectiveReps / 30) * 10) / 10;
}

export function computeLoggedExerciseVolumeKg(ex: LoggedExercise): number {
  return ex.sets
    .filter((s) => s.completed && s.setType !== 'warmup')
    .reduce((sum, s) => sum + s.weightKg * s.reps, 0);
}

export function computeWorkoutTotals(exercises: LoggedExercise[]): {
  totalVolumeKg: number;
  totalWorkingSets: number;
} {
  let totalVolumeKg = 0;
  let totalWorkingSets = 0;
  for (const ex of exercises) {
    for (const s of ex.sets) {
      if (s.completed && s.setType !== 'warmup') {
        totalWorkingSets += 1;
        totalVolumeKg += s.weightKg * s.reps;
      }
    }
  }
  return {
    totalVolumeKg: Math.round(totalVolumeKg * 10) / 10,
    totalWorkingSets,
  };
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function extractYoutubeId(urlOrId: string): string | null {
  const trimmed = urlOrId.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split('/').filter(Boolean);
      const idx = parts.findIndex((p) => p === 'shorts' || p === 'embed' || p === 'live');
      if (idx !== -1 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
        return parts[idx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getPreviousExercisePerformance(
  logs: WorkoutLog[],
  exerciseId: string
): { log: WorkoutLog; exercise: LoggedExercise } | undefined {
  const sorted = [...logs].sort((a, b) => b.startedAt - a.startedAt);
  for (const log of sorted) {
    const found = log.exercises.find((e) => e.exerciseId === exerciseId);
    if (found && found.sets.some((s) => s.completed && s.setType !== 'warmup')) {
      return { log, exercise: found };
    }
  }
  return undefined;
}
