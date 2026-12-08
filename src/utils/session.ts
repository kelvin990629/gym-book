import {
  ActiveSession,
  Exercise,
  LoggedExercise,
  LoggedSet,
  Routine,
  RoutineDay,
  WorkoutLog,
} from '../types';
import {
  estimate1RM,
  fromInputWeight,
  getPreviousExercisePerformance,
  toDisplayWeight,
} from './metrics';

export function buildActiveSessionFromDay(
  routine: Routine,
  day: RoutineDay,
  workoutLogs: WorkoutLog[]
): ActiveSession {
  const now = Date.now();
  const loggedExercises: LoggedExercise[] = day.exercises.map((item, exIdx) => {
    const prev = getPreviousExercisePerformance(workoutLogs, item.exerciseId);
    const prevWorking = prev?.exercise.sets.filter(
      (s) => s.completed && s.setType !== 'warmup'
    );
    const sets: LoggedSet[] = Array.from({ length: item.sets }).map((_, i) => {
      const refSet = prevWorking?.[i] ?? prevWorking?.[prevWorking.length - 1];
      return {
        id: `set_${now}_${exIdx}_${Math.random().toString(36).slice(2, 7)}_${i}`,
        setType: item.defaultSetType,
        weightKg: refSet?.weightKg ?? 0,
        reps: refSet?.reps ?? item.repMin,
        rir: item.targetRir,
        completed: false,
      };
    });

    return {
      id: `lex_${now}_${exIdx}_${Math.random().toString(36).slice(2, 7)}`,
      exerciseId: item.exerciseId,
      supersetGroup: item.supersetGroup,
      note: item.note,
      restSec: item.restSec,
      sets,
    };
  });

  return {
    id: 'current',
    routineId: routine.id,
    routineName: routine.name,
    dayId: day.id,
    dayName: day.name,
    startedAt: now,
    exercises: loggedExercises,
  };
}

export function evaluateSessionPrs(
  exercises: LoggedExercise[],
  historicalLogs: WorkoutLog[],
  allExercisesMap: Record<string, Exercise>
): { newPrNames: string[]; baselinePrNames: string[] } {
  const newPrNames: string[] = [];
  const baselinePrNames: string[] = [];

  for (const loggedEx of exercises) {
    const valid = loggedEx.sets.filter(
      (s) => s.completed && s.setType !== 'warmup' && s.weightKg > 0 && s.reps > 0
    );
    if (valid.length === 0) continue;

    const sessionBest1Rm = Math.max(...valid.map((s) => estimate1RM(s.weightKg, s.reps)));
    let historicalBest = 0;

    for (const oldLog of historicalLogs) {
      const oldEx = oldLog.exercises.find((e) => e.exerciseId === loggedEx.exerciseId);
      if (!oldEx) continue;
      for (const os of oldEx.sets) {
        if (os.completed && os.setType !== 'warmup' && os.weightKg > 0 && os.reps > 0) {
          historicalBest = Math.max(historicalBest, estimate1RM(os.weightKg, os.reps));
        }
      }
    }

    const def = allExercisesMap[loggedEx.exerciseId];
    if (!def) continue;

    if (historicalBest > 0 && sessionBest1Rm > historicalBest) {
      if (!newPrNames.includes(def.nameZh)) newPrNames.push(def.nameZh);
    } else if (historicalBest === 0) {
      if (!baselinePrNames.includes(def.nameZh)) baselinePrNames.push(def.nameZh);
    }
  }

  return { newPrNames, baselinePrNames };
}

export function createWarmupSetForExercise(
  sets: LoggedSet[],
  weightUnit: 'kg' | 'lb'
): LoggedSet {
  const workingSet = sets.find((s) => s.setType !== 'warmup' && s.weightKg > 0);
  let warmupWeightKg = 0;

  if (workingSet && workingSet.weightKg > 0) {
    const dispWorking = toDisplayWeight(workingSet.weightKg, weightUnit);
    const step = weightUnit === 'kg' ? 2.5 : 5;
    const targetDisp = Math.max(0, Math.round((dispWorking * 0.5) / step) * step);
    warmupWeightKg = fromInputWeight(targetDisp, weightUnit);
  }

  return {
    id: `set_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_wu`,
    setType: 'warmup',
    weightKg: warmupWeightKg,
    reps: 10,
    rir: 4,
    completed: false,
  };
}
