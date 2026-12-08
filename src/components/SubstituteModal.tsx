import React, { useMemo } from 'react';
import { ArrowRightLeft, X } from 'lucide-react';
import { EQUIPMENT_LABELS, RESISTANCE_LABELS } from '../data/exercises';
import { SUB_MUSCLES } from '../data/muscles';
import { findBestSubstitutes } from '../engine/prescription';
import { EquipmentType, Exercise } from '../types';
import { ExerciseThumbnail } from './ExerciseThumbnail';

interface SubstituteModalProps {
  sourceExercise: Exercise;
  allExercises: Exercise[];
  availableEquipment: EquipmentType[];
  onSelectSubstitute: (sub: Exercise) => void;
  onClose: () => void;
}

export const SubstituteModal: React.FC<SubstituteModalProps> = ({
  sourceExercise,
  allExercises,
  availableEquipment,
  onSelectSubstitute,
  onClose,
}) => {
  const substitutes = useMemo(
    () => findBestSubstitutes(sourceExercise, allExercises, availableEquipment, 6),
    [sourceExercise, allExercises, availableEquipment]
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="surface-card w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[85vh] flex flex-col">
        <div className="p-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 font-bold text-base">
              <ArrowRightLeft className="w-4 h-4 text-[var(--accent)]" />
              <span>器材被佔用？一鍵替換同部位動作</span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              原動作：{sourceExercise.nameZh} ({sourceExercise.nameEn})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-2.5">
          {substitutes.map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => onSelectSubstitute(sub)}
              className="w-full text-left elevated-panel p-3.5 hover:border-[var(--accent)] transition flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ExerciseThumbnail exercise={sub} size="sm" />
                <div className="space-y-1 min-w-0">
                  <div className="font-semibold text-sm text-[var(--text-primary)] truncate">
                    {sub.nameZh}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] truncate">{sub.nameEn}</div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    <span className="px-2 py-0.5 rounded bg-[var(--bg-surface)] text-[11px] text-[var(--text-secondary)]">
                      {EQUIPMENT_LABELS[sub.equipment]}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[11px] text-[var(--accent)]">
                      {sub.primaryMuscles.map((m) => SUB_MUSCLES[m].nameZh.split('（')[0]).join(' / ')}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[var(--bg-surface)] text-[11px] text-[var(--text-muted)]">
                      {RESISTANCE_LABELS[sub.resistanceProfile]}
                    </span>
                  </div>
                </div>
              </div>
              <span className="shrink-0 px-2.5 py-1.5 rounded-lg btn-accent text-xs">
                替換
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
