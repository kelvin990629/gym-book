import { describe, expect, it } from 'vitest';
import { estimateStrengthCalories } from '../utils/appleHealth';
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
});
