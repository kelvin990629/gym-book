import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Copy,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { ExerciseThumbnail } from '../components/ExerciseThumbnail';
import { EQUIPMENT_LABELS, SET_TYPE_LABELS } from '../data/exercises';
import { MUSCLE_GROUPS, MUSCLE_GROUP_ORDER, SUB_MUSCLES } from '../data/muscles';
import { BUILT_IN_TEMPLATES } from '../data/templates';
import { db } from '../db/database';
import {
  calculateRoutineWeeklyVolume,
  generateSmartRoutine,
  getRecommendedPrescription,
  VolumeStatus,
} from '../engine/prescription';
import {
  Exercise,
  ExerciseOverride,
  MuscleGroupId,
  Routine,
  RoutineDay,
  RoutineExerciseItem,
  SetType,
  TrainingGoal,
  UserProfile,
} from '../types';

interface PlannerPageProps {
  routines: Routine[];
  allExercises: Exercise[];
  allExercisesMap: Record<string, Exercise>;
  overridesMap: Record<string, ExerciseOverride>;
  profile: UserProfile;
  onSaveOverride: (
    exerciseId: string,
    next: Partial<ExerciseOverride>
  ) => Promise<void>;
  onStartDayWorkout: (routine: Routine, day: RoutineDay) => void;
}

const STATUS_BADGE: Record<VolumeStatus, { label: string; cls: string; bar: string }> = {
  zero: {
    label: '未涵蓋',
    cls: 'bg-[var(--bg-elevated)] text-[var(--text-muted)]',
    bar: 'bg-[var(--text-muted)]/30',
  },
  below_mev: {
    label: '低於門檻',
    cls: 'bg-[var(--danger-soft)] text-[var(--danger)]',
    bar: 'bg-[var(--danger)]',
  },
  mev_to_mav: {
    label: '達門檻 MEV',
    cls: 'bg-[var(--info-soft)] text-[var(--info)]',
    bar: 'bg-[var(--info)]',
  },
  optimal_mav: {
    label: '最佳區間 MAV',
    cls: 'bg-[var(--ok-soft)] text-[var(--ok)]',
    bar: 'bg-[var(--ok)]',
  },
  approaching_mrv: {
    label: '偏高訓練量',
    cls: 'bg-[var(--warn-soft)] text-[var(--warn)]',
    bar: 'bg-[var(--warn)]',
  },
  above_mrv: {
    label: '過量風險 MRV',
    cls: 'bg-[var(--danger-soft)] text-[var(--danger)]',
    bar: 'bg-[var(--danger)]',
  },
};

export const PlannerPage: React.FC<PlannerPageProps> = ({
  routines,
  allExercises,
  allExercisesMap,
  overridesMap,
  profile,
  onSaveOverride,
  onStartDayWorkout,
}) => {
  const [selectedId, setSelectedId] = useState<string>(routines[0]?.id ?? '');
  const [activeDayIdx, setActiveDayIdx] = useState(0);
  const [showVolumeAudit, setShowVolumeAudit] = useState(true);
  const [showGenerator, setShowGenerator] = useState(false);
  const [pickerDayId, setPickerDayId] = useState<string | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [confirmDeleteRoutine, setConfirmDeleteRoutine] = useState<Routine | null>(null);
  const [noticeText, setNoticeText] = useState<string | null>(null);

  // Smart Generator Form State
  const [genGoal, setGenGoal] = useState<TrainingGoal>(profile.goal);
  const [genDays, setGenDays] = useState<number>(profile.daysPerWeek);
  const [genPriority, setGenPriority] = useState<MuscleGroupId[]>([]);
  const [genName, setGenName] = useState('');

  const selectedRoutine = useMemo(
    () => routines.find((r) => r.id === selectedId) ?? routines[0] ?? null,
    [routines, selectedId]
  );

  const volumeReport = useMemo(() => {
    if (!selectedRoutine) return [];
    return calculateRoutineWeeklyVolume(selectedRoutine, allExercisesMap, profile);
  }, [selectedRoutine, allExercisesMap, profile]);

  const summaryCounts = useMemo(() => {
    let optimal = 0;
    let under = 0;
    let over = 0;
    for (const r of volumeReport) {
      if (r.status === 'optimal_mav' || r.status === 'mev_to_mav') optimal++;
      else if (r.status === 'below_mev' || r.status === 'zero') under++;
      else over++;
    }
    return { optimal, under, over };
  }, [volumeReport]);

  const updateRoutine = async (next: Routine) => {
    await db.routines.put({ ...next, updatedAt: Date.now() });
  };

  const handleRestoreTemplates = async () => {
    await db.routines.bulkPut(BUILT_IN_TEMPLATES);
    setNoticeText(
      `已還原／補齊 ${BUILT_IN_TEMPLATES.length} 套內建科學課表範本（不會影響你的自訂課表）。`
    );
    window.setTimeout(() => setNoticeText(null), 3500);
  };

  const handleDuplicate = async (r: Routine) => {
    const ts = Date.now();
    const copy: Routine = {
      ...r,
      id: `routine_${ts}`,
      name: `${r.name} (自訂複製)`,
      isTemplate: false,
      createdAt: ts,
      updatedAt: ts,
    };
    await db.routines.put(copy);
    setSelectedId(copy.id);
    setActiveDayIdx(0);
  };

  const handleCreateBlank = async () => {
    const ts = Date.now();
    const fresh: Routine = {
      id: `routine_${ts}`,
      name: '我的新自訂課表',
      descriptionZh: '自由編排每天訓練動作與組數',
      goal: profile.goal,
      daysPerWeek: 3,
      isTemplate: false,
      createdAt: ts,
      updatedAt: ts,
      days: [
        { id: `d_${ts}_1`, name: 'Day 1 · 推日 / 上肢', focusZh: '自訂訓練日', exercises: [] },
      ],
    };
    await db.routines.put(fresh);
    setSelectedId(fresh.id);
    setActiveDayIdx(0);
  };

  const handleGenerateRoutine = async () => {
    const generated = generateSmartRoutine(
      {
        name: genName,
        goal: genGoal,
        level: profile.level,
        daysPerWeek: genDays,
        availableEquipment: profile.availableEquipment,
        priorityGroups: genPriority,
      },
      allExercises
    );
    await db.routines.put(generated);
    setSelectedId(generated.id);
    setActiveDayIdx(0);
    setShowGenerator(false);
    setGenName('');
  };

  const currentDay = selectedRoutine?.days[activeDayIdx] ?? selectedRoutine?.days[0];

  const handleUpdateExerciseItem = async (
    dayId: string,
    itemId: string,
    patch: Partial<RoutineExerciseItem>
  ) => {
    if (!selectedRoutine) return;
    const nextDays = selectedRoutine.days.map((d) =>
      d.id !== dayId
        ? d
        : {
            ...d,
            exercises: d.exercises.map((item) =>
              item.id === itemId ? { ...item, ...patch } : item
            ),
          }
    );
    await updateRoutine({ ...selectedRoutine, days: nextDays });
  };

  const handleMoveItem = async (dayId: string, idx: number, dir: -1 | 1) => {
    if (!selectedRoutine) return;
    const nextDays = selectedRoutine.days.map((d) => {
      if (d.id !== dayId) return d;
      const arr = [...d.exercises];
      const target = idx + dir;
      if (target < 0 || target >= arr.length) return d;
      const [moved] = arr.splice(idx, 1);
      arr.splice(target, 0, moved);
      return { ...d, exercises: arr };
    });
    await updateRoutine({ ...selectedRoutine, days: nextDays });
  };

  const handleDeleteItem = async (dayId: string, itemId: string) => {
    if (!selectedRoutine) return;
    const nextDays = selectedRoutine.days.map((d) =>
      d.id !== dayId
        ? d
        : { ...d, exercises: d.exercises.filter((x) => x.id !== itemId) }
    );
    await updateRoutine({ ...selectedRoutine, days: nextDays });
  };

  const handleAddExerciseToDay = async (ex: Exercise) => {
    if (!selectedRoutine || !pickerDayId) return;
    const rx = getRecommendedPrescription(ex, profile);
    const newItem: RoutineExerciseItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      exerciseId: ex.id,
      sets: rx.setsMin,
      repMin: rx.repMin,
      repMax: rx.repMax,
      targetRir: rx.rirMin,
      restSec: rx.restSec,
      defaultSetType: 'working',
    };
    const nextDays = selectedRoutine.days.map((d) =>
      d.id === pickerDayId ? { ...d, exercises: [...d.exercises, newItem] } : d
    );
    await updateRoutine({ ...selectedRoutine, days: nextDays });
    setPickerDayId(null);
    setPickerSearch('');
  };

  const handleAddDay = async () => {
    if (!selectedRoutine) return;
    const n = selectedRoutine.days.length + 1;
    const nextDays: RoutineDay[] = [
      ...selectedRoutine.days,
      {
        id: `day_${Date.now()}`,
        name: `Day ${n} · 新訓練日`,
        focusZh: '自訂重點',
        exercises: [],
      },
    ];
    await updateRoutine({
      ...selectedRoutine,
      daysPerWeek: nextDays.length,
      days: nextDays,
    });
    setActiveDayIdx(nextDays.length - 1);
  };

  const pickerFiltered = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (!q) return true;
      return `${ex.nameZh} ${ex.nameEn} ${(ex.aliases ?? []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [allExercises, pickerSearch]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            課表規劃與科學組數檢核
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            自動計算 27 個細部部位每週有效組數（主攻 1.0＋協同 0.5），對照個人 MEV/MAV/MRV 最佳範圍
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleRestoreTemplates}
            className="px-3 py-2 rounded-xl btn-ghost text-xs inline-flex items-center gap-1"
            title={`還原 ${BUILT_IN_TEMPLATES.length} 套系統內建範本課表（不刪除自訂課表）`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>還原內建範本</span>
          </button>
          <button
            type="button"
            onClick={handleCreateBlank}
            className="px-3 py-2 rounded-xl btn-ghost text-xs inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>空白課表</span>
          </button>
          <button
            type="button"
            onClick={() => setShowGenerator(true)}
            className="px-3.5 py-2 rounded-xl btn-accent text-xs inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" />
            <span>一鍵科學生成課表</span>
          </button>
        </div>
      </div>

      {noticeText && (
        <div className="rounded-xl bg-[var(--ok-soft)] border border-[var(--ok)]/40 text-[var(--ok)] px-3.5 py-2.5 text-xs">
          {noticeText}
        </div>
      )}

      {/* Routine Selector Strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {routines.map((r) => {
          const active = selectedRoutine?.id === r.id;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setSelectedId(r.id);
                setActiveDayIdx(0);
              }}
              className={`px-3.5 py-2.5 rounded-xl border text-left shrink-0 max-w-[260px] transition ${
                active
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--text-primary)]'
                  : 'surface-card hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold truncate">{r.name}</span>
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                每週 {r.days.length} 天 {r.isTemplate ? '· 內建科學範本' : '· 我的課表'}
              </div>
            </button>
          );
        })}
      </div>

      {selectedRoutine && (
        <>
          {/* Routine Header Controls */}
          <div className="surface-card p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex-1 min-w-[200px] space-y-1">
                <input
                  type="text"
                  value={selectedRoutine.name}
                  onChange={(e) =>
                    updateRoutine({ ...selectedRoutine, name: e.target.value })
                  }
                  className="w-full bg-transparent text-base sm:text-lg font-bold border-b border-transparent focus:border-[var(--accent)] focus:outline-none pb-0.5"
                />
                <p className="text-xs text-[var(--text-secondary)]">
                  {selectedRoutine.descriptionZh}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDuplicate(selectedRoutine)}
                  className="px-2.5 py-1.5 rounded-lg btn-ghost text-xs inline-flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>複製修改</span>
                </button>
                {routines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteRoutine(selectedRoutine)}
                    className="px-2.5 py-1.5 rounded-lg btn-ghost text-xs text-[var(--danger)] inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>刪除</span>
                  </button>
                )}
              </div>
            </div>

            {/* Volume Audit Toggle Bar */}
            <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Activity className="w-4 h-4 text-[var(--accent)]" />
                  每週最佳組數健康度：
                </span>
                <span className="text-[var(--ok)] font-mono-num">
                  達標 {summaryCounts.optimal}
                </span>
                <span className="text-[var(--text-secondary)] font-mono-num">
                  偏低 {summaryCounts.under}
                </span>
                {summaryCounts.over > 0 && (
                  <span className="text-[var(--danger)] font-mono-num">
                    過高 {summaryCounts.over}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowVolumeAudit((s) => !s)}
                className="text-xs text-[var(--accent)] font-semibold hover:underline"
              >
                {showVolumeAudit ? '收合細部組數表' : '展開 27 部位科學分析'}
              </button>
            </div>

            {showVolumeAudit && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
                {volumeReport.map((rep) => {
                  const info = SUB_MUSCLES[rep.subMuscleId];
                  const badge = STATUS_BADGE[rep.status];
                  const fillPct = Math.min(
                    100,
                    Math.round((rep.effectiveSets / Math.max(1, rep.landmarks.mrv)) * 100)
                  );
                  return (
                    <div
                      key={rep.subMuscleId}
                      className="elevated-panel p-2.5 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold truncate">
                          {info.nameZh.split('（')[0]}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] font-mono-num">
                        <span>
                          實際{' '}
                          <strong className="text-[var(--text-primary)]">
                            {rep.effectiveSets}
                          </strong>{' '}
                          組
                          <span className="text-[var(--text-muted)] ml-1">
                            ({rep.directSets}+{rep.synergistSets})
                          </span>
                        </span>
                        <span>
                          MAV {rep.landmarks.mavMin}-{rep.landmarks.mavMax} / 上限{' '}
                          {rep.landmarks.mrv}
                        </span>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${badge.bar}`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Day Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {selectedRoutine.days.map((day, i) => (
              <button
                key={day.id}
                type="button"
                onClick={() => setActiveDayIdx(i)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold shrink-0 transition ${
                  i === activeDayIdx
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'btn-ghost'
                }`}
              >
                {day.name.split('·')[0].trim()}
              </button>
            ))}
            <button
              type="button"
              onClick={handleAddDay}
              className="px-2.5 py-2 rounded-xl btn-ghost text-xs shrink-0 inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>加一天</span>
            </button>
          </div>

          {/* Current Day Editor */}
          {currentDay && (
            <div className="surface-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <div className="flex-1 min-w-[200px]">
                  <input
                    type="text"
                    value={currentDay.name}
                    onChange={async (e) => {
                      const nextDays = selectedRoutine.days.map((d) =>
                        d.id === currentDay.id ? { ...d, name: e.target.value } : d
                      );
                      await updateRoutine({ ...selectedRoutine, days: nextDays });
                    }}
                    className="w-full bg-transparent text-base font-bold focus:outline-none focus:text-[var(--accent)]"
                  />
                  <p className="text-xs text-[var(--text-secondary)]">
                    {currentDay.focusZh}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerDayId(currentDay.id)}
                    className="px-3 py-2 rounded-xl btn-ghost text-xs inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>加入動作</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartDayWorkout(selectedRoutine, currentDay)}
                    className="px-3.5 py-2 rounded-xl btn-accent text-xs inline-flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>開始今日訓練</span>
                  </button>
                </div>
              </div>

              {currentDay.exercises.length === 0 ? (
                <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
                  這天還沒有安排動作，點擊「加入動作」從動作百科挑選吧！
                </div>
              ) : (
                <div className="space-y-2.5">
                  {currentDay.exercises.map((item, idx) => {
                    const ex = allExercisesMap[item.exerciseId];
                    if (!ex) return null;
                    return (
                      <div
                        key={item.id}
                        className="elevated-panel p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => setDetailExercise(ex)}
                          className="flex items-center gap-3 min-w-0 text-left group flex-1"
                          title="點擊檢視動作示範、常見錯誤與器材筆記"
                        >
                          <ExerciseThumbnail exercise={ex} size="sm" />
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono-num text-[var(--text-muted)]">
                                #{idx + 1}
                              </span>
                              <span className="font-bold text-sm truncate group-hover:text-[var(--accent)] transition">
                                {ex.nameZh}
                              </span>
                              {item.supersetGroup && (
                                <span className="px-1.5 py-0.5 rounded bg-[var(--ok-soft)] text-[var(--ok)] text-[10px] font-bold">
                                  超級組 {item.supersetGroup}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)] flex flex-wrap gap-2">
                              <span>{ex.nameEn}</span>
                              <span>·</span>
                              <span>{EQUIPMENT_LABELS[ex.equipment].split(' ')[0]}</span>
                            </div>
                            {item.note && (
                              <p className="text-[11px] text-[var(--info)]">{item.note}</p>
                            )}
                          </div>
                        </button>

                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <label className="flex items-center gap-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2 py-1">
                            <span className="text-[10px] text-[var(--text-muted)]">組</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={10}
                              value={item.sets}
                              onChange={(e) =>
                                handleUpdateExerciseItem(currentDay.id, item.id, {
                                  sets: Math.max(1, Number(e.target.value)),
                                })
                              }
                              className="w-8 text-center font-mono-num bg-transparent font-semibold"
                            />
                          </label>

                          <div className="flex items-center gap-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2 py-1">
                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={100}
                              value={item.repMin}
                              onChange={(e) =>
                                handleUpdateExerciseItem(currentDay.id, item.id, {
                                  repMin: Math.max(1, Number(e.target.value)),
                                })
                              }
                              className="w-7 text-center font-mono-num bg-transparent"
                            />
                            <span className="text-[var(--text-muted)]">-</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              max={100}
                              value={item.repMax}
                              onChange={(e) =>
                                handleUpdateExerciseItem(currentDay.id, item.id, {
                                  repMax: Math.max(1, Number(e.target.value)),
                                })
                              }
                              className="w-7 text-center font-mono-num bg-transparent"
                            />
                            <span className="text-[10px] text-[var(--text-muted)]">下</span>
                          </div>

                          <label className="flex items-center gap-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2 py-1">
                            <span className="text-[10px] text-[var(--text-muted)]">休</span>
                            <input
                              type="number"
                              inputMode="numeric"
                              step={15}
                              min={15}
                              max={360}
                              value={item.restSec}
                              onChange={(e) =>
                                handleUpdateExerciseItem(currentDay.id, item.id, {
                                  restSec: Math.max(15, Number(e.target.value)),
                                })
                              }
                              className="w-10 text-center font-mono-num bg-transparent"
                            />
                            <span className="text-[10px] text-[var(--text-muted)]">s</span>
                          </label>

                          <select
                            value={item.defaultSetType}
                            onChange={(e) =>
                              handleUpdateExerciseItem(currentDay.id, item.id, {
                                defaultSetType: e.target.value as SetType,
                              })
                            }
                            className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-2 py-1 text-[11px]"
                          >
                            {Object.entries(SET_TYPE_LABELS).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v.nameZh}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => handleMoveItem(currentDay.id, idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg btn-ghost disabled:opacity-30"
                            title="上移"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveItem(currentDay.id, idx, 1)}
                            disabled={idx === currentDay.exercises.length - 1}
                            className="p-1.5 rounded-lg btn-ghost disabled:opacity-30"
                            title="下移"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(currentDay.id, item.id)}
                            className="p-1.5 rounded-lg btn-ghost text-[var(--danger)]"
                            title="移除動作"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Confirm Delete Routine Modal */}
      {confirmDeleteRoutine && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="surface-card w-full max-w-sm rounded-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-bold text-base">刪除課表</h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  確定刪除「<strong>{confirmDeleteRoutine.name}</strong>」嗎？（若為系統內建範本，隨時可點擊「還原內建範本」恢復）
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteRoutine(null)}
                className="flex-1 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
              >
                取消
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmDeleteRoutine;
                  setConfirmDeleteRoutine(null);
                  await db.routines.delete(target.id);
                  setSelectedId(routines.find((x) => x.id !== target.id)?.id ?? '');
                }}
                className="flex-1 py-2.5 rounded-xl bg-[var(--danger)] text-white text-xs font-bold"
              >
                確定刪除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Exercise Detail Modal */}
      {detailExercise && (
        <ExerciseDetailModal
          exercise={detailExercise}
          override={overridesMap[detailExercise.id]}
          profile={profile}
          allExercisesMap={allExercisesMap}
          onSaveOverride={(next) => onSaveOverride(detailExercise.id, next)}
          onSelectExercise={(nextEx) => setDetailExercise(nextEx)}
          onClose={() => setDetailExercise(null)}
        />
      )}

      {/* Smart Routine Generator Modal */}
      {showGenerator && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="surface-card w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-base">
                <Sparkles className="w-5 h-5 text-[var(--accent)]" />
                <span>一鍵科學生成個人課表</span>
              </div>
              <button
                type="button"
                onClick={() => setShowGenerator(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  課表名稱（選填）
                </label>
                <input
                  type="text"
                  value={genName}
                  onChange={(e) => setGenName(e.target.value)}
                  placeholder="留空將自動命名"
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2"
                />
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1.5">
                  訓練核心目標
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['hypertrophy', '肌肥大雕塑'],
                      ['powerbuilding', '力量＋增肌'],
                      ['strength', '最大肌力衝PR'],
                      ['cut', '減脂保肌高效'],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setGenGoal(k)}
                      className={`py-2 px-3 rounded-lg font-semibold border ${
                        genGoal === k
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                          : 'btn-ghost'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1.5">
                  每週可訓練天數：<strong className="text-[var(--accent)]">{genDays} 天</strong>
                </label>
                <div className="flex gap-2">
                  {[2, 3, 4, 5, 6].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setGenDays(d)}
                      className={`flex-1 py-2 rounded-lg font-mono-num font-bold border ${
                        genDays === d
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                          : 'btn-ghost'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1.5">
                  重點加強弱項肌群（可複選，自動加組數）
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MUSCLE_GROUP_ORDER.map((gid) => {
                    const active = genPriority.includes(gid);
                    return (
                      <button
                        key={gid}
                        type="button"
                        onClick={() =>
                          setGenPriority((prev) =>
                            prev.includes(gid)
                              ? prev.filter((x) => x !== gid)
                              : [...prev, gid]
                          )
                        }
                        className={`px-2.5 py-1.5 rounded-lg border font-medium ${
                          active
                            ? 'bg-[var(--info-soft)] border-[var(--info)] text-[var(--info)]'
                            : 'btn-ghost'
                        }`}
                      >
                        {MUSCLE_GROUPS[gid].nameZh}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-[11px] text-[var(--text-muted)]">
                會自動依據你在「設定」中勾選的可用器材與年資等級篩選最佳動作與組數。
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateRoutine}
              className="w-full py-2.5 rounded-xl btn-accent text-sm"
            >
              立即生成並開啟課表
            </button>
          </div>
        </div>
      )}

      {/* Exercise Picker Modal */}
      {pickerDayId && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="surface-card w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="搜尋要加入的動作（中／英文）..."
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] pl-9 pr-3 py-2 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setPickerDayId(null);
                  setPickerSearch('');
                }}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 overflow-y-auto space-y-2">
              {pickerFiltered.slice(0, 60).map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => handleAddExerciseToDay(ex)}
                  className="w-full text-left elevated-panel p-3 hover:border-[var(--accent)] flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ExerciseThumbnail exercise={ex} size="sm" />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{ex.nameZh}</div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {ex.nameEn} · {EQUIPMENT_LABELS[ex.equipment].split(' ')[0]}
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg btn-accent text-xs shrink-0">
                    加入
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
