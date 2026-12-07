import { describe, expect, it } from 'vitest';
import { BUILT_IN_EXERCISE_MAP, BUILT_IN_EXERCISES } from '../data/exercises';
import { ALL_SUB_MUSCLE_IDS, MUSCLE_GROUPS, SUB_MUSCLES } from '../data/muscles';
import { BUILT_IN_TEMPLATES } from '../data/templates';
import { TRAINING_METHODS } from '../data/trainingMethods';

describe('Exercise Encyclopedia & Anatomy Integrity', () => {
  it('contains at least 110 built-in exercises with unique IDs', () => {
    expect(BUILT_IN_EXERCISES.length).toBeGreaterThanOrEqual(110);
    const ids = new Set(BUILT_IN_EXERCISES.map((e) => e.id));
    expect(ids.size).toBe(BUILT_IN_EXERCISES.length);
  });

  it('covers all 27 anatomical sub-muscles as primary targets', () => {
    expect(ALL_SUB_MUSCLE_IDS.length).toBe(27);
    const covered = new Set(BUILT_IN_EXERCISES.flatMap((e) => e.primaryMuscles));
    for (const subId of ALL_SUB_MUSCLE_IDS) {
      expect(covered.has(subId)).toBe(true);
      expect(SUB_MUSCLES[subId]).toBeDefined();
      expect(MUSCLE_GROUPS[SUB_MUSCLES[subId].groupId]).toBeDefined();
    }
  });

  it('provides thorough form steps, cues, and >= 2 common errors for every exercise', () => {
    for (const ex of BUILT_IN_EXERCISES) {
      expect(ex.nameZh.trim().length).toBeGreaterThan(1);
      expect(ex.nameEn.trim().length).toBeGreaterThan(1);
      expect(ex.primaryMuscles.length).toBeGreaterThan(0);
      expect(ex.formSteps.setupZh.length).toBeGreaterThan(0);
      expect(ex.formSteps.executionZh.length).toBeGreaterThan(0);
      expect(ex.formSteps.breathingZh.trim().length).toBeGreaterThan(3);
      expect(ex.formSteps.cueZh.trim().length).toBeGreaterThan(3);
      expect(ex.commonErrors.length).toBeGreaterThanOrEqual(2);
      for (const err of ex.commonErrors) {
        expect(err.mistakeZh.trim().length).toBeGreaterThan(2);
        expect(err.whyBadZh.trim().length).toBeGreaterThan(3);
        expect(err.fixZh.trim().length).toBeGreaterThan(3);
      }
      for (const subId of ex.substitutes) {
        expect(BUILT_IN_EXERCISE_MAP[subId]).toBeDefined();
      }
    }
  });

  it('ensures all built-in templates reference valid exercise IDs', () => {
    expect(BUILT_IN_TEMPLATES.length).toBe(5);
    for (const tpl of BUILT_IN_TEMPLATES) {
      expect(tpl.days.length).toBe(tpl.daysPerWeek);
      for (const day of tpl.days) {
        expect(day.exercises.length).toBeGreaterThan(0);
        for (const item of day.exercises) {
          expect(BUILT_IN_EXERCISE_MAP[item.exerciseId]).toBeDefined();
        }
      }
    }
  });

  it('includes 14 complete training methods', () => {
    expect(TRAINING_METHODS.length).toBe(14);
    for (const m of TRAINING_METHODS) {
      expect(m.howToStepsZh.length).toBeGreaterThan(0);
      expect(m.prosZh.length).toBeGreaterThan(0);
    }
  });
});
