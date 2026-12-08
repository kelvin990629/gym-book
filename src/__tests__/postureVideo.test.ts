import { describe, expect, it } from 'vitest';
import { BUILT_IN_EXERCISE_MAP, BUILT_IN_EXERCISES } from '../data/exercises';
import { POSTURE_EXERCISES } from '../data/exercises/posture';
import {
  HOME_PROGRESSION_LADDERS,
  POSTURE_ISSUES,
} from '../data/postureGuides';
import {
  formatTimestamp,
  normalizeVideoUrl,
  parseVideoWorkoutText,
} from '../engine/videoExtractor';

describe('Posture Training & Online Video Workout Extractor', () => {
  it('ensures all posture guides and home progression ladders reference valid exercises', () => {
    expect(POSTURE_EXERCISES.length).toBe(12);

    for (const issue of POSTURE_ISSUES) {
      expect(issue.recommendedItems.length).toBeGreaterThanOrEqual(4);
      for (const item of issue.recommendedItems) {
        expect(BUILT_IN_EXERCISE_MAP[item.exerciseId]).toBeDefined();
      }
    }

    for (const ladder of HOME_PROGRESSION_LADDERS) {
      expect(BUILT_IN_EXERCISE_MAP[ladder.bodyweightId]).toBeDefined();
      expect(BUILT_IN_EXERCISE_MAP[ladder.dumbbellId]).toBeDefined();
      expect(BUILT_IN_EXERCISE_MAP[ladder.barbellId]).toBeDefined();
    }
  });

  it('normalizes YouTube watch, share, and shorts URLs cleanly', () => {
    expect(normalizeVideoUrl('https://youtu.be/dQw4w9WgXcQ?t=42')).toEqual({
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      youtubeId: 'dQw4w9WgXcQ',
    });

    expect(
      normalizeVideoUrl('https://www.youtube.com/shorts/abcdefghijk')
    ).toEqual({
      url: 'https://www.youtube.com/watch?v=abcdefghijk',
      youtubeId: 'abcdefghijk',
    });

    expect(normalizeVideoUrl('https://vimeo.com/123456')).toEqual({
      url: 'https://vimeo.com/123456',
      youtubeId: null,
    });
  });

  it('parses timestamps, reps, time holds, equipment, weights and matches built-in exercises', () => {
    const sample = `
00:00 Intro 前言說明
00:35 Wall Angels 靠牆天使 3x12下
01:50 Glute Bridge 仰臥臀橋 啞鈴 5kg 3x15 reps
03:10 Side Plank 側棒式 2組×45秒
1:02:10 Dead Bug 死蟲式核心 3x10
99:00 Outro 訂閱頻道
    `;

    const parsed = parseVideoWorkoutText(sample, BUILT_IN_EXERCISES);
    expect(parsed.length).toBe(4);

    // #1 Wall Angels
    expect(parsed[0].timestampSec).toBe(35);
    expect(parsed[0].trackingMode).toBe('reps');
    expect(parsed[0].sets).toBe(3);
    expect(parsed[0].targetReps).toBe(12);
    expect(parsed[0].equipment).toBe('bodyweight');
    expect(parsed[0].matchedExerciseId).toBe('wall_angel_slide');

    // #2 Glute Bridge + 5kg dumbbell
    expect(parsed[1].timestampSec).toBe(110);
    expect(parsed[1].equipment).toBe('dumbbell');
    expect(parsed[1].suggestedWeightKg).toBe(5);
    expect(parsed[1].sets).toBe(3);
    expect(parsed[1].targetReps).toBe(15);
    expect(parsed[1].matchedExerciseId).toBe('bodyweight_glute_bridge');

    // #3 Timed hold
    expect(parsed[2].timestampSec).toBe(190);
    expect(parsed[2].trackingMode).toBe('time');
    expect(parsed[2].sets).toBe(2);
    expect(parsed[2].targetDurationSec).toBe(45);
    expect(parsed[2].matchedExerciseId).toBe('side_plank');

    // #4 HH:MM:SS timestamp & Dead Bug match
    expect(parsed[3].timestampSec).toBe(3730);
    expect(parsed[3].matchedExerciseId).toBe('dead_bug');
    expect(formatTimestamp(parsed[3].timestampSec)).toBe('1:02:10');
  });
});
