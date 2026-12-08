import { describe, expect, it } from 'vitest';
import {
  BUILT_IN_EXERCISES,
  DIFFICULTY_LABELS,
  EQUIPMENT_LABELS,
  getDifficultyLabel,
  getEquipmentLabel,
  getResistanceLabel,
  getSetTypeInfo,
  RESISTANCE_LABELS,
  SET_TYPE_LABELS,
} from '../data/exercises';
import { EXERCISES_EN_MAP } from '../data/exercisesEn';
import {
  ALL_SUB_MUSCLE_IDS,
  getMuscleGroupDesc,
  getMuscleGroupName,
  getSubMuscleFunction,
  getSubMuscleName,
  MUSCLE_GROUP_ORDER,
} from '../data/muscles';
import {
  getLocalizedHomeStarterGuide,
  getLocalizedPostureIssues,
  getLocalizedProgressionLadders,
  getPostureIssueLabel,
  POSTURE_ISSUES,
} from '../data/postureGuides';
import { BUILT_IN_TEMPLATES } from '../data/templates';
import {
  getRoutineDayFocus,
  getRoutineDayName,
  getRoutineDesc,
  getRoutineItemNote,
  getRoutineName,
} from '../data/templatesEn';
import { TRAINING_METHODS } from '../data/trainingMethods';
import {
  getLocalizedTrainingMethod,
  getMethodCategoryLabel,
} from '../data/trainingMethodsEn';
import { analyzeInBodyHistory, generateInBodyCsvTemplate } from '../engine/inbody';
import {
  calculateRoutineWeeklyVolume,
  generateSmartRoutine,
  getRecommendedPrescription,
  suggestNextTarget,
} from '../engine/prescription';
import {
  BodyStatEntry,
  CardioLog,
  EquipmentType,
  ExerciseDifficulty,
  ResistanceProfile,
  SetType,
  UserProfile,
} from '../types';
import {
  buildCardioSummaryDetails,
  CARDIO_TYPE_ORDER,
  getCardioLabel,
  getCardioPresetText,
} from '../utils/cardio';

const CJK_RE = /[\u4e00-\u9fff]/;

const SAMPLE_PROFILE: UserProfile = {
  id: 'default',
  goal: 'hypertrophy',
  level: 'intermediate',
  daysPerWeek: 4,
  weightUnit: 'kg',
  bodyWeightKg: 74,
  heightCm: 175,
  availableEquipment: [
    'barbell',
    'dumbbell',
    'cable',
    'machine',
    'smith',
    'bodyweight',
    'ez_bar',
  ],
  defaultCompoundRestSec: 150,
  defaultIsolationRestSec: 75,
  appleShortcutName: 'GymBook Log',
  theme: 'dark',
  language: 'en',
  updatedAt: Date.now(),
};

describe('Bilingual EN/zh-TW coverage & CJK-free English outputs', () => {
  it('covers all 132 built-in exercises in EXERCISES_EN_MAP with matching commonErrors and zero CJK', () => {
    expect(BUILT_IN_EXERCISES.length).toBe(132);
    for (const ex of BUILT_IN_EXERCISES) {
      expect(ex.nameEn.trim().length).toBeGreaterThan(0);
      expect(ex.nameEn).not.toMatch(CJK_RE);

      const en = EXERCISES_EN_MAP[ex.id];
      expect(en, `Missing EXERCISES_EN_MAP entry for ${ex.id}`).toBeDefined();
      expect(en.formSteps.setupEn.length).toBeGreaterThan(0);
      expect(en.formSteps.executionEn.length).toBeGreaterThan(0);
      expect(en.formSteps.breathingEn.length).toBeGreaterThan(0);
      expect(en.formSteps.cueEn.length).toBeGreaterThan(0);
      expect(en.commonErrors.length).toBe(ex.commonErrors.length);

      for (const line of [...en.formSteps.setupEn, ...en.formSteps.executionEn]) {
        expect(line).not.toMatch(CJK_RE);
      }
      expect(en.formSteps.breathingEn).not.toMatch(CJK_RE);
      expect(en.formSteps.cueEn).not.toMatch(CJK_RE);
      if (en.recommendedTipsEn) {
        expect(en.recommendedTipsEn).not.toMatch(CJK_RE);
      }
      for (const ce of en.commonErrors) {
        expect(ce.mistakeEn.length).toBeGreaterThan(0);
        expect(ce.whyBadEn.length).toBeGreaterThan(0);
        expect(ce.fixEn.length).toBeGreaterThan(0);
        expect(ce.mistakeEn).not.toMatch(CJK_RE);
        expect(ce.whyBadEn).not.toMatch(CJK_RE);
        expect(ce.fixEn).not.toMatch(CJK_RE);
      }
    }
  });

  it('localizes all muscles, sub-muscles, equipment, difficulty, resistance & set types with zero CJK', () => {
    for (const gid of MUSCLE_GROUP_ORDER) {
      expect(getMuscleGroupName(gid, 'en')).not.toMatch(CJK_RE);
      expect(getMuscleGroupDesc(gid, 'en')).not.toMatch(CJK_RE);
    }
    for (const smId of ALL_SUB_MUSCLE_IDS) {
      expect(getSubMuscleName(smId, 'en')).not.toMatch(CJK_RE);
      expect(getSubMuscleFunction(smId, 'en')).not.toMatch(CJK_RE);
    }
    for (const eq of Object.keys(EQUIPMENT_LABELS) as EquipmentType[]) {
      expect(getEquipmentLabel(eq, 'en')).not.toMatch(CJK_RE);
    }
    for (const r of Object.keys(RESISTANCE_LABELS) as ResistanceProfile[]) {
      expect(getResistanceLabel(r, 'en')).not.toMatch(CJK_RE);
    }
    for (const d of Object.keys(DIFFICULTY_LABELS) as ExerciseDifficulty[]) {
      expect(getDifficultyLabel(d, 'en')).not.toMatch(CJK_RE);
    }
    for (const st of Object.keys(SET_TYPE_LABELS) as SetType[]) {
      const info = getSetTypeInfo(st, 'en');
      expect(info.short).not.toMatch(CJK_RE);
      expect(info.name).not.toMatch(CJK_RE);
    }
  });

  it('localizes all 14 training methods, 7 templates, 4 posture issues, 6 ladders, and 7 cardio presets with zero CJK', () => {
    expect(TRAINING_METHODS.length).toBe(14);
    for (const m of TRAINING_METHODS) {
      const lm = getLocalizedTrainingMethod(m, 'en');
      expect(lm.name.length).toBeGreaterThan(0);
      expect(lm.name).not.toMatch(CJK_RE);
      expect(lm.summary.length).toBeGreaterThan(0);
      expect(lm.summary).not.toMatch(CJK_RE);
      expect(lm.mechanism.length).toBeGreaterThan(0);
      expect(lm.mechanism).not.toMatch(CJK_RE);
      expect(lm.howToSteps.join(' ').length).toBeGreaterThan(0);
      expect(lm.howToSteps.join(' ')).not.toMatch(CJK_RE);
      expect(lm.pros.join(' ').length).toBeGreaterThan(0);
      expect(lm.pros.join(' ')).not.toMatch(CJK_RE);
      expect(lm.cons.join(' ').length).toBeGreaterThan(0);
      expect(lm.cons.join(' ')).not.toMatch(CJK_RE);
      expect(lm.bestFor.length).toBeGreaterThan(0);
      expect(lm.bestFor).not.toMatch(CJK_RE);
      expect(lm.example.length).toBeGreaterThan(0);
      expect(lm.example).not.toMatch(CJK_RE);
      expect(getMethodCategoryLabel(m.category, 'en')).not.toMatch(CJK_RE);
    }

    expect(BUILT_IN_TEMPLATES.length).toBe(7);
    for (const r of BUILT_IN_TEMPLATES) {
      expect(getRoutineName(r, 'en')).not.toMatch(CJK_RE);
      expect(getRoutineDesc(r, 'en')).not.toMatch(CJK_RE);
      for (const d of r.days) {
        expect(getRoutineDayName(d, 'en')).not.toMatch(CJK_RE);
        expect(getRoutineDayFocus(d, 'en')).not.toMatch(CJK_RE);
        for (const item of d.exercises) {
          if (item.note) {
            expect(getRoutineItemNote(item, 'en')).not.toMatch(CJK_RE);
          }
        }
      }
    }

    const postureIssuesEn = getLocalizedPostureIssues('en');
    expect(postureIssuesEn.length).toBe(POSTURE_ISSUES.length);
    for (const pi of postureIssuesEn) {
      expect(getPostureIssueLabel(pi.id, 'en')).not.toMatch(CJK_RE);
      expect(pi.title).not.toMatch(CJK_RE);
      expect(pi.subtitle).not.toMatch(CJK_RE);
      expect(pi.selfCheck).not.toMatch(CJK_RE);
      expect(pi.tightMuscles).not.toMatch(CJK_RE);
      expect(pi.weakMuscles).not.toMatch(CJK_RE);
      for (const item of pi.recommendedItems) {
        expect(item.note).not.toMatch(CJK_RE);
      }
    }

    const laddersEn = getLocalizedProgressionLadders('en');
    expect(laddersEn.length).toBe(6);
    for (const l of laddersEn) {
      expect(l.title).not.toMatch(CJK_RE);
      expect(l.focusPosture).not.toMatch(CJK_RE);
      expect(l.bodyweightNote).not.toMatch(CJK_RE);
      expect(l.dumbbellNote).not.toMatch(CJK_RE);
      expect(l.barbellNote).not.toMatch(CJK_RE);
    }

    const guideEn = getLocalizedHomeStarterGuide('en');
    expect(guideEn.title).not.toMatch(CJK_RE);
    expect(guideEn.tips.join(' ')).not.toMatch(CJK_RE);

    for (const ct of CARDIO_TYPE_ORDER) {
      expect(getCardioLabel(ct, 'en')).not.toMatch(CJK_RE);
      const text = getCardioPresetText(ct, 'en');
      expect(text.shortLabel).not.toMatch(CJK_RE);
      expect(text.subtitle).not.toMatch(CJK_RE);
      expect(text.tip).not.toMatch(CJK_RE);
    }
  });

  it('produces CJK-free engine outputs in English mode', () => {
    const exMap = Object.fromEntries(BUILT_IN_EXERCISES.map((e) => [e.id, e]));
    const firstEx = BUILT_IN_EXERCISES[0];

    const rx = getRecommendedPrescription(firstEx, SAMPLE_PROFILE, 'en');
    expect(rx.rationaleZh).not.toMatch(CJK_RE);

    const next = suggestNextTarget(firstEx, undefined, 8, 12, 'kg', 'en');
    expect(next.headlineZh).not.toMatch(CJK_RE);
    expect(next.detailZh).not.toMatch(CJK_RE);

    const smart = generateSmartRoutine(
      {
        goal: 'hypertrophy',
        level: 'intermediate',
        daysPerWeek: 4,
        availableEquipment: SAMPLE_PROFILE.availableEquipment,
        lang: 'en',
      },
      BUILT_IN_EXERCISES,
      'en'
    );
    expect(smart.name).not.toMatch(CJK_RE);
    expect(smart.descriptionZh).not.toMatch(CJK_RE);
    for (const day of smart.days) {
      expect(day.name).not.toMatch(CJK_RE);
      expect(day.focusZh).not.toMatch(CJK_RE);
    }

    const vol = calculateRoutineWeeklyVolume(smart, exMap, SAMPLE_PROFILE, 'en');
    expect(vol.length).toBe(ALL_SUB_MUSCLE_IDS.length);

    const csvEn = generateInBodyCsvTemplate('en');
    expect(csvEn).not.toMatch(CJK_RE);

    const bodyStats: BodyStatEntry[] = [
      {
        id: 'b1',
        date: '2026-10-01',
        source: 'inbody',
        heightCm: 175,
        weightKg: 74,
        skeletalMuscleMassKg: 33.2,
        bodyFatMassKg: 13.8,
        bodyFatPct: 18.6,
        createdAt: 1,
      },
      {
        id: 'b2',
        date: '2026-12-01',
        source: 'inbody',
        heightCm: 175,
        weightKg: 74.2,
        skeletalMuscleMassKg: 34.8,
        bodyFatMassKg: 12.0,
        bodyFatPct: 16.2,
        ecwRatio: 0.394,
        segLeanLeftArmKg: 3.1,
        segLeanRightArmKg: 3.45,
        createdAt: 2,
      },
    ];
    const inbodyReport = analyzeInBodyHistory(bodyStats, 175, 4, 'en');
    expect(inbodyReport).not.toBeNull();
    expect(inbodyReport!.bodyType?.labelZh).not.toMatch(CJK_RE);
    expect(inbodyReport!.bodyType?.detailZh).not.toMatch(CJK_RE);
    expect(inbodyReport!.cycleVerdict?.titleZh).not.toMatch(CJK_RE);
    expect(inbodyReport!.cycleVerdict?.detailZh).not.toMatch(CJK_RE);
    expect(inbodyReport!.ffmi?.labelZh).not.toMatch(CJK_RE);
    expect(inbodyReport!.ecwStatus?.noteZh).not.toMatch(CJK_RE);
    for (const alert of inbodyReport!.symmetry?.imbalanceAlertsZh ?? []) {
      expect(alert).not.toMatch(CJK_RE);
    }

    const cardioLog: CardioLog = {
      id: 'c1',
      type: 'treadmill_incline_walk',
      startedAt: Date.now() - 1800000,
      durationSec: 1800,
      inclinePct: 12,
      speedKmh: 4.8,
      postWorkout: true,
      estimatedCalories: 280,
    };
    const summary = buildCardioSummaryDetails(cardioLog, 'en');
    expect(summary).not.toMatch(CJK_RE);
  });
});
