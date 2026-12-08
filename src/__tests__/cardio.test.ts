import { describe, expect, it } from 'vitest';
import {
  buildCardioSummaryDetails,
  CARDIO_PRESETS,
  CARDIO_TYPE_ORDER,
  estimateCardioCalories,
} from '../utils/cardio';
import { buildAppleCardioPayload } from '../utils/appleHealth';
import { CardioLog } from '../types';

describe('Cardio presets & ACSM/METs calorie estimation', () => {
  it('prioritizes incline treadmill walk and stairmaster in ordered presets', () => {
    expect(CARDIO_TYPE_ORDER[0]).toBe('treadmill_incline_walk');
    expect(CARDIO_TYPE_ORDER[1]).toBe('stairmaster');
    expect(CARDIO_PRESETS.treadmill_incline_walk.defaultInclinePct).toBe(12);
    expect(CARDIO_PRESETS.stairmaster.appleHealthActivity).toBe('Stair Climbing');
  });

  it('estimates higher burn for steeper treadmill incline walk and heavier body weight', () => {
    const flatWalk = estimateCardioCalories({
      type: 'treadmill_incline_walk',
      durationSec: 30 * 60,
      bodyWeightKg: 72,
      inclinePct: 0,
      speedKmh: 4.8,
    });
    const inclineWalk = estimateCardioCalories({
      type: 'treadmill_incline_walk',
      durationSec: 30 * 60,
      bodyWeightKg: 72,
      inclinePct: 12,
      speedKmh: 4.8,
    });
    const heavierIncline = estimateCardioCalories({
      type: 'treadmill_incline_walk',
      durationSec: 30 * 60,
      bodyWeightKg: 88,
      inclinePct: 12,
      speedKmh: 4.8,
    });

    expect(flatWalk).toBeGreaterThan(80);
    expect(inclineWalk).toBeGreaterThan(flatWalk * 1.8);
    expect(heavierIncline).toBeGreaterThan(inclineWalk);
  });

  it('scales stairmaster calories cleanly with resistance level and builds readable summaries + Apple Health payload', () => {
    const easyStairs = estimateCardioCalories({
      type: 'stairmaster',
      durationSec: 20 * 60,
      bodyWeightKg: 72,
      level: 4,
    });
    const hardStairs = estimateCardioCalories({
      type: 'stairmaster',
      durationSec: 20 * 60,
      bodyWeightKg: 72,
      level: 10,
    });

    expect(hardStairs).toBeGreaterThan(easyStairs);

    const log: CardioLog = {
      id: 'c_test_1',
      type: 'stairmaster',
      startedAt: Date.UTC(2026, 11, 7, 10, 0, 0),
      durationSec: 20 * 60,
      estimatedCalories: hardStairs,
      level: 10,
      floors: 65,
      avgHeartRate: 148,
      postWorkout: true,
    };

    const details = buildCardioSummaryDetails(log);
    expect(details).toContain('20 分鐘');
    expect(details).toContain('Lv.10');
    expect(details).toContain('65 層');
    expect(details).toContain('148 bpm');

    const payload = buildAppleCardioPayload(log);
    expect(payload.workoutType).toBe('Stair Climbing');
    expect(payload.durationMinutes).toBe(20);
    expect(payload.estimatedCaloriesKcal).toBe(hardStairs);
  });
});
