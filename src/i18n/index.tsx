import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AppLanguage, CommonErrorItem, Exercise } from '../types';

export interface ExerciseEnContent {
  recommendedTipsEn?: string;
  formSteps: {
    setupEn: string[];
    executionEn: string[];
    breathingEn: string;
    cueEn: string;
  };
  commonErrors: Array<{
    mistakeEn: string;
    whyBadEn: string;
    fixEn: string;
  }>;
}

const LANG_STORAGE_KEY = 'gymbook_lang';

export function getStoredLanguage(): AppLanguage {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const val = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (val === 'en' || val === 'zh-TW') return val;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'zh-TW';
}

export function setStoredLanguage(lang: AppLanguage): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    }
  } catch {
    // Ignore storage access errors
  }
}

interface LanguageContextValue {
  lang: AppLanguage;
  isEn: boolean;
  locale: string;
  bi: (zh: string, en: string) => string;
  exercisesEn: Record<string, ExerciseEnContent> | null;
}

let cachedExercisesEn: Record<string, ExerciseEnContent> | null = null;

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'zh-TW',
  isEn: false,
  locale: 'zh-TW',
  bi: (zh) => zh,
  exercisesEn: null,
});

export const LanguageProvider: React.FC<{
  language: AppLanguage;
  children: React.ReactNode;
}> = ({ language, children }) => {
  const [exercisesEn, setExercisesEn] = useState<Record<string, ExerciseEnContent> | null>(
    cachedExercisesEn
  );

  useEffect(() => {
    setStoredLanguage(language);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language === 'en' ? 'en' : 'zh-Hant';
      document.title =
        language === 'en'
          ? 'GymBook · Strength & Hypertrophy Handbook'
          : 'GymBook 重訓手冊 · 個人科學化重訓指南';
    }
  }, [language]);

  useEffect(() => {
    if (language !== 'en' || cachedExercisesEn) return;
    let cancelled = false;
    void import('../data/exercisesEn').then((mod) => {
      cachedExercisesEn = mod.EXERCISES_EN_MAP;
      if (!cancelled) {
        setExercisesEn(mod.EXERCISES_EN_MAP);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang: language,
      isEn: language === 'en',
      locale: language === 'en' ? 'en-US' : 'zh-TW',
      bi: (zh: string, en: string) => (language === 'en' ? en : zh),
      exercisesEn,
    }),
    [language, exercisesEn]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

export function getExerciseTitle(ex: Pick<Exercise, 'nameZh' | 'nameEn'>, lang: AppLanguage): string {
  return lang === 'en' ? ex.nameEn || ex.nameZh : ex.nameZh;
}

export function getExerciseSubtitle(
  ex: Pick<Exercise, 'nameEn'>,
  lang: AppLanguage
): string | undefined {
  return lang === 'en' ? undefined : ex.nameEn;
}

export function getExerciseYoutubeQuery(
  ex: Pick<Exercise, 'youtubeQueryZh' | 'youtubeQueryEn' | 'nameEn' | 'nameZh'>,
  lang: AppLanguage
): string {
  return lang === 'en'
    ? ex.youtubeQueryEn || ex.nameEn || ex.nameZh
    : ex.youtubeQueryZh || ex.nameZh;
}

export interface ResolvedFormContent {
  setup: string[];
  execution: string[];
  breathing: string;
  cue: string;
  commonErrors: Array<{
    mistake: string;
    whyBad: string;
    riskLevel: CommonErrorItem['riskLevel'];
    fix: string;
  }>;
  recommendedTips?: string;
}

export function getExerciseFormContent(
  ex: Exercise,
  lang: AppLanguage,
  enMap: Record<string, ExerciseEnContent> | null
): ResolvedFormContent {
  const enData = lang === 'en' ? enMap?.[ex.id] : undefined;
  if (enData) {
    return {
      setup: enData.formSteps.setupEn,
      execution: enData.formSteps.executionEn,
      breathing: enData.formSteps.breathingEn,
      cue: enData.formSteps.cueEn,
      recommendedTips: enData.recommendedTipsEn ?? ex.recommendedTipsZh,
      commonErrors: ex.commonErrors.map((ce, idx) => {
        const enErr = enData.commonErrors[idx];
        return {
          mistake: enErr?.mistakeEn ?? ce.mistakeZh,
          whyBad: enErr?.whyBadEn ?? ce.whyBadZh,
          riskLevel: ce.riskLevel,
          fix: enErr?.fixEn ?? ce.fixZh,
        };
      }),
    };
  }

  return {
    setup: ex.formSteps.setupZh,
    execution: ex.formSteps.executionZh,
    breathing: ex.formSteps.breathingZh,
    cue: ex.formSteps.cueZh,
    recommendedTips: ex.recommendedTipsZh,
    commonErrors: ex.commonErrors.map((ce) => ({
      mistake: ce.mistakeZh,
      whyBad: ce.whyBadZh,
      riskLevel: ce.riskLevel,
      fix: ce.fixZh,
    })),
  };
}
