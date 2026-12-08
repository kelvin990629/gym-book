import React, { useState } from 'react';
import { Dumbbell, Sparkles } from 'lucide-react';
import { db } from '../db/database';
import { ExperienceLevel, TrainingGoal, UserProfile } from '../types';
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
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lb'>(profile.weightUnit);
  const [goal, setGoal] = useState<TrainingGoal>(profile.goal);
  const [level, setLevel] = useState<ExperienceLevel>(profile.level);
  const [daysPerWeek, setDaysPerWeek] = useState<number>(profile.daysPerWeek);
  const [bodyWeightKg, setBodyWeightKg] = useState<number>(profile.bodyWeightKg);
  const [heightCm, setHeightCm] = useState<number | undefined>(profile.heightCm);

  const handleSaveAndStart = async () => {
    await db.profile.update('default', {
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
    await db.profile.update('default', {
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
                歡迎使用 GymBook 重訓手冊
              </h2>
              <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-mono-num font-bold">
                v{APP_VERSION}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              開練前 10 秒設定：立即為你計算最佳 MEV/MAV 組數與 Double Progression 建議
            </p>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          {/* Weight unit */}
          <div>
            <label className="text-[var(--text-secondary)] block mb-1.5">
              健身房器材常用重量單位
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['kg', '公斤 KG（推薦）'],
                  ['lb', '磅數 LB'],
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
              目前核心訓練目標
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ['hypertrophy', '肌肥大雕塑'],
                  ['powerbuilding', '力量＋增肌'],
                  ['strength', '最大肌力衝 PR'],
                  ['cut', '減脂保肌高效'],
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
              重訓年資程度（決定個人每週最佳訓練量）
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ['beginner', '新手（<1年）'],
                  ['intermediate', '中階（1-3年）'],
                  ['advanced', '進階（3年以上）'],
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
              每週預計訓練天數：<strong className="text-[var(--accent)]">{daysPerWeek} 天</strong>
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
                目前體重 (kg)
              </label>
              <NumericCellInput
                mode="decimal"
                value={bodyWeightKg}
                min={30}
                max={250}
                onCommit={(v) => setBodyWeightKg(v ?? 72)}
                placeholder="72"
                ariaLabel="目前體重"
                className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 font-mono-num text-sm"
              />
            </div>
            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                身高 (cm · 選填)
              </label>
              <NumericCellInput
                mode="decimal"
                allowEmpty
                value={heightCm}
                min={120}
                max={230}
                onCommit={(v) => setHeightCm(v)}
                placeholder="例 175"
                ariaLabel="身高"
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
            <span>開始使用 GymBook</span>
          </button>
          <button
            type="button"
            onClick={handleSkip}
            className="w-full py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            先直接逛逛（略過，稍後可在設定調整）
          </button>
        </div>
      </div>
    </div>
  );
};
