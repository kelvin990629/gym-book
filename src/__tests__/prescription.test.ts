import { describe, expect, it } from 'vitest';
import { BUILT_IN_EXERCISE_MAP, BUILT_IN_EXERCISES } from '../data/exercises';
import { DEFAULT_USER_PROFILE } from '../db/database';
import {
  calculateMuscleRecovery,
  calculateRoutineWeeklyVolume,
  findBestSubstitutes,
  generateSmartRoutine,
  getRecommendedPrescription,
  suggestNextTarget,
} from '../engine/prescription';
import { Routine, WorkoutLog } from '../types';

describe('Scientific Prescription & Volume Engine', () => {
  it('computes 1.0x primary + 0.5x secondary sets and excludes warmup sets', () => {
    const routine: Routine = {
      id: 'test_r',
      name: 'Test Routine',
      descriptionZh: 'Test',
      goal: 'hypertrophy',
      daysPerWeek: 1,
      createdAt: 1,
      updatedAt: 1,
      days: [
        {
          id: 'd1',
          name: 'Day 1',
          focusZh: 'Push',
          exercises: [
            {
              id: 'i1',
              exerciseId: 'bb_flat_bench', // primary: mid_chest; secondary: upper_chest, front_delts, triceps_lateral_medial
              sets: 4,
              repMin: 6,
              repMax: 8,
              targetRir: 2,
              restSec: 180,
              defaultSetType: 'working',
            },
            {
              id: 'i_warm',
              exerciseId: 'bb_flat_bench',
              sets: 2,
              repMin: 10,
              repMax: 10,
              targetRir: 4,
              restSec: 60,
              defaultSetType: 'warmup',
            },
          ],
        },
      ],
    };

    const report = calculateRoutineWeeklyVolume(
      routine,
      BUILT_IN_EXERCISE_MAP,
      DEFAULT_USER_PROFILE
    );
    const byId = Object.fromEntries(report.map((r) => [r.subMuscleId, r]));

    expect(byId.mid_chest.directSets).toBe(4);
    expect(byId.mid_chest.effectiveSets).toBe(4);
    expect(byId.upper_chest.synergistSets).toBe(2); // 4 * 0.5
    expect(byId.front_delts.synergistSets).toBe(2);
    expect(byId.triceps_lateral_medial.synergistSets).toBe(2);
    expect(byId.lats.effectiveSets).toBe(0);
    expect(byId.lats.status).toBe('zero');
  });

  it('gives distinct rep/rest recommendations for strength vs hypertrophy vs cut', () => {
    const squat = BUILT_IN_EXERCISE_MAP.bb_high_bar_squat;
    const strengthRx = getRecommendedPrescription(squat, {
      ...DEFAULT_USER_PROFILE,
      goal: 'strength',
    });
    const hypRx = getRecommendedPrescription(squat, {
      ...DEFAULT_USER_PROFILE,
      goal: 'hypertrophy',
    });
    const cutRx = getRecommendedPrescription(squat, {
      ...DEFAULT_USER_PROFILE,
      goal: 'cut',
    });

    expect(strengthRx.repMax).toBeLessThan(hypRx.repMax);
    expect(strengthRx.restSec).toBeGreaterThanOrEqual(180);
    expect(cutRx.setsMax).toBeLessThan(hypRx.setsMax);
  });

  it('triggers weight increase in Double Progression when all sets hit repMax', () => {
    const bench = BUILT_IN_EXERCISE_MAP.bb_flat_bench;
    const adviceUp = suggestNextTarget(
      bench,
      {
        id: 'lex1',
        exerciseId: 'bb_flat_bench',
        sets: [
          { id: '1', setType: 'working', weightKg: 60, reps: 10, completed: true },
          { id: '2', setType: 'working', weightKg: 60, reps: 10, completed: true },
          { id: '3', setType: 'working', weightKg: 60, reps: 10, completed: true },
        ],
      },
      8,
      10,
      'kg'
    );
    expect(adviceUp.action).toBe('increase_weight');
    expect(adviceUp.suggestedWeightKg).toBe(62.5);

    const adviceReps = suggestNextTarget(
      bench,
      {
        id: 'lex2',
        exerciseId: 'bb_flat_bench',
        sets: [
          { id: '1', setType: 'working', weightKg: 60, reps: 10, completed: true },
          { id: '2', setType: 'working', weightKg: 60, reps: 9, completed: true },
          { id: '3', setType: 'working', weightKg: 60, reps: 8, completed: true },
        ],
      },
      8,
      10,
      'kg'
    );
    expect(adviceReps.action).toBe('increase_reps');
  });

  it('calculates muscle fatigue recovery based on time elapsed', () => {
    const now = 1_700_000_000_000;
    const logs: WorkoutLog[] = [
      {
        id: 'l1',
        routineName: 'R',
        dayName: 'D',
        startedAt: now - 12 * 3600 * 1000,
        endedAt: now - 11 * 3600 * 1000,
        durationSec: 3600,
        totalVolumeKg: 1000,
        totalWorkingSets: 4,
        exercises: [
          {
            id: 'le1',
            exerciseId: 'bb_high_bar_squat', // quads 72h recovery
            sets: [
              { id: 's1', setType: 'working', weightKg: 100, reps: 8, completed: true },
              { id: 's2', setType: 'working', weightKg: 100, reps: 8, completed: true },
              { id: 's3', setType: 'working', weightKg: 100, reps: 8, completed: true },
            ],
          },
        ],
      },
    ];
    const rec = calculateMuscleRecovery(logs, BUILT_IN_EXERCISE_MAP, now);
    expect(rec.quads.weeklyEffectiveSets).toBe(3);
    expect(rec.quads.status).toBe('fatigued');
    expect(rec.quads.recoveryPct).toBeLessThan(30);
    expect(rec.biceps_long.recoveryPct).toBe(100);
  });

  it('generates balanced routines across 2 to 6 days respecting equipment filter', () => {
    for (const days of [2, 3, 4, 5, 6]) {
      const r = generateSmartRoutine(
        {
          goal: 'hypertrophy',
          level: 'intermediate',
          daysPerWeek: days,
          availableEquipment: ['dumbbell', 'bodyweight'],
        },
        BUILT_IN_EXERCISES
      );
      expect(r.days.length).toBe(days);
      for (const d of r.days) {
        expect(d.exercises.length).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('prioritizes available equipment when finding substitutes', () => {
    const bench = BUILT_IN_EXERCISE_MAP.bb_flat_bench;
    const subs = findBestSubstitutes(
      bench,
      BUILT_IN_EXERCISES,
      ['dumbbell', 'bodyweight'],
      3
    );
    expect(subs.length).toBeGreaterThan(0);
    expect(subs[0].equipment).toBe('dumbbell');
  });
});
