import React, { useState } from 'react';
import { Dumbbell, Languages, Sparkles } from 'lucide-react';
import { db } from '../db/database';
import { setStoredLanguage, useLanguage } from '../i18n';
import { AppLanguage, ExperienceLevel, TrainingGoal, UserProfile } from '../types';
import { APP_VERSION } from '../utils/pwa';
import { NumericCellInput } from './NumericCellInput';

interface OnboardingModalProps {
  profile: UserProfile;
  onComplete: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  profile,
  onComplete,
}) => {
  const { lang: ctxLang, bi } = useLanguage();
  const [language, setLanguage] = useState<AppLanguage>(profile.language ?? ctxLang);
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>(profile.weightUnit);
  const [goal, setGoal] = useState<TrainingGoal>(profile.goal);
  const [level, setLevel] = useState<ExperienceLevel>(profile.level);
  const [daysPerWeek, setDaysPerWeek] = useState<number>(profile.daysPerWeek);
  const [bodyWeightKg, setBodyWeightKg] = useState<number>(profile.bodyWeightKg);
  const [heightCm, setHeightCm] = useState<number | undefined>(profile.heightCm);

  const handleSelectLanguage = async (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    setStoredLanguage(nextLang);
    await db.profile.update('default', {
      language: nextLang,
      updatedAt: Date.now(),
    });
  };

  const handleSaveAndStart = async () => {
    setStoredLanguage(language);
    await db.profile.update('default', {
      language,
      weightUnit,
      goal,
      level,
      daysPerWeek,
      bodyWeightKg: bodyWeightKg >= 30 ? bodyWeightKg : profile.bodyWeightKg,
      heightCm,
      onboardingCompleted: true,
      updatedAt: Date.now(),
    });
    onComplete();
  };

  const handleSkip = async () => {
    setStoredLanguage(language);
    await db.profile.update('default', {
      language,
      onboardingCompleted: true,
      updatedAt: Date.now(),
    });
    onComplete();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="surface-card w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl p-5 space-y-4 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
            <Dumbbell className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-base sm:text-lg">
                {bi('歡迎使用 GymBook 重訓手冊', 'Welcome to GymBook')}
              </h2>
              <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-mono-num font-bold">
                v{APP_VERSION}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              {bi(
                '開練前 10 秒設定：立即為你計算最佳 MEV/MAV 組數與 Double Progression 建議',
                '10-second setup: unlock personalized MEV/MAV volume landmarks & Double Progression targets'
              )}
            </p>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          {/* Language Switcher */}
          <div>
            <label className="text-[var(--text-secondary)] block mb-1.5 flex items-center gap-1.5">
              <Languages className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{bi('介面語言 / Language', 'Language')}</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['zh-TW', '繁體中文'],
                  ['en', 'English'],
                ] as const
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => void handleSelectLanguage(code)}
                  className={`py-2 px-3 rounded-xl font-bold border transition ${
                    language === code
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                      : 'btn-ghost'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Weight unit */}
          <div>
            <label className="text-[var(--text-secondary)] block mb-1.5">
              {bi('健身房器材常用重量單位', 'Preferred Gym Weight Unit')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['kg', bi('公斤 KG（推薦）', 'Kilograms KG (Recommended)')],
                  ['lb', bi('磅數 LB', 'Pounds LB')],
                ] as const
              ).map(([u, label]) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setWeightUnit(u)}
                  className={`py-2 px-3 rounded-xl font-bold border transition ${
                    weightUnit === u
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                      : 'btn-ghost'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Goal */}
          <div>
            <label className="text-[var(--text-secondary)] block mb-1.5">
              {bi('目前核心訓練目標', 'Primary Training Goal')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['hypertrophy', bi('肌肥大雕塑', 'Hypertrophy')],
                  ['powerbuilding', bi('力量＋增肌', 'Powerbuilding')],
                  ['strength', bi('最大肌力衝 PR', 'Max Strength')],
                  ['cut', bi('減脂保肌高效', 'Fat Loss Cut')],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setGoal(k)}
                  className={`py-2 px-3 rounded-xl font-semibold border transition ${
                    goal === k
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                      : 'btn-ghost'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Experience Level */}
          <div>
            <label className="text-[var(--text-secondary)] block mb-1.5">
              {bi(
                '重訓年資程度（決定個人每週最佳訓練量）',
                'Lifting Experience (Drives Weekly Volume Landmarks)'
              )}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['beginner', bi('新手（<1年）', 'Beginner (<1 yr)')],
                  ['intermediate', bi('中階（1-3年）', 'Interm. (1–3 yr)')],
                  ['advanced', bi('進階（3年以上）', 'Advanced (3+ yr)')],
                ] as const
              ).map(([lv, label]) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevel(lv)}
                  className={`py-2 px-2 rounded-xl font-semibold border transition ${
                    level === lv
                      ? 'bg-[var(--info-soft)] border-[var(--info)] text-[var(--info)]'
                      : 'btn-ghost'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Days per week */}
          <div>
            <label className="text-[var(--text-secondary)] block mb-1.5">
              {bi('每週預計訓練天數：', 'Target Days / Week: ')}
              <strong className="text-[var(--accent)]">
                {daysPerWeek} {bi('天', 'days')}
              </strong>
            </label>
            <div className="flex gap-2">
              {[2, 3, 4, 5, 6].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDaysPerWeek(d)}
                  className={`flex-1 py-2 rounded-xl font-mono-num font-bold border ${
                    daysPerWeek === d
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                      : 'btn-ghost'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Body weight + height */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                {bi('目前體重 (kg)', 'Body Weight (kg)')}
              </label>
              <NumericCellInput
                mode="decimal"
                value={bodyWeightKg}
                min={30}
                max={250}
                onCommit={(v) => setBodyWeightKg(v ?? 72)}
                placeholder="72"
                ariaLabel={bi('目前體重', 'Current body weight')}
                className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 font-mono-num text-sm"
              />
            </div>
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                {bi('身高 (cm · 選填)', 'Height (cm · optional)')}
              </label>
              <NumericCellInput
                mode="decimal"
                allowEmpty
                value={heightCm}
                min={120}
                max={230}
                onCommit={(v) => setHeightCm(v)}
                placeholder={bi('例 175', 'e.g. 175')}
                ariaLabel={bi('身高', 'Height')}
                className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 font-mono-num text-sm"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={handleSaveAndStart}
            className="w-full py-2.5 px-4 rounded-xl btn-accent text-sm font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span>{bi('開始使用 GymBook', 'Get Started with GymBook')}</span>
          </button>
          <button
            type="button"
            onClick={handleSkip}
            className="w-full py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {bi(
              '先直接逛逛（略過，稍後可在設定調整）',
              'Skip for now (customize anytime in Settings)'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
