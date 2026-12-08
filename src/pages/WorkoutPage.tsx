import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Info,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ExerciseDemoVisual } from '../components/ExerciseDemoVisual';
import { ExerciseThumbnail } from '../components/ExerciseThumbnail';
import { PlateCalculatorModal } from '../components/PlateCalculatorModal';
import { SubstituteModal } from '../components/SubstituteModal';
import { WorkoutSummaryModal } from '../components/WorkoutSummaryModal';
import { SET_TYPE_LABELS } from '../data/exercises';
import { db } from '../db/database';
import {
  getRecommendedPrescription,
  suggestNextTarget,
} from '../engine/prescription';
import {
  ActiveSession,
  Exercise,
  ExerciseOverride,
  LoggedExercise,
  LoggedSet,
  Routine,
  RoutineDay,
  SetType,
  UserProfile,
  WorkoutLog,
} from '../types';
import {
  computeWorkoutTotals,
  estimate1RM,
  formatDuration,
  formatWeight,
  fromInputWeight,
  getPreviousExercisePerformance,
  toDisplayWeight,
} from '../utils/metrics';

interface WorkoutPageProps {
  activeSession: ActiveSession | null;
  routines: Routine[];
  workoutLogs: WorkoutLog[];
  allExercises: Exercise[];
  allExercisesMap: Record<string, Exercise>;
  overridesMap: Record<string, ExerciseOverride>;
  profile: UserProfile;
  onStartRestTimer: (seconds: number) => void;
  onStopRestTimer: () => void;
}

const SET_TYPE_CYCLE: SetType[] = [
  'working',
  'warmup',
  'dropset',
  'superset',
  'rest_pause',
  'failure',
];

export const WorkoutPage: React.FC<WorkoutPageProps> = ({
  activeSession,
  routines,
  workoutLogs,
  allExercises,
  allExercisesMap,
  overridesMap,
  profile,
  onStartRestTimer,
  onStopRestTimer,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [expandedGuideExId, setExpandedGuideExId] = useState<string | null>(null);
  const [plateCalcWeight, setPlateCalcWeight] = useState<number | null>(null);
  const [subTarget, setSubTarget] = useState<{
    loggedExId: string;
    exercise: Exercise;
  } | null>(null);
  const [addExerciseOpen, setAddExerciseOpen] = useState(false);
  const [addSearch, setAddSearch] = useState('');
  const [summaryModal, setSummaryModal] = useState<{
    log: WorkoutLog;
    newPrNames: string[];
  } | null>(null);

  useEffect(() => {
    if (!activeSession) {
      setElapsedSec(0);
      return;
    }
    const tick = () =>
      setElapsedSec(Math.max(0, Math.floor((Date.now() - activeSession.startedAt) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeSession]);

  const startFromDay = async (routine: Routine, day: RoutineDay) => {
    const loggedExercises: LoggedExercise[] = day.exercises.map((item) => {
      const prev = getPreviousExercisePerformance(workoutLogs, item.exerciseId);
      const prevWorking = prev?.exercise.sets.filter(
        (s) => s.completed && s.setType !== 'warmup'
      );
      const sets: LoggedSet[] = Array.from({ length: item.sets }).map((_, i) => {
        const refSet = prevWorking?.[i] ?? prevWorking?.[prevWorking.length - 1];
        return {
          id: `set_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${i}`,
          setType: item.defaultSetType,
          weightKg: refSet?.weightKg ?? 0,
          reps: refSet?.reps ?? item.repMin,
          rir: item.targetRir,
          completed: false,
        };
      });

      return {
        id: `lex_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        exerciseId: item.exerciseId,
        supersetGroup: item.supersetGroup,
        note: item.note,
        sets,
      };
    });

    await db.activeSession.put({
      id: 'current',
      routineId: routine.id,
      routineName: routine.name,
      dayId: day.id,
      dayName: day.name,
      startedAt: Date.now(),
      exercises: loggedExercises,
    });
  };

  const startBlankSession = async () => {
    await db.activeSession.put({
      id: 'current',
      routineName: '自由訓練',
      dayName: `自由重訓 · ${new Date().toLocaleDateString('zh-TW')}`,
      startedAt: Date.now(),
      exercises: [],
    });
  };

  const updateSession = async (next: ActiveSession) => {
    await db.activeSession.put(next);
  };

  const handleSetPatch = async (
    loggedExId: string,
    setId: string,
    patch: Partial<LoggedSet>
  ) => {
    if (!activeSession) return;
    let triggerRestForExId: string | null = null;

    const nextExercises = activeSession.exercises.map((ex) => {
      if (ex.id !== loggedExId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) => {
          if (s.id !== setId) return s;
          const nextCompleted = patch.completed ?? s.completed;
          if (!s.completed && nextCompleted) {
            triggerRestForExId = ex.exerciseId;
          }
          return {
            ...s,
            ...patch,
            completedAt: nextCompleted ? Date.now() : undefined,
          };
        }),
      };
    });

    await updateSession({ ...activeSession, exercises: nextExercises });

    if (triggerRestForExId) {
      const def = allExercisesMap[triggerRestForExId];
      const restSec = def?.isCompound
        ? profile.defaultCompoundRestSec
        : profile.defaultIsolationRestSec;
      onStartRestTimer(restSec);
    }
  };

  const handleAddSet = async (loggedExId: string) => {
    if (!activeSession) return;
    const nextExercises = activeSession.exercises.map((ex) => {
      if (ex.id !== loggedExId) return ex;
      const last = ex.sets[ex.sets.length - 1];
      const nextSet: LoggedSet = {
        id: `set_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        setType: last?.setType === 'warmup' ? 'working' : last?.setType ?? 'working',
        weightKg: last?.weightKg ?? 0,
        reps: last?.reps ?? 10,
        rir: last?.rir ?? 1,
        completed: false,
      };
      return { ...ex, sets: [...ex.sets, nextSet] };
    });
    await updateSession({ ...activeSession, exercises: nextExercises });
  };

  const handleDeleteSet = async (loggedExId: string, setId: string) => {
    if (!activeSession) return;
    const nextExercises = activeSession.exercises.map((ex) =>
      ex.id !== loggedExId
        ? ex
        : { ...ex, sets: ex.sets.filter((s) => s.id !== setId) }
    );
    await updateSession({ ...activeSession, exercises: nextExercises });
  };

  const handleAddExercise = async (ex: Exercise) => {
    if (!activeSession) return;
    const prev = getPreviousExercisePerformance(workoutLogs, ex.id);
    const rx = getRecommendedPrescription(ex, profile);
    const prevWorking = prev?.exercise.sets.filter(
      (s) => s.completed && s.setType !== 'warmup'
    );
    const sets: LoggedSet[] = Array.from({ length: rx.setsMin }).map((_, i) => {
      const refSet = prevWorking?.[i] ?? prevWorking?.[prevWorking.length - 1];
      return {
        id: `set_${Date.now()}_${i}`,
        setType: 'working',
        weightKg: refSet?.weightKg ?? 0,
        reps: refSet?.reps ?? rx.repMin,
        rir: rx.rirMin,
        completed: false,
      };
    });

    await updateSession({
      ...activeSession,
      exercises: [
        ...activeSession.exercises,
        {
          id: `lex_${Date.now()}`,
          exerciseId: ex.id,
          sets,
        },
      ],
    });
    setAddExerciseOpen(false);
    setAddSearch('');
  };

  const handleFinishWorkout = async () => {
    if (!activeSession) return;
    onStopRestTimer();

    const endedAt = Date.now();
    const durationSec = Math.max(60, Math.round((endedAt - activeSession.startedAt) / 1000));
    const totals = computeWorkoutTotals(activeSession.exercises);

    // Check PRs (Estimated 1RM > historical max)
    const newPrNames: string[] = [];
    for (const loggedEx of activeSession.exercises) {
      const valid = loggedEx.sets.filter(
        (s) => s.completed && s.setType !== 'warmup' && s.weightKg > 0 && s.reps > 0
      );
      if (valid.length === 0) continue;
      const sessionBest1Rm = Math.max(...valid.map((s) => estimate1RM(s.weightKg, s.reps)));
      let historicalBest = 0;
      for (const oldLog of workoutLogs) {
        const oldEx = oldLog.exercises.find((e) => e.exerciseId === loggedEx.exerciseId);
        if (!oldEx) continue;
        for (const os of oldEx.sets) {
          if (os.completed && os.setType !== 'warmup') {
            historicalBest = Math.max(historicalBest, estimate1RM(os.weightKg, os.reps));
          }
        }
      }
      if (sessionBest1Rm > historicalBest && historicalBest > 0) {
        const def = allExercisesMap[loggedEx.exerciseId];
        if (def) newPrNames.push(def.nameZh);
      }
    }

    const log: WorkoutLog = {
      id: `log_${endedAt}`,
      routineId: activeSession.routineId,
      routineName: activeSession.routineName,
      dayId: activeSession.dayId,
      dayName: activeSession.dayName,
      startedAt: activeSession.startedAt,
      endedAt,
      durationSec,
      totalVolumeKg: totals.totalVolumeKg,
      totalWorkingSets: totals.totalWorkingSets,
      exercises: activeSession.exercises,
      notes: activeSession.notes,
    };

    await db.workoutLogs.put(log);
    await db.activeSession.delete('current');
    setSummaryModal({ log, newPrNames });
  };

  const handleCancelWorkout = async () => {
    onStopRestTimer();
    await db.activeSession.delete('current');
  };

  const addPickerList = useMemo(() => {
    const q = addSearch.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (!q) return true;
      return `${ex.nameZh} ${ex.nameEn} ${(ex.aliases ?? []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [allExercises, addSearch]);

  // === Idle / Launch Screen ===
  if (!activeSession) {
    const recentLogs = [...workoutLogs]
      .sort((a, b) => b.startedAt - a.startedAt)
      .slice(0, 5);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              開始今日重訓紀錄
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              自動帶入上次重量與漸進目標、一鍵展開姿勢修正卡、完訓自動計 PR 與支援 Apple Watch 同步
            </p>
          </div>
          <button
            type="button"
            onClick={startBlankSession}
            className="px-4 py-2.5 rounded-xl btn-accent text-xs inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>空白自由訓練</span>
          </button>
        </div>

        {/* Routines Quick Launch */}
        <div className="space-y-3">
          {routines.map((routine) => (
            <div key={routine.id} className="surface-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-sm">{routine.name}</h2>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    每週 {routine.days.length} 天
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {routine.days.map((day) => (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => startFromDay(routine, day)}
                    className="elevated-panel p-3 text-left hover:border-[var(--accent)] transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-xs truncate">{day.name}</div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                        {day.exercises.length} 個動作 · {day.focusZh}
                      </div>
                    </div>
                    <span className="w-8 h-8 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
                      <Play className="w-4 h-4 fill-current" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Recent History */}
        {recentLogs.length > 0 && (
          <div className="surface-card p-4 space-y-3">
            <h2 className="font-bold text-sm">最近訓練歷史</h2>
            <div className="space-y-2">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="elevated-panel p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold">{log.dayName}</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      {new Date(log.startedAt).toLocaleString('zh-TW')} · {formatDuration(log.durationSec)}
                    </div>
                  </div>
                  <div className="font-mono-num text-right">
                    <div className="font-bold">{log.totalWorkingSets} 正式組</div>
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      總容量 {formatWeight(log.totalVolumeKg, profile.weightUnit)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {summaryModal && (
          <WorkoutSummaryModal
            log={summaryModal.log}
            newPrNames={summaryModal.newPrNames}
            profile={profile}
            onClose={() => setSummaryModal(null)}
          />
        )}
      </div>
    );
  }

  // === Active Workout Session ===
  const liveTotals = computeWorkoutTotals(activeSession.exercises);
  const weightStep = profile.weightUnit === 'kg' ? 2.5 : 5;

  return (
    <div className="space-y-4 pb-16">
      {/* Live Session Sticky Top Bar */}
      <div className="surface-card p-3.5 sticky top-14 sm:top-2 z-20 shadow-lg flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-xs text-[var(--accent)] font-semibold truncate">
            訓練進行中 · {activeSession.dayName}
          </div>
          <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)] font-mono-num mt-0.5">
            <span>⏱ {formatDuration(elapsedSec)}</span>
            <span>✅ {liveTotals.totalWorkingSets} 組</span>
            <span>🏋️ {formatWeight(liveTotals.totalVolumeKg, profile.weightUnit)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlateCalcWeight(profile.weightUnit === 'kg' ? 60 : 135)}
            className="p-2 rounded-xl btn-ghost text-xs"
            title="槓片計算器"
          >
            <Calculator className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleCancelWorkout}
            className="px-3 py-2 rounded-xl btn-ghost text-xs text-[var(--danger)]"
          >
            放棄
          </button>
          <button
            type="button"
            onClick={handleFinishWorkout}
            className="px-4 py-2 rounded-xl btn-accent text-xs font-bold"
          >
            完成訓練
          </button>
        </div>
      </div>

      {/* Logged Exercise Cards */}
      {activeSession.exercises.length === 0 ? (
        <div className="surface-card p-8 text-center space-y-3">
          <Dumbbell className="w-8 h-8 text-[var(--accent)] mx-auto" />
          <p className="text-sm text-[var(--text-secondary)]">
            目前尚未加入動作，點擊下方按鈕新增今日第一個訓練動作！
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {activeSession.exercises.map((lex) => {
            const ex = allExercisesMap[lex.exerciseId];
            if (!ex) return null;
            const ov = overridesMap[ex.id];
            const prev = getPreviousExercisePerformance(workoutLogs, ex.id);
            const rx = getRecommendedPrescription(ex, profile);
            const prog = suggestNextTarget(
              ex,
              prev?.exercise,
              rx.repMin,
              rx.repMax,
              profile.weightUnit
            );
            const isGuideOpen = expandedGuideExId === lex.id;

            return (
              <div key={lex.id} className="surface-card p-3.5 space-y-3">
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <ExerciseThumbnail exercise={ex} size="sm" />
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-base truncate">{ex.nameZh}</h3>
                        {lex.supersetGroup && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--ok-soft)] text-[var(--ok)] text-[10px] font-bold">
                            超級組 {lex.supersetGroup}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">{ex.nameEn}</div>
                      {(ov?.seatSetting || ov?.gripSetting || lex.note) && (
                        <div className="text-[11px] text-[var(--info)] pt-0.5">
                          📌 {[ov?.seatSetting, ov?.gripSetting, lex.note].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedGuideExId(isGuideOpen ? null : lex.id)}
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border ${
                        isGuideOpen
                          ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                          : 'btn-ghost'
                      }`}
                    >
                      <Info className="w-3.5 h-3.5" />
                      <span>姿勢與錯誤</span>
                      {isGuideOpen ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSubTarget({ loggedExId: lex.id, exercise: ex })}
                      className="p-1.5 rounded-lg btn-ghost"
                      title="器材被佔用？一鍵替換"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        await updateSession({
                          ...activeSession,
                          exercises: activeSession.exercises.filter((x) => x.id !== lex.id),
                        });
                      }}
                      className="p-1.5 rounded-lg btn-ghost text-[var(--danger)]"
                      title="移除此動作"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Double Progression Smart Hint */}
                <div className="rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/25 px-3 py-2 text-[11px] flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-[var(--accent)]">{prog.headlineZh}：</span>
                    <span className="text-[var(--text-secondary)]">{prog.detailZh}</span>
                  </div>
                </div>

                {/* Expandable In-Gym Form & Common Error Card */}
                {isGuideOpen && (
                  <div className="pt-1 border-t border-[var(--border-subtle)]">
                    <ExerciseDemoVisual exercise={ex} compact />
                  </div>
                )}

                {/* Sets Table */}
                <div className="space-y-1.5">
                  <div className="grid grid-cols-12 gap-1.5 text-[10px] text-[var(--text-muted)] px-1">
                    <div className="col-span-2">組別</div>
                    <div className="col-span-4 text-center">重量 ({profile.weightUnit})</div>
                    <div className="col-span-3 text-center">次數</div>
                    <div className="col-span-1 text-center">RIR</div>
                    <div className="col-span-2 text-right">完成</div>
                  </div>

                  {lex.sets.map((s, idx) => {
                    const badge = SET_TYPE_LABELS[s.setType];
                    const dispW = toDisplayWeight(s.weightKg, profile.weightUnit);
                    const nextType =
                      SET_TYPE_CYCLE[
                        (SET_TYPE_CYCLE.indexOf(s.setType) + 1) % SET_TYPE_CYCLE.length
                      ];

                    return (
                      <div
                        key={s.id}
                        className={`grid grid-cols-12 gap-1.5 items-center p-1.5 rounded-xl border transition ${
                          s.completed
                            ? 'bg-[var(--ok-soft)] border-[var(--ok)]/40'
                            : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
                        }`}
                      >
                        {/* Set Index / Type toggle */}
                        <div className="col-span-2 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleSetPatch(lex.id, s.id, { setType: nextType })
                            }
                            className={`px-1.5 py-1 rounded border text-[11px] font-bold ${badge.badgeClass}`}
                            title="點擊切換組別（正式／暖身／遞減／超級／力竭）"
                          >
                            {s.setType === 'working' ? idx + 1 : badge.short}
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

                        {/* Weight Input with quick +/- & plate calc */}
                        <div className="col-span-4 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleSetPatch(lex.id, s.id, {
                                weightKg: fromInputWeight(
                                  Math.max(0, dispW - weightStep),
                                  profile.weightUnit
                                ),
                              })
                            }
                            className="w-6 h-8 rounded bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)] shrink-0"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            step="0.5"
                            value={dispW || ''}
                            placeholder="0"
                            onChange={(e) =>
                              handleSetPatch(lex.id, s.id, {
                                weightKg: fromInputWeight(
                                  Number(e.target.value),
                                  profile.weightUnit
                                ),
                              })
                            }
                            className="w-full h-8 text-center font-mono-num text-sm font-bold rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleSetPatch(lex.id, s.id, {
                                weightKg: fromInputWeight(
                                  dispW + weightStep,
                                  profile.weightUnit
                                ),
                              })
                            }
                            className="w-6 h-8 rounded bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)] shrink-0"
                          >
                            +
                          </button>
                        </div>

                        {/* Reps Input */}
                        <div className="col-span-3 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleSetPatch(lex.id, s.id, {
                                reps: Math.max(0, s.reps - 1),
                              })
                            }
                            className="w-5 h-8 rounded bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)] shrink-0"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            value={s.reps || ''}
                            placeholder="0"
                            onChange={(e) =>
                              handleSetPatch(lex.id, s.id, {
                                reps: Math.max(0, Number(e.target.value)),
                              })
                            }
                            className="w-full h-8 text-center font-mono-num text-sm font-bold rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleSetPatch(lex.id, s.id, { reps: s.reps + 1 })
                            }
                            className="w-5 h-8 rounded bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)] shrink-0"
                          >
                            +
                          </button>
                        </div>

                        {/* RIR */}
                        <div className="col-span-1 flex justify-center">
                          <input
                            type="number"
                            min={0}
                            max={6}
                            value={s.rir ?? ''}
                            placeholder="1"
                            onChange={(e) =>
                              handleSetPatch(lex.id, s.id, {
                                rir:
                                  e.target.value === ''
                                    ? undefined
                                    : Math.max(0, Number(e.target.value)),
                              })
                            }
                            className="w-full h-8 text-center font-mono-num text-xs rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                          />
                        </div>

                        {/* Complete Set */}
                        <div className="col-span-2 flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleSetPatch(lex.id, s.id, { completed: !s.completed })
                            }
                            className={`h-8 w-full rounded-lg flex items-center justify-center font-bold transition ${
                              s.completed
                                ? 'bg-[var(--ok)] text-black'
                                : 'bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
                            }`}
                            aria-label="標記完成此組"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add set + Plate Calc footer */}
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => handleAddSet(lex.id)}
                    className="px-3 py-1.5 rounded-lg btn-ghost text-xs inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>加一組</span>
                  </button>
                  {ex.equipment === 'barbell' && (
                    <button
                      type="button"
                      onClick={() => {
                        const firstW = lex.sets[0]?.weightKg ?? 60;
                        setPlateCalcWeight(
                          toDisplayWeight(firstW > 0 ? firstW : 60, profile.weightUnit)
                        );
                      }}
                      className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] inline-flex items-center gap-1"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>算槓片</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Exercise Button */}
      <button
        type="button"
        onClick={() => setAddExerciseOpen(true)}
        className="w-full py-3 rounded-xl btn-ghost text-sm font-semibold flex items-center justify-center gap-2 border-dashed"
      >
        <Plus className="w-4 h-4 text-[var(--accent)]" />
        <span>臨時新增動作到今日訓練</span>
      </button>

      {/* Modals */}
      {plateCalcWeight !== null && (
        <PlateCalculatorModal
          initialWeight={plateCalcWeight}
          unit={profile.weightUnit}
          onClose={() => setPlateCalcWeight(null)}
        />
      )}

      {subTarget && (
        <SubstituteModal
          sourceExercise={subTarget.exercise}
          allExercises={allExercises}
          availableEquipment={profile.availableEquipment}
          onSelectSubstitute={async (sub) => {
            const nextExercises = activeSession.exercises.map((x) =>
              x.id === subTarget.loggedExId ? { ...x, exerciseId: sub.id } : x
            );
            await updateSession({ ...activeSession, exercises: nextExercises });
            setSubTarget(null);
          }}
          onClose={() => setSubTarget(null)}
        />
      )}

      {addExerciseOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="surface-card w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[var(--border-subtle)] flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={addSearch}
                  onChange={(e) => setAddSearch(e.target.value)}
                  placeholder="搜尋要新增的動作..."
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] pl-9 pr-3 py-2 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => setAddExerciseOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 overflow-y-auto space-y-2">
              {addPickerList.slice(0, 60).map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => handleAddExercise(ex)}
                  className="w-full text-left elevated-panel p-3 hover:border-[var(--accent)] flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ExerciseThumbnail exercise={ex} size="sm" />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{ex.nameZh}</div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">{ex.nameEn}</div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg btn-accent text-xs shrink-0">加入</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
