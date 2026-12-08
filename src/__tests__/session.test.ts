import { describe, expect, it } from 'vitest';
import { BUILT_IN_EXERCISES } from '../data/exercises';
import { BUILT_IN_TEMPLATES } from '../data/templates';
import { calculateMuscleRecovery } from '../engine/prescription';
import { Exercise, LoggedSet, WorkoutLog } from '../types';
import {
  buildActiveSessionFromDay,
  buildPastWorkoutLog,
  combineLocalDateTime,
  createWarmupSetForExercise,
  evaluateSessionPrs,
  toLocalDateTimeParts,
} from '../utils/session';
import { computeRemainingSeconds } from '../utils/timer';

const EXERCISES_MAP: Record<string, Exercise> = Object.fromEntries(
  BUILT_IN_EXERCISES.map((ex) => [ex.id, ex])
);

describe('Gym Session, PR Evaluation, Warmup & Epoch Timer', () => {
  it('builds active session preserving routine restSec and carrying over previous working weights', () => {
    const routine = BUILT_IN_TEMPLATES[0];
    const day = routine.days[0];
    const firstItem = day.exercises[0];

    const pastLogs: WorkoutLog[] = [
      {
        id: 'log_old',
        routineId: routine.id,
        routineName: routine.name,
        dayId: day.id,
        dayName: day.name,
        startedAt: 1000,
        endedAt: 4000,
        durationSec: 3000,
        totalVolumeKg: 1000,
        totalWorkingSets: 3,
        exercises: [
          {
            id: 'lex_old',
            exerciseId: firstItem.exerciseId,
            sets: [
              {
                id: 'wu',
                setType: 'warmup',
                weightKg: 30,
                reps: 10,
                completed: true,
              },
              {
                id: 'w1',
                setType: 'working',
                weightKg: 62.5,
                reps: 9,
                completed: true,
              },
            ],
          },
        ],
      },
    ];

    const session = buildActiveSessionFromDay(routine, day, pastLogs);
    expect(session.id).toBe('current');
    expect(session.exercises[0].restSec).toBe(firstItem.restSec);
    expect(session.exercises[0].sets[0].weightKg).toBe(62.5);
    expect(session.exercises[0].sets[0].reps).toBe(9);
  });

  it('distinguishes first-time baseline records from beaten PRs', () => {
    const benchId = BUILT_IN_EXERCISES[0].id;
    const inclineId = BUILT_IN_EXERCISES[1].id;

    const historicalLogs: WorkoutLog[] = [
      {
        id: 'log_prev',
        routineName: 'PPL',
        dayName: 'Push',
        startedAt: 1000,
        endedAt: 4000,
        durationSec: 3000,
        totalVolumeKg: 1000,
        totalWorkingSets: 2,
        exercises: [
          {
            id: 'lex_1',
            exerciseId: benchId,
            sets: [
              {
                id: 's1',
                setType: 'working',
                weightKg: 60,
                reps: 8,
                completed: true,
              },
            ],
          },
        ],
      },
    ];

    const tonightExercises = [
      {
        id: 'cur_1',
        exerciseId: benchId,
        sets: [
          {
            id: 'cs1',
            setType: 'working' as const,
            weightKg: 65,
            reps: 8,
            completed: true,
          },
        ],
      },
      {
        id: 'cur_2',
        exerciseId: inclineId,
        sets: [
          {
            id: 'cs2',
            setType: 'working' as const,
            weightKg: 20,
            reps: 10,
            completed: true,
          },
        ],
      },
    ];

    const result = evaluateSessionPrs(tonightExercises, historicalLogs, EXERCISES_MAP);
    expect(result.newPrNames).toEqual([EXERCISES_MAP[benchId].nameZh]);
    expect(result.baselinePrNames).toEqual([EXERCISES_MAP[inclineId].nameZh]);
  });

  it('creates 50% warmup set rounded to gym plates for kg and lb', () => {
    const workingSetsKg: LoggedSet[] = [
      { id: 's1', setType: 'working', weightKg: 82.5, reps: 8, completed: false },
    ];
    const wuKg = createWarmupSetForExercise(workingSetsKg, 'kg');
    expect(wuKg.setType).toBe('warmup');
    expect(wuKg.weightKg).toBe(42.5); // 82.5 * 0.5 = 41.25 -> nearest 2.5 = 42.5

    const workingSetsLb: LoggedSet[] = [
      { id: 's2', setType: 'working', weightKg: 61.235, reps: 8, completed: false }, // 135 lb
    ];
    const wuLb = createWarmupSetForExercise(workingSetsLb, 'lb');
    expect(wuLb.setType).toBe('warmup');
    // 135 * 0.5 = 67.5 -> nearest 5 = 70 lb -> ~31.751 kg
    expect(wuLb.weightKg).toBeCloseTo(31.75, 1);
  });

  it('computes epoch-based remaining timer seconds accurately without drift', () => {
    const startMs = 1_700_000_000_000;
    const endAtMs = startMs + 90_000;

    expect(computeRemainingSeconds(endAtMs, startMs)).toBe(90);
    expect(computeRemainingSeconds(endAtMs, startMs + 44_200)).toBe(46);
    expect(computeRemainingSeconds(endAtMs, startMs + 90_000)).toBe(0);
    expect(computeRemainingSeconds(endAtMs, startMs + 120_000)).toBe(0);
    expect(computeRemainingSeconds(null, startMs)).toBe(0);
  });

  it('builds a backfilled past workout log and updates muscle recovery accurately', () => {
    const nowMs = Date.now();
    const yesterdayMs = nowMs - 25 * 3600 * 1000;
    const parts = toLocalDateTimeParts(yesterdayMs);
    const reconstructed = combineLocalDateTime(parts.date, parts.time);
    expect(Math.abs(reconstructed - yesterdayMs)).toBeLessThan(65_000);

    const pastLog = buildPastWorkoutLog({
      dayName: '背部訓練（補登）',
      startedAt: nowMs - 25 * 3600 * 1000,
      durationMin: 60,
      exercises: [
        {
          id: 'p1',
          exerciseId: 'pullups',
          sets: [
            { id: 's1', setType: 'working', weightKg: 0, reps: 10, completed: true },
            { id: 's2', setType: 'working', weightKg: 0, reps: 10, completed: true },
            { id: 's3', setType: 'working', weightKg: 0, reps: 9, completed: true },
          ],
        },
        {
          id: 'p2',
          exerciseId: 'seated_cable_row_wide',
          sets: [
            { id: 's4', setType: 'working', weightKg: 50, reps: 12, completed: true },
            { id: 's5', setType: 'working', weightKg: 50, reps: 12, completed: true },
            { id: 's6', setType: 'working', weightKg: 50, reps: 12, completed: true },
          ],
        },
      ],
    });

    expect(pastLog.totalWorkingSets).toBe(6);
    expect(pastLog.durationSec).toBe(3600);
    expect(pastLog.totalVolumeKg).toBe(1800);

    const recovery = calculateMuscleRecovery([pastLog], EXERCISES_MAP, nowMs);
    // Ended 24 hours ago; lats recoveryHours is 60 => 24/60 = 40% (fatigued)
    expect(recovery.lats.hoursSinceLastTrained).toBe(24);
    expect(recovery.lats.recoveryPct).toBe(40);
    expect(recovery.lats.status).toBe('fatigued');
    expect(recovery.lats.weeklyEffectiveSets).toBeGreaterThan(0);

    expect(recovery.upper_back.status).toBe('fatigued');
    expect(recovery.quads.recoveryPct).toBe(100);
    expect(recovery.quads.status).toBe('fresh');
  });
});
