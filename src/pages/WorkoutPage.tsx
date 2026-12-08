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
import { getSetTypeInfo } from '../data/exercises';
import {
  getDayNameById,
  getRoutineDayFocus,
  getRoutineDayName,
  getRoutineItemNote,
  getRoutineName,
} from '../data/templatesEn';
import { db } from '../db/database';
import {
  getRecommendedPrescription,
  suggestNextTarget,
} from '../engine/prescription';
import { getExerciseSubtitle, getExerciseTitle, useLanguage } from '../i18n';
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
import { getCardioLabel } from '../utils/cardio';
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
  const { lang, locale, bi } = useLanguage();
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
      routineName: bi('自由訓練', 'Free Workout'),
      dayName: `${bi('自由重訓', 'Freestyle Lift')} · ${new Date().toLocaleDateString(locale)}`,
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
    const rx = getRecommendedPrescription(ex, profile, lang);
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
      allExercisesMap,
      lang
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
              {bi('開始今日重訓紀錄', 'Start Training Session')}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              {bi(
                '自動帶入上次重量與漸進目標、一鍵展開姿勢修正卡、完訓自動計 PR 與支援 Apple Watch 同步',
                'Auto-fills previous loads with progression targets, 1-tap form checks, PR detection & Apple Watch sync'
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowPastModal(true)}
              className="px-3.5 py-2.5 rounded-xl btn-ghost text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <CalendarClock className="w-4 h-4 text-[var(--accent)]" />
              <span>{bi('補登過往訓練', 'Backfill Past Session')}</span>
            </button>
            <button
              type="button"
              onClick={() => setCardioModalState({ open: true, postWorkout: true })}
              className="px-3.5 py-2.5 rounded-xl btn-ghost text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Flame className="w-4 h-4 text-[var(--warn)]" />
              <span>{bi('紀錄有氧', 'Log Cardio')}</span>
            </button>
            <button
              type="button"
              onClick={startBlankSession}
              className="px-4 py-2.5 rounded-xl btn-accent text-xs inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{bi('空白自由訓練', 'Freestyle Session')}</span>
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
                {bi('前往進度查看', 'View Progress')}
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
                  <h2 className="font-bold text-sm">{getRoutineName(routine, lang)}</h2>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {bi(`每週 ${routine.days.length} 天`, `${routine.days.length} days / week`)}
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
                      <div className="font-semibold text-xs truncate">
                        {getRoutineDayName(day, lang)}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                        {day.exercises.length} {bi('個動作', 'exercises')} ·{' '}
                        {getRoutineDayFocus(day, lang)}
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
            <h2 className="font-bold text-sm">
              {bi('最近訓練歷史（點擊可展開明細）', 'Recent Sessions (Tap to expand)')}
            </h2>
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
                          <div className="font-semibold truncate">
                            {getDayNameById(log.dayId, log.dayName, lang)}
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {new Date(log.startedAt).toLocaleString(locale)} ·{' '}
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
                          <div className="font-bold">
                            {log.totalWorkingSets} {bi('正式組', 'working sets')}
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {bi('總容量', 'Vol')}{' '}
                            {formatWeight(log.totalVolumeKg, profile.weightUnit)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteLogId(log.id)}
                          className="p-1.5 rounded-lg btn-ghost text-[var(--danger)]"
                          title={bi('刪除此筆訓練紀錄', 'Delete session log')}
                          aria-label={bi('刪除此筆訓練紀錄', 'Delete session log')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5 text-[11px]">
                        {log.notes && (
                          <p className="text-[var(--info)] bg-[var(--info-soft)] px-2.5 py-1.5 rounded-lg">
                            {bi('筆記：', 'Notes: ')}
                            {log.notes}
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
                                {def ? getExerciseTitle(def, lang) : lex.exerciseId}
                              </span>
                              <span className="font-mono-num text-[var(--text-secondary)]">
                                {doneSets
                                  .map(
                                    (s) =>
                                      `${
                                        s.setType === 'warmup'
                                          ? bi('[暖]', '[W]')
                                          : ''
                                      }${toDisplayWeight(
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
                  <h2 className="font-bold text-base">
                    {bi('刪除訓練紀錄', 'Delete Workout Record')}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {bi(
                      '確定要永久刪除此筆訓練紀錄嗎？刪除後會同步重算熱圖恢復率與 1RM 歷史曲線。',
                      'Permanently delete this log? Recovery heatmaps and 1RM trend curves will recalculate.'
                    )}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteLogId(null)}
                  className="flex-1 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
                >
                  {bi('取消', 'Cancel')}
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
                  {bi('確定刪除', 'Delete')}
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
                bi(
                  `已補登「${log.dayName}」過往紀錄！肌群恢復狀態與近 7 日組數已同步更新`,
                  `Backfilled "${log.dayName}"! Muscle recovery % and 7-day volume updated.`
                )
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
                bi(
                  `已紀錄「${getCardioLabel(saved.type, lang)}」有氧燃脂（${Math.max(
                    1,
                    Math.round(saved.durationSec / 60)
                  )} 分鐘 · 約 ${saved.estimatedCalories} kcal）！`,
                  `Logged "${getCardioLabel(saved.type, lang)}" (${Math.max(
                    1,
                    Math.round(saved.durationSec / 60)
                  )} min · ~${saved.estimatedCalories} kcal)!`
                )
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
            {bi('訓練進行中', 'Active Session')} ·{' '}
            {getDayNameById(activeSession.dayId, activeSession.dayName, lang)}
          </div>
          <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)] font-mono-num mt-0.5">
            <span>⏱ {formatDuration(elapsedSec)}</span>
            <span>
              ✅ {liveTotals.totalWorkingSets} {bi('組', 'sets')}
            </span>
            <span>🏋️ {formatWeight(liveTotals.totalVolumeKg, profile.weightUnit)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlateCalcWeight(profile.weightUnit === 'kg' ? 60 : 135)}
            className="p-2 rounded-xl btn-ghost text-xs"
            title={bi('槓片計算器', 'Plate Calculator')}
            aria-label={bi('槓片計算器', 'Plate Calculator')}
          >
            <Calculator className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setConfirmCancelOpen(true)}
            className="px-3 py-2 rounded-xl btn-ghost text-xs text-[var(--danger)]"
          >
            {bi('放棄', 'Discard')}
          </button>
          <button
            type="button"
            onClick={() => {
              setFinishNotes(activeSession.notes ?? '');
              setConfirmFinishOpen(true);
            }}
            className="px-4 py-2 rounded-xl btn-accent text-xs font-bold"
          >
            {bi('完成訓練', 'Finish')}
          </button>
        </div>
      </div>

      {/* Logged Exercise Cards */}
      {activeSession.exercises.length === 0 ? (
        <div className="surface-card p-8 text-center space-y-3">
          <Dumbbell className="w-8 h-8 text-[var(--accent)] mx-auto" />
          <p className="text-sm text-[var(--text-secondary)]">
            {bi(
              '目前尚未加入動作，點擊下方按鈕新增今日第一個訓練動作！',
              'No exercises in this session yet — tap below to add your first movement!'
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {activeSession.exercises.map((lex) => {
            const ex = allExercisesMap[lex.exerciseId];
            if (!ex) return null;
            const ov = overridesMap[ex.id];
            const prev = getPreviousExercisePerformance(workoutLogs, ex.id);
            const rx = getRecommendedPrescription(ex, profile, lang);
            const prog = suggestNextTarget(
              ex,
              prev?.exercise,
              rx.repMin,
              rx.repMax,
              profile.weightUnit,
              lang
            );
            const isGuideOpen = expandedGuideExId === lex.id;
            const exTitle = getExerciseTitle(ex, lang);
            const exSub = getExerciseSubtitle(ex, lang);
            const matchedRoutineItem = activeSession.routineId
              ? routines
                  .find((r) => r.id === activeSession.routineId)
                  ?.days.find((d) => d.id === activeSession.dayId)
                  ?.exercises.find((it) => it.exerciseId === lex.exerciseId)
              : undefined;
            const lexNote = getRoutineItemNote(matchedRoutineItem ?? lex, lang);
            const displayLexNote =
              lang === 'en' && lexNote && /[\u4e00-\u9fff]/.test(lexNote)
                ? undefined
                : lexNote;

            return (
              <div key={lex.id} className="surface-card p-3.5 space-y-3">
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailExercise(ex)}
                    className="flex items-center gap-3 min-w-0 text-left flex-1 group focus:outline-none"
                    title={bi('開啟完整動作百科與個人器材筆記', 'Open full exercise guide & notes')}
                  >
                    <ExerciseThumbnail exercise={ex} size="sm" />
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-base truncate group-hover:text-[var(--accent)] transition">
                          {exTitle}
                        </h3>
                        {ex.equipment === 'bodyweight' && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] text-[10px] font-medium">
                            {bi('自重+負重', 'BW + Load')}
                          </span>
                        )}
                        {lex.supersetGroup && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--ok-soft)] text-[var(--ok)] text-[10px] font-bold">
                            {bi('超級組', 'Superset')} {lex.supersetGroup}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] truncate">
                        {exSub ? `${exSub} · ` : ''}
                        {bi('點擊檢視完整細節/影片', 'Tap for full form guide & cues')}
                      </div>
                      {(ov?.seatSetting || ov?.gripSetting || displayLexNote) && (
                        <div className="text-[11px] text-[var(--info)] pt-0.5">
                          📌{' '}
                          {[ov?.seatSetting, ov?.gripSetting, displayLexNote]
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
                      <span>{bi('姿勢與錯誤', 'Form & Fixes')}</span>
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
                      title={bi('器材被佔用？一鍵替換', 'Equipment taken? Swap exercise')}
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
                      title={bi('移除此動作', 'Remove exercise')}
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
                    <div className="col-span-2">{bi('組別', 'Set')}</div>
                    <div className="col-span-4 text-center">
                      {ex.equipment === 'bodyweight'
                        ? bi(
                            `外加負重 (${profile.weightUnit})`,
                            `Added (${profile.weightUnit})`
                          )
                        : bi(`重量 (${profile.weightUnit})`, `Weight (${profile.weightUnit})`)}
                    </div>
                    <div className="col-span-3 text-center">{bi('次數', 'Reps')}</div>
                    <div className="col-span-1 text-center">RIR</div>
                    <div className="col-span-2 text-right">{bi('完成', 'Done')}</div>
                  </div>

                  {lex.sets.map((s, idx) => {
                    const badge = getSetTypeInfo(s.setType, lang);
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
                            title={bi(
                              '點擊切換組別（正式／暖身／遞減／超級／力竭）',
                              'Tap to cycle set type (Working / Warm-up / Drop / Failure)'
                            )}
                          >
                            {s.setType === 'working' ? idx + 1 : badge.short}
                          </button>
                          {lex.sets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteSet(lex.id, s.id)}
                              className="text-[var(--text-muted)] hover:text-[var(--danger)] p-0.5"
                              title={bi('刪除此組', 'Delete set')}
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
                            aria-label={bi('減少重量', 'Decrease weight')}
                          >
                            -
                          </button>
                          <NumericCellInput
                            mode="decimal"
                            value={dispW}
                            min={0}
                            max={1000}
                            placeholder="0"
                            ariaLabel={`${exTitle} ${bi(`第 ${idx + 1} 組重量`, `Set ${idx + 1} weight`)}`}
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
                            aria-label={bi('增加重量', 'Increase weight')}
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
                            aria-label={bi('減少次數', 'Decrease reps')}
                          >
                            -
                          </button>
                          <NumericCellInput
                            mode="integer"
                            value={s.reps}
                            min={0}
                            max={500}
                            placeholder="0"
                            ariaLabel={`${exTitle} ${bi(`第 ${idx + 1} 組次數`, `Set ${idx + 1} reps`)}`}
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
                            aria-label={bi('增加次數', 'Increase reps')}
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
                            ariaLabel={`${exTitle} ${bi(`第 ${idx + 1} 組 RIR`, `Set ${idx + 1} RIR`)}`}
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
                            aria-label={bi('標記完成此組', 'Mark set complete')}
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
                      <span>{bi('加一組', '+ Add Set')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddWarmupSet(lex.id)}
                      className="px-2.5 py-1.5 rounded-lg btn-ghost text-xs inline-flex items-center gap-1 text-[var(--text-secondary)]"
                      title={bi(
                        '於正式組前自動插入一組 50% 暖身重量',
                        'Insert a 50% warm-up set before working sets'
                      )}
                    >
                      <Flame className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>{bi('加暖身組', '+ Warm-up')}</span>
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
                      <span>{bi('算槓片', 'Plates')}</span>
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
        <span>{bi('臨時新增動作到今日訓練', 'Add Exercise to Session')}</span>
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
                <h2 className="font-bold text-base">
                  {bi('確定要放棄本次訓練？', 'Discard Active Workout?')}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {bi(
                    `放棄後，這場未儲存的 ${totalCompletedAllSets} 組已勾選紀錄將會清除且無法復原。`,
                    `Discarding will permanently erase all ${totalCompletedAllSets} checked set(s) in this session.`
                  )}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmCancelOpen(false)}
                className="flex-1 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
              >
                {bi('繼續訓練', 'Keep Lifting')}
              </button>
              <button
                type="button"
                onClick={handleConfirmCancelWorkout}
                className="flex-1 py-2.5 rounded-xl bg-[var(--danger)] text-white text-xs font-bold"
              >
                {bi('確定放棄', 'Discard Session')}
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
              <h2 className="font-bold text-base">
                {bi('確認結束並儲存今日訓練', 'Complete & Save Workout')}
              </h2>
              <button
                type="button"
                onClick={() => setConfirmFinishOpen(false)}
                aria-label={bi('關閉', 'Close')}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="elevated-panel p-2.5">
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {bi('訓練時長', 'Duration')}
                </div>
                <div className="font-mono-num font-bold mt-0.5">
                  {formatDuration(elapsedSec)}
                </div>
              </div>
              <div className="elevated-panel p-2.5">
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {bi('已勾選組數', 'Completed Sets')}
                </div>
                <div className="font-mono-num font-bold mt-0.5">
                  {totalCompletedAllSets} / {totalPlannedSets}
                </div>
              </div>
              <div className="elevated-panel p-2.5">
                <div className="text-[11px] text-[var(--text-secondary)]">
                  {bi('總容量', 'Total Volume')}
                </div>
                <div className="font-mono-num font-bold mt-0.5">
                  {formatWeight(liveTotals.totalVolumeKg, profile.weightUnit)}
                </div>
              </div>
            </div>

            {totalCompletedAllSets === 0 && (
              <div className="rounded-xl border border-[var(--warn)]/40 bg-[var(--warn-soft)] p-3 text-xs text-[var(--warn)] leading-relaxed">
                {bi(
                  '提醒：目前尚未勾選任何一組的右側「✓」完成按鈕！若只想取消練習可點右上角「放棄」，或返回勾選已完成的組數。',
                  'Reminder: No sets have been checked "✓" yet! Go back to check completed sets or click Discard above.'
                )}
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <label className="text-[var(--text-secondary)] block">
                {bi(
                  '今日訓練筆記（選填 · 狀態／痠痛感／下次微調）',
                  'Session Notes (optional · energy, pump, next progression)'
                )}
              </label>
              <textarea
                rows={2}
                value={finishNotes}
                onChange={(e) => setFinishNotes(e.target.value)}
                placeholder={bi(
                  '例：今天睡眠不錯，平板臥推 62.5kg 很穩，下次挑戰 65kg...',
                  'e.g. Felt strong on flat bench 62.5kg — aiming for 65kg next week...'
                )}
                className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5 text-xs"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmFinishOpen(false)}
                className="flex-1 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
              >
                {bi('返回訓練', 'Resume')}
              </button>
              <button
                type="button"
                onClick={handleConfirmFinishWorkout}
                className="flex-1 py-2.5 rounded-xl btn-accent text-xs font-bold"
              >
                {bi('確定完訓並儲存', 'Finish & Save')}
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
                  placeholder={bi('搜尋要新增的動作...', 'Search exercise to add...')}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] pl-9 pr-3 py-2 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => setAddExerciseOpen(false)}
                aria-label={bi('關閉', 'Close')}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 overflow-y-auto space-y-2">
              {addPickerList.slice(0, 60).map((ex) => {
                const exTitle = getExerciseTitle(ex, lang);
                const exSub = getExerciseSubtitle(ex, lang);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => handleAddExercise(ex)}
                    className="w-full text-left elevated-panel p-3 hover:border-[var(--accent)] flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ExerciseThumbnail exercise={ex} size="sm" />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm truncate">{exTitle}</div>
                        {exSub && (
                          <div className="text-[11px] text-[var(--text-secondary)] truncate">
                            {exSub}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg btn-accent text-xs shrink-0">
                      {bi('加入', 'Add')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
