import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Dumbbell,
  Edit3,
  Heart,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  getDifficultyLabel,
  getEquipmentLabel,
  getResistanceLabel,
} from '../data/exercises';
import { getMuscleGroupName, getSubMuscleName } from '../data/muscles';
import { getRecommendedPrescription } from '../engine/prescription';
import {
  getExerciseFormContent,
  getExerciseSubtitle,
  getExerciseTitle,
  useLanguage,
} from '../i18n';
import { Exercise, ExerciseOverride, UserProfile } from '../types';
import { ExerciseDemoVisual } from './ExerciseDemoVisual';
import { MuscleMapSvg } from './MuscleMapSvg';

interface ExerciseDetailModalProps {
  exercise: Exercise;
  override?: ExerciseOverride;
  profile: UserProfile;
  allExercisesMap: Record<string, Exercise>;
  onSaveOverride: (next: Partial<ExerciseOverride>) => Promise<void>;
  onSelectExercise: (ex: Exercise) => void;
  onEditCustom?: (ex: Exercise) => void;
  onDeleteCustom?: (id: string) => Promise<void>;
  onClose: () => void;
}

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  override,
  profile,
  allExercisesMap,
  onSaveOverride,
  onSelectExercise,
  onEditCustom,
  onDeleteCustom,
  onClose,
}) => {
  const { lang, bi, exercisesEn } = useLanguage();
  const [seatSetting, setSeatSetting] = useState(override?.seatSetting ?? '');
  const [gripSetting, setGripSetting] = useState(override?.gripSetting ?? '');
  const [personalNote, setPersonalNote] = useState(override?.personalNote ?? '');
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setSeatSetting(override?.seatSetting ?? '');
    setGripSetting(override?.gripSetting ?? '');
    setPersonalNote(override?.personalNote ?? '');
  }, [exercise.id, override]);

  const rx = getRecommendedPrescription(exercise, profile, lang);
  const title = getExerciseTitle(exercise, lang);
  const subtitle = getExerciseSubtitle(exercise, lang);
  const formContent = getExerciseFormContent(exercise, lang, exercisesEn);

  const handleSaveNotes = async () => {
    await onSaveOverride({
      seatSetting: seatSetting.trim(),
      gripSetting: gripSetting.trim(),
      personalNote: personalNote.trim(),
    });
    setSavedFlag(true);
    window.setTimeout(() => setSavedFlag(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="surface-card w-full sm:max-w-3xl rounded-t-2xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Sticky Header */}
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-start justify-between gap-3 bg-[var(--bg-surface)]">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-semibold">
                {getMuscleGroupName(exercise.groupId, lang)}
              </span>
              <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] text-[11px]">
                {getEquipmentLabel(exercise.equipment, lang)}
              </span>
              <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] text-[11px]">
                {exercise.isCompound
                  ? bi('複合多關節', 'Compound')
                  : bi('孤立單關節', 'Isolation')}
              </span>
              <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] text-[11px]">
                {getDifficultyLabel(exercise.difficulty, lang)}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-[var(--text-secondary)]">{subtitle}</p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onSaveOverride({ isFavorite: !override?.isFavorite })}
              className={`p-2 rounded-lg border transition ${
                override?.isFavorite
                  ? 'bg-[var(--danger-soft)] border-[var(--danger)]/40 text-[var(--danger)]'
                  : 'btn-ghost text-[var(--text-secondary)]'
              }`}
              title={bi('收藏動作', 'Favorite Exercise')}
            >
              <Heart className={`w-4 h-4 ${override?.isFavorite ? 'fill-current' : ''}`} />
            </button>

            {exercise.isCustom && onEditCustom && (
              <button
                type="button"
                onClick={() => onEditCustom(exercise)}
                className="p-2 rounded-lg btn-ghost text-[var(--text-secondary)]"
                title={bi('編輯自訂動作', 'Edit Custom Exercise')}
              >
                <Edit3 className="w-4 h-4" />
              </button>
            )}
            {exercise.isCustom && onDeleteCustom && (
              <button
                type="button"
                onClick={async () => {
                  await onDeleteCustom(exercise.id);
                  onClose();
                }}
                className="p-2 rounded-lg btn-ghost text-[var(--danger)]"
                title={bi('刪除自訂動作', 'Delete Custom Exercise')}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              aria-label={bi('關閉', 'Close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
          {formContent.recommendedTips && (
            <div className="rounded-xl bg-[var(--info-soft)] border border-[var(--info)]/30 p-3 text-xs text-[var(--text-primary)] leading-relaxed flex gap-2">
              <Sparkles className="w-4 h-4 text-[var(--info)] shrink-0 mt-0.5" />
              <span>{formContent.recommendedTips}</span>
            </div>
          )}

          {/* Anatomical Breakdown + Muscle Map */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 items-center">
            <div className="lg:col-span-3">
              <MuscleMapSvg
                mode="highlight"
                primaryMuscles={exercise.primaryMuscles}
                secondaryMuscles={exercise.secondaryMuscles}
                compact
              />
            </div>
            <div className="lg:col-span-2 space-y-3">
              <div className="elevated-panel p-3.5 space-y-2">
                <div className="text-xs font-semibold text-[var(--text-secondary)]">
                  {bi('細部肌群與阻力曲線', 'Sub-Muscles & Resistance Curve')}
                </div>
                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="text-[var(--accent)] font-semibold">
                      {bi('主攻：', 'Primary: ')}
                    </span>
                    {exercise.primaryMuscles
                      .map((id) => getSubMuscleName(id, lang))
                      .join(lang === 'en' ? ', ' : '、')}
                  </div>
                  {exercise.secondaryMuscles.length > 0 && (
                    <div>
                      <span className="text-[var(--info)] font-semibold">
                        {bi('協同：', 'Secondary: ')}
                      </span>
                      {exercise.secondaryMuscles
                        .map((id) => getSubMuscleName(id, lang))
                        .join(lang === 'en' ? ', ' : '、')}
                    </div>
                  )}
                  <div className="pt-1 border-t border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    {bi('阻力曲線：', 'Resistance Curve: ')}
                    <span className="text-[var(--text-primary)] font-medium">
                      {getResistanceLabel(exercise.resistanceProfile, lang)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Scientific Prescription Box */}
              <div className="rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent)]">
                  <Dumbbell className="w-4 h-4" />
                  <span>{bi('為你計算的最佳訓練處方', 'Personalized Training Prescription')}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[var(--text-secondary)]">
                      {bi('建議組數：', 'Sets: ')}
                    </span>
                    <strong className="font-mono-num">
                      {rx.setsMin}–{rx.setsMax} {bi('組', 'sets')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)]">
                      {bi('建議次數：', 'Reps: ')}
                    </span>
                    <strong className="font-mono-num">
                      {rx.repMin}–{rx.repMax} {bi('下', 'reps')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)]">
                      {bi('保留次數：', 'Target: ')}
                    </span>
                    <strong className="font-mono-num">
                      RIR {rx.rirMin}–{rx.rirMax}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)]">
                      {bi('組間休息：', 'Rest: ')}
                    </span>
                    <strong className="font-mono-num">
                      {rx.restSec} {bi('秒', 'sec')}
                    </strong>
                  </div>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  {bi('節奏', 'Tempo')}{' '}
                  <span className="font-mono-num text-[var(--text-primary)]">{rx.tempo}</span> ·{' '}
                  {rx.rationaleZh}
                </div>
              </div>
            </div>
          </div>

          {/* 3-Layer Hybrid Visual Demo + Correct vs Common Errors */}
          <ExerciseDemoVisual
            exercise={exercise}
            customYoutubeUrl={override?.customYoutubeUrl}
            onSaveYoutubeUrl={async (url) => {
              await onSaveOverride({ customYoutubeUrl: url });
            }}
          />

          {/* Personal Gym Notes (Seat, Grip, Cue) */}
          <div className="elevated-panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Bookmark className="w-4 h-4 text-[var(--accent)]" />
                <span>{bi('我的個人器材設定與心得筆記', 'Personal Setup & Cue Notes')}</span>
              </div>
              <button
                type="button"
                onClick={handleSaveNotes}
                className="px-3 py-1.5 rounded-lg btn-accent text-xs inline-flex items-center gap-1"
              >
                {savedFlag ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{bi('已儲存', 'Saved')}</span>
                  </>
                ) : (
                  <span>{bi('儲存筆記', 'Save Notes')}</span>
                )}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                  {bi('椅背／插銷／滑輪高度設定', 'Seat / Pin / Pulley Setting')}
                </label>
                <input
                  type="text"
                  value={seatSetting}
                  onChange={(e) => setSeatSetting(e.target.value)}
                  placeholder={bi('例：座椅 4 格、滑輪調第 12 格', 'e.g. Seat #4, Cable hole #12')}
                  className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                  {bi('慣用握距／站距／助握帶備註', 'Grip Width / Stance / Straps')}
                </label>
                <input
                  type="text"
                  value={gripSetting}
                  onChange={(e) => setGripSetting(e.target.value)}
                  placeholder={bi('例：無名指對齊滾花環', 'e.g. Ring finger on knurl rings')}
                  className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                {bi('個人發力提示與受傷避雷筆記', 'Personal Form Feel & Injury Prevention Notes')}
              </label>
              <textarea
                rows={2}
                value={personalNote}
                onChange={(e) => setPersonalNote(e.target.value)}
                placeholder={bi(
                  '記下只屬於你自己的動作感受或調整備註...',
                  'Write personal mind-muscle connection cues or joint-friendly adjustments...'
                )}
                className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-xs"
              />
            </div>
          </div>

          {/* Substitutes */}
          {exercise.substitutes.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">
                {bi(
                  '同細部肌群最佳替代動作（點擊切換檢視）',
                  'Best Substitutes Targeting the Same Muscle (Tap to View)'
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {exercise.substitutes.map((subId) => {
                  const sub = allExercisesMap[subId];
                  if (!sub) return null;
                  const eqShort =
                    lang === 'en'
                      ? getEquipmentLabel(sub.equipment, lang)
                      : getEquipmentLabel(sub.equipment, lang).split(' ')[0];
                  return (
                    <button
                      key={subId}
                      type="button"
                      onClick={() => onSelectExercise(sub)}
                      className="px-3 py-1.5 rounded-lg btn-ghost text-xs font-medium"
                    >
                      {getExerciseTitle(sub, lang)} · {eqShort}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
