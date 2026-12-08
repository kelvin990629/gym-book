import { describe, expect, it } from 'vitest';
import {
  buildAppleHealthPayload,
  buildAppleShortcutRunUrl,
  estimateStrengthCalories,
  extractImportHealthPayload,
  formatShortcutDate,
  parseAppleHealthImport,
} from '../utils/appleHealth';
import {
  estimate1RM,
  extractYoutubeId,
  fromInputWeight,
  toDisplayWeight,
} from '../utils/metrics';
import { calculatePlatesPerSide } from '../utils/plates';

describe('Gym Utilities (Plates, Metrics, YouTube, Apple Health)', () => {
  it('calculates exact kg plates per side', () => {
    const res = calculatePlatesPerSide(100, 20, 'kg');
    expect(res.achievableWeight).toBe(100);
    expect(res.perSide).toEqual([
      { weight: 25, count: 1 },
      { weight: 15, count: 1 },
    ]);
    expect(res.remainderPerSide).toBe(0);
  });

  it('calculates exact lb plates per side', () => {
    const res = calculatePlatesPerSide(225, 45, 'lb');
    expect(res.achievableWeight).toBe(225);
    expect(res.perSide).toEqual([{ weight: 45, count: 2 }]);
  });

  it('estimates Epley 1RM and converts kg <-> lb consistently', () => {
    expect(estimate1RM(100, 1)).toBe(100);
    expect(estimate1RM(100, 10)).toBe(133.3);
    const lb = toDisplayWeight(100, 'lb');
    expect(lb).toBeCloseTo(220.5, 1);
    const backKg = fromInputWeight(lb, 'lb');
    expect(backKg).toBeCloseTo(100, 0);
  });

  it('extracts YouTube video IDs from watch, share, embed, and shorts URLs', () => {
    expect(extractYoutubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      'dQw4w9WgXcQ'
    );
    expect(extractYoutubeId('https://youtu.be/dQw4w9WgXcQ?t=12')).toBe('dQw4w9WgXcQ');
    expect(extractYoutubeId('https://www.youtube.com/shorts/abcdefghijk')).toBe(
      'abcdefghijk'
    );
    expect(extractYoutubeId('not-a-valid-youtube-url')).toBeNull();
    expect(extractYoutubeId('https://example.com/watch?v=dQw4w9WgXcQ')).toBeNull();
  });

  it('estimates strength training calories sensibly', () => {
    const kcal = estimateStrengthCalories(3600, 72, 20);
    expect(kcal).toBeGreaterThan(250);
    expect(kcal).toBeLessThan(550);
  });

  it('builds encoded shortcuts://run-shortcut URL with input=text and default name fallback', () => {
    const payload = {
      workoutType: 'Traditional Strength Training',
      startISO: '2026-12-08T01:00:00.000Z',
      endISO: '2026-12-08T01:45:00.000Z',
      durationMinutes: 45,
      estimatedCaloriesKcal: 260,
      title: 'GymBook · Upper',
      summaryText: 'GymBook Strength: Upper',
    };
    const url = buildAppleShortcutRunUrl('   ', payload);
    const parsed = new URL(url);
    expect(parsed.protocol).toBe('shortcuts:');
    expect(parsed.hostname || parsed.pathname).toContain('run-shortcut');
    expect(parsed.searchParams.get('name')).toBe('GymBook Log Workout');
    expect(parsed.searchParams.get('input')).toBe('text');
    const decoded = JSON.parse(parsed.searchParams.get('text') ?? '{}');
    expect(decoded).toMatchObject({
      workoutType: payload.workoutType,
      startISO: payload.startISO,
      durationMinutes: 45,
      estimatedCaloriesKcal: 260,
    });
  });

  it('formats Apple Shortcut payload dates as YYYY-MM-DD HH:mm:ss without ISO T/Z', () => {
    const startMs = new Date(2026, 11, 8, 19, 7, 5).getTime();
    const endMs = startMs + 45 * 60 * 1000;
    expect(formatShortcutDate(startMs)).toBe('2026-12-08 19:07:05');

    const payload = buildAppleHealthPayload(
      {
        id: 'w1',
        routineName: 'Upper',
        dayName: 'Day 1',
        startedAt: startMs,
        endedAt: endMs,
        durationSec: 2700,
        totalVolumeKg: 3500,
        totalWorkingSets: 14,
        exercises: [],
      },
      72,
      'en'
    );
    expect(payload.startISO).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    expect(payload.endISO).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  it('extracts and parses Apple Watch / Health URLs and JSON payloads', () => {
    const query = extractImportHealthPayload(
      '#importHealth?type=Stair%20Stepper&duration=1200&kcal=215&distance=1.5%20mi&hr=148&weight=74.2&bf=0.162',
      ''
    );
    expect(query).toContain('Stair%20Stepper');
    const cardioParsed = parseAppleHealthImport(query ?? '');
    expect(cardioParsed?.workout).toMatchObject({
      kind: 'cardio',
      cardioType: 'stairmaster',
      durationSec: 1200,
      caloriesKcal: 215,
      distanceKm: 2.41,
      avgHeartRate: 148,
    });
    expect(cardioParsed?.bodyStat).toMatchObject({
      weightKg: 74.2,
      bodyFatPct: 16.2,
    });

    const strengthParsed = parseAppleHealthImport(
      JSON.stringify({
        workoutType: 'Traditional Strength Training',
        duration: '45 min',
        calories: 280,
        avgHr: 125,
        start: '2026-12-08 19:00:00',
      })
    );
    expect(strengthParsed?.workout).toMatchObject({
      kind: 'strength',
      durationSec: 2700,
      caloriesKcal: 280,
      avgHeartRate: 125,
    });
    expect(strengthParsed?.bodyStat).toBeUndefined();

    expect(parseAppleHealthImport('random unrelated clipboard text')).toBeNull();
  });
});
