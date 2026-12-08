import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Info,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import { formatTimestamp } from '../engine/videoExtractor';
import { getExerciseTitle, useLanguage } from '../i18n';
import {
  Exercise,
  ExerciseOverride,
  UserProfile,
  VideoLoggedExercise,
  VideoLoggedSet,
  VideoWorkout,
  VideoWorkoutLog,
} from '../types';
import { fromInputWeight, toDisplayWeight } from '../utils/metrics';
import {
  computeRemainingSeconds,
  playRestCompleteChime,
  unlockAudioContext,
} from '../utils/timer';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { NumericCellInput } from './NumericCellInput';

interface VideoFollowAlongModalProps {
  workout: VideoWorkout;
  previousLogs: VideoWorkoutLog[];
  allExercisesMap: Record<string, Exercise>;
  overridesMap: Record<string, ExerciseOverride>;
  profile: UserProfile;
  onSaveOverride: (
    exerciseId: string,
    next: Partial<ExerciseOverride>
  ) => Promise<void>;
  onSavedLog: (log: VideoWorkoutLog) => void;
  onClose: () => void;
}

export const VideoFollowAlongModal: React.FC<VideoFollowAlongModalProps> = ({
  workout,
  previousLogs,
  allExercisesMap,
  overridesMap,
  profile,
  onSaveOverride,
  onSavedLog,
  onClose,
}) => {
  const { lang, bi } = useLanguage();
  const eqShortLabel = (eq: 'bodyweight' | 'dumbbell' | 'barbell') => {
    if (eq === 'bodyweight') return bi('徒手', 'Bodyweight');
    if (eq === 'dumbbell') return bi('啞鈴', 'Dumbbell');
    return bi('槓鈴', 'Barbell');
  };

  const latestPrevLog = useMemo(() => {
    const matching = previousLogs
      .filter((l) => l.videoWorkoutId === workout.id)
      .sort((a, b) => b.completedAt - a.completedAt);
    return matching[0] ?? null;
  }, [previousLogs, workout.id]);

  const [startedAt] = useState(() => Date.now());
  const [showVideoPlayer, setShowVideoPlayer] = useState(true);
  const [seekSec, setSeekSec] = useState<number>(0);
  const [autoplaySeek, setAutoplaySeek] = useState(false);
  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);
  const [note, setNote] = useState('');

  // Follow-along countdown / stretch hold timer
  const [timerEndAt, setTimerEndAt] = useState<number | null>(null);
  const [timerTotal, setTimerTotal] = useState<number>(0);
  const [timerRemaining, setTimerRemaining] = useState<number>(0);
  const prevRemRef = useRef<number>(0);

  useEffect(() => {
    if (!timerEndAt) return;
    const sync = () => {
      const rem = computeRemainingSeconds(timerEndAt, Date.now());
      setTimerRemaining(rem);
      if (rem <= 0 && prevRemRef.current > 0) {
        prevRemRef.current = 0;
        setTimerEndAt(null);
        playRestCompleteChime();
      } else {
        prevRemRef.current = rem;
      }
    };
    sync();
    const id = window.setInterval(sync, 250);
    return () => window.clearInterval(id);
  }, [timerEndAt]);

  const startHoldTimer = (seconds: number) => {
    unlockAudioContext();
    const s = Math.max(5, Math.round(seconds));
    setTimerTotal(s);
    setTimerRemaining(s);
    prevRemRef.current = s;
    setTimerEndAt(Date.now() + s * 1000);
  };

  const stopHoldTimer = () => {
    setTimerEndAt(null);
    setTimerRemaining(0);
    prevRemRef.current = 0;
  };

  // Initialize logged exercises carrying over last weights & equipment choices
  const [loggedExercises, setLoggedExercises] = useState<VideoLoggedExercise[]>(() =>
    workout.exercises.map((item) => {
      const prevEx = latestPrevLog?.exercises.find(
        (pe) => pe.exerciseItemId === item.id || pe.nameZh === item.nameZh
      );
      const prevCompleted = prevEx?.sets.filter((s) => s.completed) ?? [];
      const sets: VideoLoggedSet[] = Array.from({
        length: Math.max(1, item.sets),
      }).map((_, i) => {
        const ref = prevCompleted[i] ?? prevCompleted[prevCompleted.length - 1];
        return {
          id: `vs_${Date.now()}_${item.id}_${i}`,
          weightKg: ref?.weightKg ?? item.suggestedWeightKg ?? 0,
          reps:
            item.trackingMode === 'reps'
              ? ref?.reps ?? item.targetReps ?? 12
              : undefined,
          durationSec:
            item.trackingMode === 'time'
              ? ref?.durationSec ?? item.targetDurationSec ?? 45
              : undefined,
          completed: false,
        };
      });

      return {
        exerciseItemId: item.id,
        nameZh: item.nameZh,
        matchedExerciseId: item.matchedExerciseId,
        equipment: prevEx?.equipment ?? item.equipment,
        sets,
      };
    })
  );

  const patchSet = (
    exerciseItemId: string,
    setId: string,
    patch: Partial<VideoLoggedSet>
  ) => {
    setLoggedExercises((prev) =>
      prev.map((ex) => {
        if (ex.exerciseItemId !== exerciseItemId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
        };
      })
    );
  };

  const setEquipmentMode = (
    exerciseItemId: string,
    equipment: 'bodyweight' | 'dumbbell' | 'barbell'
  ) => {
    setLoggedExercises((prev) =>
      prev.map((ex) =>
        ex.exerciseItemId === exerciseItemId ? { ...ex, equipment } : ex
      )
    );
  };

  const addSetRow = (exerciseItemId: string) => {
    setLoggedExercises((prev) =>
      prev.map((ex) => {
        if (ex.exerciseItemId !== exerciseItemId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        const nextSet: VideoLoggedSet = {
          id: `vs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          weightKg: last?.weightKg ?? 0,
          reps: last?.reps,
          durationSec: last?.durationSec,
          completed: false,
        };
        return { ...ex, sets: [...ex.sets, nextSet] };
      })
    );
  };

  const removeSetRow = (exerciseItemId: string, setId: string) => {
    setLoggedExercises((prev) =>
      prev.map((ex) =>
        ex.exerciseItemId !== exerciseItemId || ex.sets.length <= 1
          ? ex
          : { ...ex, sets: ex.sets.filter((s) => s.id !== setId) }
      )
    );
  };

  const totalCompletedSets = loggedExercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
    0
  );

  const handleFinishAndSave = async () => {
    stopHoldTimer();
    const completedAt = Date.now();
    const durationSec = Math.max(60, Math.round((completedAt - startedAt) / 1000));
    const usedAddedWeight = loggedExercises.some(
      (ex) =>
        ex.equipment !== 'bodyweight' ||
        ex.sets.some((s) => s.completed && s.weightKg > 0)
    );

    const log: VideoWorkoutLog = {
      id: `vlog_${completedAt}`,
      videoWorkoutId: workout.id,
      videoTitle: workout.title,
      completedAt,
      durationSec,
      totalCompletedSets,
      usedAddedWeight,
      exercises: loggedExercises,
      note: note.trim() || undefined,
    };

    await db.videoLogs.put(log);
    onSavedLog(log);
  };

  const embedSrc = workout.youtubeId
    ? `https://www.youtube-nocookie.com/embed/${workout.youtubeId}?start=${seekSec}&autoplay=${
        autoplaySeek ? 1 : 0
      }&rel=0`
    : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="surface-card w-full sm:max-w-3xl rounded-t-2xl sm:rounded-2xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 bg-[var(--bg-surface)]">
          <div className="min-w-0">
            <h2 className="font-bold text-sm sm:text-base truncate">
              {workout.title}
            </h2>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {bi('已完成', 'Completed')}{' '}
              <strong className="text-[var(--accent)]">{totalCompletedSets}</strong>{' '}
              {bi(
                '組 · 可隨時切換「徒手／啞鈴／槓鈴」紀錄加負重進展',
                'sets · Toggle Bodyweight / Dumbbell / Barbell anytime to log added resistance'
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {workout.youtubeId && (
              <button
                type="button"
                onClick={() => setShowVideoPlayer((s) => !s)}
                className="px-2.5 py-1.5 rounded-lg btn-ghost text-[11px] inline-flex items-center gap-1"
              >
                {showVideoPlayer ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>{bi('收合影片', 'Hide Video')}</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>{bi('展開影片', 'Show Video')}</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopHoldTimer();
                onClose();
              }}
              className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              aria-label={bi('關閉跟練', 'Close follow-along')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Video Embed / External Link + Countdown Hold Timer */}
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
          {embedSrc ? (
            showVideoPlayer && (
              <div className="aspect-video w-full max-h-60 bg-black">
                <iframe
                  key={`${workout.youtubeId}_${seekSec}_${autoplaySeek}`}
                  src={embedSrc}
                  title={workout.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            )
          ) : (
            <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="text-[var(--text-secondary)] truncate">
                {bi('此來源連結採獨立視窗跟練播放：', 'Open external link in a separate window to follow along:')}
              </span>
              <a
                href={workout.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg btn-accent text-xs inline-flex items-center gap-1 shrink-0"
              >
                <span>{bi('開啟訓練影片', 'Open Video')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Built-in Hold / Rest Countdown Bar */}
          <div className="px-4 py-2 bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--accent)]" />
              <span className="text-[var(--text-secondary)]">
                {bi('停留／休息倒數：', 'Hold / Rest Timer:')}
              </span>
              <span className="font-mono-num font-bold text-sm text-[var(--accent)]">
                {timerRemaining > 0
                  ? `${timerRemaining}s / ${timerTotal}s`
                  : bi('待機中', 'Idle')}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {[30, 45, 60, 90].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => startHoldTimer(sec)}
                  className="px-2 py-1 rounded-lg btn-ghost text-[11px] font-mono-num"
                >
                  {sec}s
                </button>
              ))}
              {timerEndAt && (
                <button
                  type="button"
                  onClick={stopHoldTimer}
                  className="px-2 py-1 rounded-lg bg-[var(--danger-soft)] text-[var(--danger)] text-[11px] inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{bi('歸零', 'Reset')}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Exercise Checklist */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1 text-xs">
          {loggedExercises.map((lex, idx) => {
            const defItem = workout.exercises[idx];
            const matchedEx = lex.matchedExerciseId
              ? allExercisesMap[lex.matchedExerciseId]
              : undefined;
            const prevEx = latestPrevLog?.exercises.find(
              (pe) => pe.exerciseItemId === lex.exerciseItemId || pe.nameZh === lex.nameZh
            );
            const prevBest = prevEx?.sets.find((s) => s.completed);
            const displayExName = matchedEx ? getExerciseTitle(matchedEx, lang) : defItem?.nameEn && lang === 'en' ? defItem.nameEn : lex.nameZh;

            return (
              <div key={lex.exerciseItemId} className="elevated-panel p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                        #{idx + 1}
                      </span>
                      <h3 className="font-bold text-sm text-[var(--text-primary)]">
                        {displayExName}
                      </h3>
                      {defItem?.timestampSec !== undefined && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowVideoPlayer(true);
                            setSeekSec(defItem.timestampSec!);
                            setAutoplaySeek(true);
                          }}
                          className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] font-mono-num text-[11px] font-semibold inline-flex items-center gap-1 hover:brightness-110"
                          title={bi('跳轉影片至此動作起始畫面', 'Jump video to this exercise timestamp')}
                        >
                          <Play className="w-2.5 h-2.5 fill-current" />
                          <span>{formatTimestamp(defItem.timestampSec)}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
                      {prevBest && (
                        <span className="text-[var(--info)]">
                          {bi('上次紀錄：', 'Previous: ')}
                          {eqShortLabel(prevEx?.equipment ?? 'bodyweight')}{' '}
                          {prevBest.weightKg > 0
                            ? `${toDisplayWeight(prevBest.weightKg, profile.weightUnit)}${profile.weightUnit} `
                            : ''}
                          ×{' '}
                          {defItem?.trackingMode === 'time'
                            ? `${prevBest.durationSec ?? defItem.targetDurationSec ?? 45}${bi('秒', 's')}`
                            : `${prevBest.reps ?? defItem?.targetReps ?? 12}${bi('下', ' reps')}`}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    {defItem?.trackingMode === 'time' && (
                      <button
                        type="button"
                        onClick={() =>
                          startHoldTimer(defItem.targetDurationSec ?? 45)
                        }
                        className="px-2 py-1 rounded-lg bg-[var(--info-soft)] border border-[var(--info)]/40 text-[var(--info)] text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Clock className="w-3 h-3" />
                        <span>
                          {bi('計時', 'Timer')} {defItem.targetDurationSec ?? 45}s
                        </span>
                      </button>
                    )}

                    {matchedEx && (
                      <button
                        type="button"
                        onClick={() => setDetailExercise(matchedEx)}
                        className="px-2 py-1 rounded-lg btn-ghost text-[11px] inline-flex items-center gap-1"
                      >
                        <Info className="w-3 h-3 text-[var(--accent)]" />
                        <span>{bi('姿勢要領', 'Form Guide')}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Equipment selector pill for easy bodyweight -> dumbbell -> barbell progression */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-lg p-0.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                    {(['bodyweight', 'dumbbell', 'barbell'] as const).map((eq) => (
                      <button
                        key={eq}
                        type="button"
                        onClick={() => setEquipmentMode(lex.exerciseItemId, eq)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                          lex.equipment === eq
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {eqShortLabel(eq)}
                      </button>
                    ))}
                  </div>

                  {defItem?.weightProgressionTipZh && (
                    <div className="text-[11px] text-[var(--text-secondary)] flex items-start gap-1 flex-1 min-w-[200px]">
                      <Sparkles className="w-3 h-3 text-[var(--accent)] shrink-0 mt-0.5" />
                      <span>{defItem.weightProgressionTipZh}</span>
                    </div>
                  )}
                </div>

                {defItem?.formCueZh && !defItem.weightProgressionTipZh && (
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {bi('要領：', 'Cue: ')}
                    {defItem.formCueZh}
                  </div>
                )}

                {defItem?.commonMistakeZh && (
                  <div className="text-[11px] text-[var(--warn)]">
                    ⚠️ {bi('避雷注意：', 'Avoid: ')}
                    {defItem.commonMistakeZh}
                  </div>
                )}

                {/* Sets */}
                <div className="space-y-1.5">
                  <div className="grid grid-cols-12 gap-1.5 text-[10px] text-[var(--text-muted)] px-1">
                    <div className="col-span-2">{bi('組別', 'Set')}</div>
                    <div className="col-span-4 text-center">
                      {bi(`負重 (${profile.weightUnit} · 0=徒手)`, `Load (${profile.weightUnit} · 0=BW)`)}
                    </div>
                    <div className="col-span-4 text-center">
                      {defItem?.trackingMode === 'time'
                        ? bi('維持秒數 (s)', 'Hold Time (s)')
                        : bi('完成次數', 'Reps')}
                    </div>
                    <div className="col-span-2 text-right">{bi('完成', 'Done')}</div>
                  </div>

                  {lex.sets.map((s, sIdx) => {
                    const dispW = toDisplayWeight(s.weightKg, profile.weightUnit);
                    const isTime = defItem?.trackingMode === 'time';
                    return (
                      <div
                        key={s.id}
                        className={`grid grid-cols-12 gap-1.5 items-center p-1.5 rounded-xl border ${
                          s.completed
                            ? 'bg-[var(--ok-soft)] border-[var(--ok)]/40'
                            : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                        }`}
                      >
                        <div className="col-span-2 flex items-center gap-1">
                          <span className="font-mono-num text-xs font-bold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)]">
                            #{sIdx + 1}
                          </span>
                          {lex.sets.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeSetRow(lex.exerciseItemId, s.id)}
                              className="text-[var(--text-muted)] hover:text-[var(--danger)] p-0.5"
                              aria-label={bi('刪除此組', 'Remove set')}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        <div className="col-span-4">
                          <NumericCellInput
                            mode="decimal"
                            value={dispW}
                            min={0}
                            max={300}
                            placeholder={bi('0 (徒手)', '0 (BW)')}
                            ariaLabel={`${displayExName} ${bi(`第 ${sIdx + 1} 組負重`, `Set ${sIdx + 1} load`)}`}
                            onCommit={(val) =>
                              patchSet(lex.exerciseItemId, s.id, {
                                weightKg: fromInputWeight(val ?? 0, profile.weightUnit),
                              })
                            }
                            className="w-full h-8 text-center font-mono-num text-xs font-bold rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                          />
                        </div>

                        <div className="col-span-4">
                          <NumericCellInput
                            mode="integer"
                            value={isTime ? s.durationSec ?? 45 : s.reps ?? 12}
                            min={1}
                            max={600}
                            ariaLabel={`${displayExName} ${bi(
                              `第 ${sIdx + 1} 組${isTime ? '秒數' : '次數'}`,
                              `Set ${sIdx + 1} ${isTime ? 'seconds' : 'reps'}`
                            )}`}
                            onCommit={(val) =>
                              patchSet(
                                lex.exerciseItemId,
                                s.id,
                                isTime
                                  ? { durationSec: val ?? 45 }
                                  : { reps: val ?? 12 }
                              )
                            }
                            className="w-full h-8 text-center font-mono-num text-xs font-bold rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                          />
                        </div>

                        <div className="col-span-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              patchSet(lex.exerciseItemId, s.id, {
                                completed: !s.completed,
                              })
                            }
                            className={`h-8 w-full rounded-lg flex items-center justify-center font-bold transition ${
                              s.completed
                                ? 'bg-[var(--ok)] text-black'
                                : 'bg-[var(--bg-elevated)] border border-[var(--border-strong)] text-[var(--text-secondary)]'
                            }`}
                            aria-label={bi('標記完成此組', 'Mark set completed')}
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => addSetRow(lex.exerciseItemId)}
                  className="px-2.5 py-1 rounded-lg btn-ghost text-[11px] inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>{bi('加一組', '+ Add Set')}</span>
                </button>
              </div>
            );
          })}

          <div className="space-y-1.5">
            <label className="text-[11px] text-[var(--text-secondary)] block">
              {bi(
                '今日跟練筆記（肩頸放鬆感／這次多拿了 2kg 的手感...）',
                'Session Notes (neck/shoulder relief, added weight feel...)'
              )}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={bi(
                '記下今天的體態感受或下次預計加重的動作...',
                'Note posture improvements or next weight increase...'
              )}
              className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-2.5 text-xs"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex gap-2">
          <button
            type="button"
            onClick={() => {
              stopHoldTimer();
              onClose();
            }}
            className="px-4 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
          >
            {bi('暫不儲存離開', 'Leave Without Saving')}
          </button>
          <button
            type="button"
            onClick={handleFinishAndSave}
            className="flex-1 py-2.5 rounded-xl btn-accent text-sm font-bold"
          >
            {bi(
              `完成本次跟練並儲存紀錄（${totalCompletedSets} 組）`,
              `Finish & Save Session (${totalCompletedSets} sets)`
            )}
          </button>
        </div>
      </div>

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
    </div>
  );
};
