import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Calculator,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Flame,
  Info,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CardioLogModal } from '../components/CardioLogModal';
import { ExerciseDemoVisual } from '../components/ExerciseDemoVisual';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { ExerciseThumbnail } from '../components/ExerciseThumbnail';
import { NumericCellInput } from '../components/NumericCellInput';
import { PastWorkoutModal } from '../components/PastWorkoutModal';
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
  AppTab,
  Exercise,
  ExerciseOverride,
  LoggedSet,
  Routine,
  RoutineDay,
  SetType,
  UserProfile,
  WorkoutLog,
} from '../types';
import { CARDIO_PRESETS } from '../utils/cardio';
import {
  computeWorkoutTotals,
  formatDuration,
  formatWeight,
  fromInputWeight,
  getPreviousExercisePerformance,
  toDisplayWeight,
} from '../utils/metrics';
import {
  buildActiveSessionFromDay,
  createWarmupSetForExercise,
  evaluateSessionPrs,
} from '../utils/session';
import { unlockAudioContext } from '../utils/timer';

interface WorkoutPageProps {
  activeSession: ActiveSession | null;
  routines: Routine[];
  workoutLogs: WorkoutLog[];
  allExercises: Exercise[];
  allExercisesMap: Record<string, Exercise>;
  overridesMap: Record<string, ExerciseOverride>;
  profile: UserProfile;
  onSaveOverride: (
    exerciseId: string,
    next: Partial<ExerciseOverride>
  ) => Promise<void>;
  onStartRestTimer: (seconds: number) => void;
  onStopRestTimer: () => void;
  onNavigate?: (tab: AppTab) => void;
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
  onSaveOverride,
  onStartRestTimer,
  onStopRestTimer,
  onNavigate,
}) => {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [expandedGuideExId, setExpandedGuideExId] = useState<string | null>(null);
  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [plateCalcWeight, setPlateCalcWeight] = useState<number | null>(null);
  const [subTarget, setSubTarget] = useState<{
    loggedExId: string;
    exercise: Exercise;
  } | null>(null);
  const [addExerciseOpen, setAddExerciseOpen] = useState(false);
  const [addSearch, setAddSearch] = useState('');
  const [showPastModal, setShowPastModal] = useState(false);
  const [pastToast, setPastToast] = useState<string | null>(null);
  const [cardioModalState, setCardioModalState] = useState<{
    open: boolean;
    postWorkout?: boolean;
    linkedWorkoutLog?: WorkoutLog;
  } | null>(null);

  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);
  const [finishNotes, setFinishNotes] = useState('');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [confirmDeleteLogId, setConfirmDeleteLogId] = useState<string | null>(null);

  const [summaryModal, setSummaryModal] = useState<{
    log: WorkoutLog;
    newPrNames: string[];
    baselinePrNames: string[];
  } | null>(null);

  useEffect(() => {
    if (!activeSession) {
      setElapsedSec(0);
      return;
    }
    const tick = () =>
      setElapsedSec(
        Math.max(0, Math.floor((Date.now() - activeSession.startedAt) / 1000))
      );
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeSession]);

  const startFromDay = async (routine: Routine, day: RoutineDay) => {
    const session = buildActiveSessionFromDay(routine, day, workoutLogs);
    await db.activeSession.put(session);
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
    let triggerRestForEx: { exerciseId: string; customRestSec?: number } | null = null;

    const nextExercises = activeSession.exercises.map((ex) => {
      if (ex.id !== loggedExId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) => {
          if (s.id !== setId) return s;
          const nextCompleted = patch.completed ?? s.completed;
          if (!s.completed && nextCompleted) {
            triggerRestForEx = {
              exerciseId: ex.exerciseId,
              customRestSec: ex.restSec,
            };
          }
          return {
            ...s,
            ...patch,
            completedAt: nextCompleted ? Date.now() : undefined,
          };
        }),
      };
    });

    if (triggerRestForEx) {
      // Unlock iOS AudioContext synchronously inside user tap before awaiting IndexedDB
      unlockAudioContext();
    }

    await updateSession({ ...activeSession, exercises: nextExercises });

    if (triggerRestForEx) {
      const target = triggerRestForEx as {
        exerciseId: string;
        customRestSec?: number;
      };
      const def = allExercisesMap[target.exerciseId];
      const restSec =
        target.customRestSec ??
        (def?.isCompound
          ? profile.defaultCompoundRestSec
          : profile.defaultIsolationRestSec);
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

  const handleAddWarmupSet = async (loggedExId: string) => {
    if (!activeSession) return;
    const nextExercises = activeSession.exercises.map((ex) => {
      if (ex.id !== loggedExId) return ex;
      const warmupSet = createWarmupSetForExercise(ex.sets, profile.weightUnit);
      const firstWorkingIdx = ex.sets.findIndex((s) => s.setType !== 'warmup');
      const insertAt = firstWorkingIdx === -1 ? ex.sets.length : firstWorkingIdx;
      const nextSets = [
        ...ex.sets.slice(0, insertAt),
        warmupSet,
        ...ex.sets.slice(insertAt),
      ];
      return { ...ex, sets: nextSets };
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
    const now = Date.now();
    const sets: LoggedSet[] = Array.from({ length: rx.setsMin }).map((_, i) => {
      const refSet = prevWorking?.[i] ?? prevWorking?.[prevWorking.length - 1];
      return {
        id: `set_${now}_${Math.random().toString(36).slice(2, 6)}_${i}`,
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
          id: `lex_${now}`,
          exerciseId: ex.id,
          restSec: rx.restSec,
          sets,
        },
      ],
    });
    setAddExerciseOpen(false);
    setAddSearch('');
  };

  const handleConfirmFinishWorkout = async () => {
    if (!activeSession) return;
    onStopRestTimer();

    const endedAt = Date.now();
    const durationSec = Math.max(
      60,
      Math.round((endedAt - activeSession.startedAt) / 1000)
    );
    const totals = computeWorkoutTotals(activeSession.exercises);
    const { newPrNames, baselinePrNames } = evaluateSessionPrs(
      activeSession.exercises,
      workoutLogs,
      allExercisesMap
    );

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
      notes: finishNotes.trim() || undefined,
    };

    await db.workoutLogs.put(log);
    await db.activeSession.delete('current');
    setConfirmFinishOpen(false);
    setFinishNotes('');
    setSummaryModal({ log, newPrNames, baselinePrNames });
  };

  const handleConfirmCancelWorkout = async () => {
    onStopRestTimer();
    setConfirmCancelOpen(false);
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
      .slice(0, 8);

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
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowPastModal(true)}
              className="px-3.5 py-2.5 rounded-xl btn-ghost text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <CalendarClock className="w-4 h-4 text-[var(--accent)]" />
              <span>補登過往訓練</span>
            </button>
            <button
              type="button"
              onClick={() => setCardioModalState({ open: true, postWorkout: true })}
              className="px-3.5 py-2.5 rounded-xl btn-ghost text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Flame className="w-4 h-4 text-[var(--warn)]" />
              <span>紀錄有氧</span>
            </button>
            <button
              type="button"
              onClick={startBlankSession}
              className="px-4 py-2.5 rounded-xl btn-accent text-xs inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>空白自由訓練</span>
            </button>
          </div>
        </div>

        {pastToast && (
          <div className="rounded-xl bg-[var(--ok-soft)] border border-[var(--ok)]/40 text-[var(--ok)] px-3.5 py-2.5 text-xs flex items-center justify-between gap-2">
            <span>{pastToast}</span>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="font-bold underline shrink-0"
              >
                前往進度查看
              </button>
            )}
          </div>
        )}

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
            <h2 className="font-bold text-sm">最近訓練歷史（點擊可展開明細）</h2>
            <div className="space-y-2">
              {recentLogs.map((log) => {
                const expanded = expandedLogId === log.id;
                return (
                  <div
                    key={log.id}
                    className="elevated-panel p-3 space-y-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedLogId(expanded ? null : log.id)
                        }
                        className="text-left flex-1 min-w-0 flex items-center gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{log.dayName}</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {new Date(log.startedAt).toLocaleString('zh-TW')} ·{' '}
                            {formatDuration(log.durationSec)}
                          </div>
                        </div>
                        {expanded ? (
                          <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        )}
                      </button>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="font-mono-num text-right">
                          <div className="font-bold">{log.totalWorkingSets} 正式組</div>
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            總容量 {formatWeight(log.totalVolumeKg, profile.weightUnit)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteLogId(log.id)}
                          className="p-1.5 rounded-lg btn-ghost text-[var(--danger)]"
                          title="刪除此筆訓練紀錄"
                          aria-label="刪除此筆訓練紀錄"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5 text-[11px]">
                        {log.notes && (
                          <p className="text-[var(--info)] bg-[var(--info-soft)] px-2.5 py-1.5 rounded-lg">
                            筆記：{log.notes}
                          </p>
                        )}
                        {log.exercises.map((lex) => {
                          const def = allExercisesMap[lex.exerciseId];
                          const doneSets = lex.sets.filter((s) => s.completed);
                          if (doneSets.length === 0) return null;
                          return (
                            <div
                              key={lex.id}
                              className="flex flex-wrap items-baseline justify-between gap-2 bg-[var(--bg-surface)] px-2.5 py-1.5 rounded-lg"
                            >
                              <span className="font-semibold text-[var(--text-primary)]">
                                {def?.nameZh ?? lex.exerciseId}
                              </span>
                              <span className="font-mono-num text-[var(--text-secondary)]">
                                {doneSets
                                  .map(
                                    (s) =>
                                      `${s.setType === 'warmup' ? '[暖]' : ''}${toDisplayWeight(
                                        s.weightKg,
                                        profile.weightUnit
                                      )}${profile.weightUnit}×${s.reps}`
                                  )
                                  .join(' · ')}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {confirmDeleteLogId && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="surface-card w-full max-w-sm rounded-2xl p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-bold text-base">刪除訓練紀錄</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    確定要永久刪除此筆訓練紀錄嗎？刪除後會同步重算熱圖恢復率與 1RM 歷史曲線。
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteLogId(null)}
                  className="flex-1 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const id = confirmDeleteLogId;
                    setConfirmDeleteLogId(null);
                    await db.workoutLogs.delete(id);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-[var(--danger)] text-white text-xs font-bold"
                >
                  確定刪除
                </button>
              </div>
            </div>
          </div>
        )}

        {summaryModal && (
          <WorkoutSummaryModal
            log={summaryModal.log}
            newPrNames={summaryModal.newPrNames}
            baselinePrNames={summaryModal.baselinePrNames}
            profile={profile}
            onAddPostWorkoutCardio={() => {
              const finishedLog = summaryModal.log;
              setSummaryModal(null);
              setCardioModalState({
                open: true,
                postWorkout: true,
                linkedWorkoutLog: finishedLog,
              });
            }}
            onClose={() => setSummaryModal(null)}
          />
        )}

        {showPastModal && (
          <PastWorkoutModal
            allExercises={allExercises}
            allExercisesMap={allExercisesMap}
            workoutLogs={workoutLogs}
            profile={profile}
            onSaved={(log) => {
              setShowPastModal(false);
              setPastToast(
                `已補登「${log.dayName}」過往紀錄！肌群恢復狀態與近 7 日組數已同步更新`
              );
              window.setTimeout(() => setPastToast(null), 5000);
            }}
            onClose={() => setShowPastModal(false)}
          />
        )}

        {cardioModalState?.open && (
          <CardioLogModal
            profile={profile}
            initialPostWorkout={cardioModalState.postWorkout}
            linkedWorkoutLog={cardioModalState.linkedWorkoutLog}
            onSaved={(saved) => {
              setCardioModalState(null);
              setPastToast(
                `已紀錄「${CARDIO_PRESETS[saved.type].labelZh}」有氧燃脂（${Math.max(
                  1,
                  Math.round(saved.durationSec / 60)
                )} 分鐘 · 約 ${saved.estimatedCalories} kcal）！`
              );
              window.setTimeout(() => setPastToast(null), 5000);
            }}
            onClose={() => setCardioModalState(null)}
          />
        )}
      </div>
    );
  }

  // === Active Workout Session ===
  const liveTotals = computeWorkoutTotals(activeSession.exercises);
  const weightStep = profile.weightUnit === 'kg' ? 2.5 : 5;
  const totalPlannedSets = activeSession.exercises.reduce(
    (sum, ex) => sum + ex.sets.length,
    0
  );
  const totalCompletedAllSets = activeSession.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
    0
  );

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
            onClick={() => setConfirmCancelOpen(true)}
            className="px-3 py-2 rounded-xl btn-ghost text-xs text-[var(--danger)]"
          >
            放棄
          </button>
          <button
            type="button"
            onClick={() => {
              setFinishNotes(activeSession.notes ?? '');
              setConfirmFinishOpen(true);
            }}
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
                  <button
                    type="button"
                    onClick={() => setDetailExercise(ex)}
                    className="flex items-center gap-3 min-w-0 text-left flex-1 group focus:outline-none"
                    title="開啟完整動作百科與個人器材筆記"
                  >
                    <ExerciseThumbnail exercise={ex} size="sm" />
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-base truncate group-hover:text-[var(--accent)] transition">
                          {ex.nameZh}
                        </h3>
                        {ex.equipment === 'bodyweight' && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] text-[10px] font-medium">
                            自重+負重
                          </span>
                        )}
                        {lex.supersetGroup && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--ok-soft)] text-[var(--ok)] text-[10px] font-bold">
                            超級組 {lex.supersetGroup}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {ex.nameEn} · 點擊檢視完整細節/影片
                      </div>
                      {(ov?.seatSetting || ov?.gripSetting || lex.note) && (
                        <div className="text-[11px] text-[var(--info)] pt-0.5">
                          📌{' '}
                          {[ov?.seatSetting, ov?.gripSetting, lex.note]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                    </div>
                  </button>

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
                          exercises: activeSession.exercises.filter(
                            (x) => x.id !== lex.id
                          ),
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
                    <span className="font-bold text-[var(--accent)]">
                      {prog.headlineZh}：
                    </span>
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
                    <div className="col-span-4 text-center">
                      {ex.equipment === 'bodyweight'
                        ? `外加負重 (${profile.weightUnit})`
                        : `重量 (${profile.weightUnit})`}
                    </div>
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

                        {/* Weight Input with quick +/- & decimal keypad */}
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
                            aria-label="減少重量"
                          >
                            -
                          </button>
                          <NumericCellInput
                            mode="decimal"
                            value={dispW}
                            min={0}
                            max={1000}
                            placeholder="0"
                            ariaLabel={`${ex.nameZh} 第 ${idx + 1} 組重量`}
                            onCommit={(val) =>
                              void handleSetPatch(lex.id, s.id, {
                                weightKg: fromInputWeight(val ?? 0, profile.weightUnit),
                              })
                            }
                            className="w-full h-8 text-center font-mono-num text-sm font-bold rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--accent)]"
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
                            aria-label="增加重量"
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
                            aria-label="減少次數"
                          >
                            -
                          </button>
                          <NumericCellInput
                            mode="integer"
                            value={s.reps}
                            min={0}
                            max={500}
                            placeholder="0"
                            ariaLabel={`${ex.nameZh} 第 ${idx + 1} 組次數`}
                            onCommit={(val) =>
                              void handleSetPatch(lex.id, s.id, { reps: val ?? 0 })
                            }
                            className="w-full h-8 text-center font-mono-num text-sm font-bold rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--accent)]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleSetPatch(lex.id, s.id, { reps: s.reps + 1 })
                            }
                            className="w-5 h-8 rounded bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-secondary)] shrink-0"
                            aria-label="增加次數"
                          >
                            +
                          </button>
                        </div>

                        {/* RIR */}
                        <div className="col-span-1 flex justify-center">
                          <NumericCellInput
                            mode="integer"
                            allowEmpty
                            value={s.rir}
                            min={0}
                            max={6}
                            placeholder="1"
                            ariaLabel={`${ex.nameZh} 第 ${idx + 1} 組 RIR`}
                            onCommit={(val) =>
                              void handleSetPatch(lex.id, s.id, { rir: val })
                            }
                            className="w-full h-8 text-center font-mono-num text-xs rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] focus:outline-none focus:border-[var(--accent)]"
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

                {/* Add set + Warmup + Plate Calc footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAddSet(lex.id)}
                      className="px-3 py-1.5 rounded-lg btn-ghost text-xs inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>加一組</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddWarmupSet(lex.id)}
                      className="px-2.5 py-1.5 rounded-lg btn-ghost text-xs inline-flex items-center gap-1 text-[var(--text-secondary)]"
                      title="於正式組前自動插入一組 50% 暖身重量"
                    >
                      <Flame className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>加暖身組</span>
                    </button>
                  </div>
                  {(ex.equipment === 'barbell' || ex.equipment === 'smith') && (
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

      {/* Confirm Cancel Workout Modal */}
      {confirmCancelOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="surface-card w-full max-w-sm rounded-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-bold text-base">確定要放棄本次訓練？</h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  放棄後，這場未儲存的 {totalCompletedAllSets} 組已勾選紀錄將會清除且無法復原。
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmCancelOpen(false)}
                className="flex-1 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
              >
                繼續訓練
              </button>
              <button
                type="button"
                onClick={handleConfirmCancelWorkout}
                className="flex-1 py-2.5 rounded-xl bg-[var(--danger)] text-white text-xs font-bold"
              >
                確定放棄
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Finish Workout Modal */}
      {confirmFinishOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="surface-card w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base">確認結束並儲存今日訓練</h2>
              <button
                type="button"
                onClick={() => setConfirmFinishOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="elevated-panel p-2.5">
                <div className="text-[11px] text-[var(--text-secondary)]">訓練時長</div>
                <div className="font-mono-num font-bold mt-0.5">
                  {formatDuration(elapsedSec)}
                </div>
              </div>
              <div className="elevated-panel p-2.5">
                <div className="text-[11px] text-[var(--text-secondary)]">已勾選組數</div>
                <div className="font-mono-num font-bold mt-0.5">
                  {totalCompletedAllSets} / {totalPlannedSets}
                </div>
              </div>
              <div className="elevated-panel p-2.5">
                <div className="text-[11px] text-[var(--text-secondary)]">總容量</div>
                <div className="font-mono-num font-bold mt-0.5">
                  {formatWeight(liveTotals.totalVolumeKg, profile.weightUnit)}
                </div>
              </div>
            </div>

            {totalCompletedAllSets === 0 && (
              <div className="rounded-xl border border-[var(--warn)]/40 bg-[var(--warn-soft)] p-3 text-xs text-[var(--warn)] leading-relaxed">
                提醒：目前尚未勾選任何一組的右側「✓」完成按鈕！若只想取消練習可點右上角「放棄」，或返回勾選已完成的組數。
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <label className="text-[var(--text-secondary)] block">
                今日訓練筆記（選填 · 狀態／痠痛感／下次微調）
              </label>
              <textarea
                rows={2}
                value={finishNotes}
                onChange={(e) => setFinishNotes(e.target.value)}
                placeholder="例：今天睡眠不錯，平板臥推 62.5kg 很穩，下次挑戰 65kg..."
                className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5 text-xs"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmFinishOpen(false)}
                className="flex-1 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
              >
                返回訓練
              </button>
              <button
                type="button"
                onClick={handleConfirmFinishWorkout}
                className="flex-1 py-2.5 rounded-xl btn-accent text-xs font-bold"
              >
                確定完訓並儲存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Exercise Detail Modal */}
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
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {ex.nameEn}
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
