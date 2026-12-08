import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  CopyCheck,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { SET_TYPE_LABELS } from '../data/exercises';
import { MUSCLE_GROUPS, MUSCLE_GROUP_ORDER } from '../data/muscles';
import { db } from '../db/database';
import {
  Exercise,
  LoggedExercise,
  LoggedSet,
  MuscleGroupId,
  SetType,
  UserProfile,
  WorkoutLog,
} from '../types';
import {
  fromInputWeight,
  getPreviousExercisePerformance,
  toDisplayWeight,
} from '../utils/metrics';
import {
  buildPastWorkoutLog,
  combineLocalDateTime,
  toLocalDateTimeParts,
} from '../utils/session';
import { ExerciseThumbnail } from './ExerciseThumbnail';
import { NumericCellInput } from './NumericCellInput';

interface PastWorkoutModalProps {
  allExercises: Exercise[];
  allExercisesMap: Record<string, Exercise>;
  workoutLogs: WorkoutLog[];
  profile: UserProfile;
  onSaved: (log: WorkoutLog) => void;
  onClose: () => void;
}

const SET_TYPE_CYCLE: SetType[] = [
  'working',
  'warmup',
  'dropset',
  'superset',
  'failure',
];

const QUICK_FOCUS_OPTIONS: Array<{
  label: string;
  group: MuscleGroupId | 'all';
  title: string;
}> = [
  { label: '練背', group: 'back', title: '背部訓練（補登）' },
  { label: '練胸', group: 'chest', title: '胸部訓練（補登）' },
  { label: '練肩', group: 'shoulders', title: '肩部訓練（補登）' },
  { label: '練腿臀', group: 'legs', title: '腿臀訓練（補登）' },
  { label: '練手臂', group: 'arms', title: '手臂訓練（補登）' },
  { label: '核心/全身', group: 'all', title: '自主訓練（補登）' },
];

export const PastWorkoutModal: React.FC<PastWorkoutModalProps> = ({
  allExercises,
  allExercisesMap,
  workoutLogs,
  profile,
  onSaved,
  onClose,
}) => {
  // Default to yesterday 20:00 local time
  const defaultYesterday = useMemo(() => {
    const d = new Date(Date.now() - 24 * 3600 * 1000);
    return {
      date: toLocalDateTimeParts(d.getTime()).date,
      time: '20:00',
    };
  }, []);

  const [quickDay, setQuickDay] = useState<'yesterday' | 'two_days' | 'earlier_today' | 'custom'>('yesterday');
  const [dateStr, setDateStr] = useState(defaultYesterday.date);
  const [timeStr, setTimeStr] = useState(defaultYesterday.time);
  const [durationMin, setDurationMin] = useState(60);
  const [dayName, setDayName] = useState('背部訓練（補登）');
  const [notes, setNotes] = useState('');

  // Exercise picker & logged items
  const [filterGroup, setFilterGroup] = useState<MuscleGroupId | 'all'>('back');
  const [searchQuery, setSearchQuery] = useState('');
  const [loggedExercises, setLoggedExercises] = useState<LoggedExercise[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const applyQuickDay = (preset: 'yesterday' | 'two_days' | 'earlier_today') => {
    setQuickDay(preset);
    const now = Date.now();
    if (preset === 'yesterday') {
      const parts = toLocalDateTimeParts(now - 24 * 3600 * 1000);
      setDateStr(parts.date);
      setTimeStr('20:00');
    } else if (preset === 'two_days') {
      const parts = toLocalDateTimeParts(now - 48 * 3600 * 1000);
      setDateStr(parts.date);
      setTimeStr('20:00');
    } else {
      const target = now - 2 * 3600 * 1000;
      const parts = toLocalDateTimeParts(target);
      setDateStr(parts.date);
      setTimeStr(parts.time);
    }
  };

  const startedAtMs = useMemo(
    () => combineLocalDateTime(dateStr, timeStr),
    [dateStr, timeStr]
  );
  const endedAtMs = startedAtMs + Math.max(1, durationMin) * 60 * 1000;
  const nowMs = Date.now();
  const isFutureTime = endedAtMs > nowMs;
  const hoursAgo = Math.max(0, Math.round((nowMs - endedAtMs) / (3600 * 1000)));

  const filteredPickerExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (filterGroup !== 'all' && ex.groupId !== filterGroup) return false;
      if (!q) return true;
      return `${ex.nameZh} ${ex.nameEn} ${(ex.aliases ?? []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [allExercises, filterGroup, searchQuery]);

  const handleAddExercise = (ex: Exercise) => {
    setErrorMsg(null);
    const prev = getPreviousExercisePerformance(workoutLogs, ex.id);
    const prevWorking = prev?.exercise.sets.filter(
      (s) => s.completed && s.setType !== 'warmup'
    );
    const now = Date.now();
    const sets: LoggedSet[] = Array.from({ length: 3 }).map((_, i) => {
      const refSet = prevWorking?.[i] ?? prevWorking?.[prevWorking.length - 1];
      return {
        id: `pset_${now}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        setType: 'working',
        weightKg: refSet?.weightKg ?? 0,
        reps: refSet?.reps ?? 10,
        rir: 2,
        completed: true,
        completedAt: endedAtMs,
      };
    });

    setLoggedExercises((prevList) => [
      ...prevList,
      {
        id: `plex_past_${now}_${Math.random().toString(36).slice(2, 6)}`,
        exerciseId: ex.id,
        sets,
      },
    ]);
  };

  const handlePatchSet = (
    lexId: string,
    setId: string,
    patch: Partial<LoggedSet>
  ) => {
    setLoggedExercises((prev) =>
      prev.map((ex) =>
        ex.id !== lexId
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
            }
      )
    );
  };

  const handleCopyFirstSetToAll = (lexId: string) => {
    setLoggedExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== lexId || ex.sets.length === 0) return ex;
        const first = ex.sets[0];
        return {
          ...ex,
          sets: ex.sets.map((s, idx) =>
            idx === 0
              ? s
              : {
                  ...s,
                  weightKg: first.weightKg,
                  reps: first.reps,
                }
          ),
        };
      })
    );
  };

  const handleAddSet = (lexId: string) => {
    setLoggedExercises((prev) =>
      prev.map((ex) => {
        if (ex.id !== lexId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: `pset_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              setType: last?.setType === 'warmup' ? 'working' : last?.setType ?? 'working',
              weightKg: last?.weightKg ?? 0,
              reps: last?.reps ?? 10,
              rir: 2,
              completed: true,
              completedAt: endedAtMs,
            },
          ],
        };
      })
    );
  };

  const handleDeleteSet = (lexId: string, setId: string) => {
    setLoggedExercises((prev) =>
      prev.map((ex) =>
        ex.id !== lexId || ex.sets.length <= 1
          ? ex
          : { ...ex, sets: ex.sets.filter((s) => s.id !== setId) }
      )
    );
  };

  const handleSave = async () => {
    setErrorMsg(null);
    if (loggedExercises.length === 0) {
      setErrorMsg('請先從下方挑選並加入至少 1 個已訓練動作！');
      return;
    }

    const safeEnd = Math.min(endedAtMs, Date.now());
    const durationMs = Math.max(60_000, durationMin * 60_000);
    const safeStart = Math.min(startedAtMs, safeEnd - durationMs);

    const finalizedExercises: LoggedExercise[] = loggedExercises.map((ex) => ({
      ...ex,
      sets: ex.sets.map((s) => ({
        ...s,
        completed: true,
        completedAt: safeEnd,
      })),
    }));

    const log = buildPastWorkoutLog({
      dayName,
      startedAt: safeStart,
      durationMin,
      exercises: finalizedExercises,
      notes,
    });

    await db.workoutLogs.put(log);
    onSaved(log);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="surface-card w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl max-h-[93vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 bg-[var(--bg-surface)]">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-[var(--accent)]" />
            <div>
              <h2 className="font-bold text-base sm:text-lg leading-tight">
                補登過往訓練紀錄（同步更新恢復熱圖）
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                昨天或前幾天自己練完沒開 App？30 秒補記動作與組數，立即反映肌群疲勞恢復％
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            aria-label="關閉"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-4 text-xs flex-1">
          {/* Date, Time & Focus */}
          <div className="elevated-panel p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm">1. 選擇訓練時間與課表名稱</span>
              <div className="flex gap-1.5">
                {(
                  [
                    ['yesterday', '昨天'],
                    ['two_days', '前天'],
                    ['earlier_today', '今天稍早'],
                  ] as const
                ).map(([key, lbl]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyQuickDay(key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                      quickDay === key
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-transparent'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                  訓練日期
                </label>
                <input
                  type="date"
                  value={dateStr}
                  onChange={(e) => {
                    setQuickDay('custom');
                    setDateStr(e.target.value);
                  }}
                  className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                  開始時間
                </label>
                <input
                  type="time"
                  value={timeStr}
                  onChange={(e) => {
                    setQuickDay('custom');
                    setTimeStr(e.target.value);
                  }}
                  className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num text-xs"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                  訓練時長 (分鐘)
                </label>
                <div className="flex items-center gap-1">
                  <NumericCellInput
                    mode="integer"
                    value={durationMin}
                    min={10}
                    max={240}
                    onCommit={(v) => setDurationMin(v ?? 60)}
                    className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num text-xs text-center"
                  />
                  {[45, 60, 75].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDurationMin(m)}
                      className={`px-2 py-1.5 rounded-lg text-[10px] font-mono-num border shrink-0 ${
                        durationMin === m
                          ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between">
              <span className={isFutureTime ? 'text-[var(--warn)] font-semibold' : 'text-[var(--ok)]'}>
                {isFutureTime
                  ? '⚠️ 所選結束時間晚於目前時刻，儲存時會自動對齊目前時間。'
                  : `✓ 結束距今約 ${hoursAgo} 小時 · 儲存後立即重算所有 27 個細部肌群恢復％`}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_FOCUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setFilterGroup(opt.group);
                      setDayName(opt.title);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                      filterGroup === opt.group
                        ? 'bg-[var(--info-soft)] border-[var(--info)] text-[var(--info)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={dayName}
                onChange={(e) => setDayName(e.target.value)}
                placeholder="課表日名稱（例：背部＋二頭訓練）"
                className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold"
              />
            </div>
          </div>

          {/* Selected / Logged Exercises */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm">
                2. 已加入動作明細（{loggedExercises.length} 個動作）
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                忘記重量可保留 0，仍會完整計算恢復熱圖與組數！
              </span>
            </div>

            {loggedExercises.length > 0 && (
              <div className="space-y-2.5">
                {loggedExercises.map((lex) => {
                  const def = allExercisesMap[lex.exerciseId];
                  if (!def) return null;
                  return (
                    <div
                      key={lex.id}
                      className="surface-card p-3 space-y-2.5 border border-[var(--border-strong)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ExerciseThumbnail exercise={def} size="sm" />
                          <div className="min-w-0">
                            <div className="font-bold text-sm truncate">
                              {def.nameZh}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)] truncate">
                              {def.nameEn}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {lex.sets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleCopyFirstSetToAll(lex.id)}
                              className="px-2 py-1 rounded-lg btn-ghost text-[11px] inline-flex items-center gap-1"
                              title="把第 1 組重量與次數直接套用到其餘各組"
                            >
                              <CopyCheck className="w-3 h-3 text-[var(--accent)]" />
                              <span>第1組套用全部</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setLoggedExercises((prev) =>
                                prev.filter((x) => x.id !== lex.id)
                              )
                            }
                            className="p-1.5 rounded-lg btn-ghost text-[var(--danger)]"
                            title="移除動作"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="grid grid-cols-12 gap-1.5 text-[10px] text-[var(--text-muted)] px-1">
                          <div className="col-span-3">組別</div>
                          <div className="col-span-5 text-center">
                            重量 ({profile.weightUnit})
                          </div>
                          <div className="col-span-4 text-center">次數</div>
                        </div>

                        {lex.sets.map((s, idx) => {
                          const badge = SET_TYPE_LABELS[s.setType];
                          const dispW = toDisplayWeight(s.weightKg, profile.weightUnit);
                          const nextType =
                            SET_TYPE_CYCLE[
                              (SET_TYPE_CYCLE.indexOf(s.setType) + 1) %
                                SET_TYPE_CYCLE.length
                            ];

                          return (
                            <div
                              key={s.id}
                              className="grid grid-cols-12 gap-1.5 items-center p-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                            >
                              <div className="col-span-3 flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePatchSet(lex.id, s.id, { setType: nextType })
                                  }
                                  className={`px-1.5 py-1 rounded border text-[11px] font-bold ${badge.badgeClass}`}
                                >
                                  {s.setType === 'working' ? `#${idx + 1}` : badge.short}
                                </button>
                                {lex.sets.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSet(lex.id, s.id)}
                                    className="text-[var(--text-muted)] hover:text-[var(--danger)] p-0.5"
                                    title="刪除此組"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                )}
                              </div>

                              <div className="col-span-5">
                                <NumericCellInput
                                  mode="decimal"
                                  value={dispW}
                                  min={0}
                                  max={1000}
                                  placeholder="0"
                                  ariaLabel={`${def.nameZh} 補登第 ${idx + 1} 組重量`}
                                  onCommit={(val) =>
                                    handlePatchSet(lex.id, s.id, {
                                      weightKg: fromInputWeight(
                                        val ?? 0,
                                        profile.weightUnit
                                      ),
                                    })
                                  }
                                  className="w-full h-8 text-center font-mono-num text-xs font-bold rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                                />
                              </div>

                              <div className="col-span-4">
                                <NumericCellInput
                                  mode="integer"
                                  value={s.reps}
                                  min={1}
                                  max={200}
                                  placeholder="10"
                                  ariaLabel={`${def.nameZh} 補登第 ${idx + 1} 組次數`}
                                  onCommit={(val) =>
                                    handlePatchSet(lex.id, s.id, { reps: val ?? 10 })
                                  }
                                  className="w-full h-8 text-center font-mono-num text-xs font-bold rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleAddSet(lex.id)}
                        className="px-2.5 py-1 rounded-lg btn-ghost text-[11px] inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        <span>加一組</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Inline Exercise Picker */}
          <div className="elevated-panel p-3.5 space-y-2.5">
            <div className="font-bold text-sm flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[var(--accent)]" />
              <span>3. 勾選／搜尋昨天做過的動作</span>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜尋動作（如：引體 / 下拉 / 划船 / 槓鈴...）"
                className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] pl-9 pr-3 py-2 text-xs"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setFilterGroup('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 ${
                  filterGroup === 'all'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'btn-ghost'
                }`}
              >
                全部
              </button>
              {MUSCLE_GROUP_ORDER.map((gid) => (
                <button
                  key={gid}
                  type="button"
                  onClick={() => setFilterGroup(gid)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 ${
                    filterGroup === gid
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'btn-ghost'
                  }`}
                >
                  {MUSCLE_GROUPS[gid].nameZh}
                </button>
              ))}
            </div>

            <div className="max-h-56 overflow-y-auto space-y-1.5 pr-0.5">
              {filteredPickerExercises.slice(0, 45).map((ex) => {
                const count = loggedExercises.filter(
                  (x) => x.exerciseId === ex.id
                ).length;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => handleAddExercise(ex)}
                    className="w-full text-left bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] rounded-xl p-2.5 flex items-center justify-between gap-2.5 transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ExerciseThumbnail exercise={ex} size="sm" />
                      <div className="min-w-0">
                        <div className="font-semibold text-xs truncate">
                          {ex.nameZh}
                        </div>
                        <div className="text-[10px] text-[var(--text-secondary)] truncate">
                          {ex.nameEn}
                        </div>
                      </div>
                    </div>
                    {count > 0 ? (
                      <span className="px-2 py-1 rounded-lg bg-[var(--ok-soft)] text-[var(--ok)] text-[11px] font-bold inline-flex items-center gap-1 shrink-0">
                        <Check className="w-3 h-3" />
                        <span>已加 {count}</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg btn-accent text-[11px] shrink-0">
                        ＋加入
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-[var(--text-secondary)] block">
              訓練備註（選填）
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="例：昨天自己練的背部課表，手感很好"
              className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 text-xs"
            />
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/40 text-[var(--danger)] px-3 py-2 text-xs">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-2.5 rounded-xl btn-accent text-sm font-bold"
          >
            儲存補登紀錄並更新恢復熱圖
          </button>
        </div>
      </div>
    </div>
  );
};
