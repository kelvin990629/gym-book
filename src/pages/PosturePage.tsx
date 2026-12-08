import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Edit3,
  Film,
  HeartHandshake,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ExerciseDetailModal } from '../components/ExerciseDetailModal';
import { ExerciseThumbnail } from '../components/ExerciseThumbnail';
import { VideoFollowAlongModal } from '../components/VideoFollowAlongModal';
import { VideoImportModal } from '../components/VideoImportModal';
import {
  getLocalizedHomeStarterGuide,
  getLocalizedPostureIssues,
  getLocalizedProgressionLadders,
  getPostureIssueLabel,
} from '../data/postureGuides';
import { db } from '../db/database';
import { getExerciseSubtitle, getExerciseTitle, useLanguage } from '../i18n';
import {
  AppTab,
  Exercise,
  ExerciseOverride,
  PostureIssueId,
  Routine,
  RoutineDay,
  UserProfile,
  VideoWorkout,
  VideoWorkoutLog,
} from '../types';
import { formatDuration, toDisplayWeight } from '../utils/metrics';

interface PosturePageProps {
  allExercises: Exercise[];
  allExercisesMap: Record<string, Exercise>;
  overridesMap: Record<string, ExerciseOverride>;
  profile: UserProfile;
  videoWorkouts: VideoWorkout[];
  videoLogs: VideoWorkoutLog[];
  onSaveOverride: (
    exerciseId: string,
    next: Partial<ExerciseOverride>
  ) => Promise<void>;
  onStartDayWorkout: (routine: Routine, day: RoutineDay) => Promise<void>;
  onNavigate: (tab: AppTab) => void;
}

type PostureSubTab = 'videos' | 'posture' | 'home_weights';

export const PosturePage: React.FC<PosturePageProps> = ({
  allExercises,
  allExercisesMap,
  overridesMap,
  profile,
  videoWorkouts,
  videoLogs,
  onSaveOverride,
  onStartDayWorkout,
  onNavigate,
}) => {
  const { lang, locale, bi } = useLanguage();
  const [subTab, setSubTab] = useState<PostureSubTab>('videos');
  const [selectedIssueId, setSelectedIssueId] =
    useState<PostureIssueId>('rounded_shoulders');
  const [detailExercise, setDetailExercise] = useState<Exercise | null>(null);

  // Modals
  const [importModalTarget, setImportModalTarget] = useState<
    VideoWorkout | 'new' | null
  >(null);
  const [activeVideoWorkout, setActiveVideoWorkout] =
    useState<VideoWorkout | null>(null);
  const [confirmDeleteVideo, setConfirmDeleteVideo] =
    useState<VideoWorkout | null>(null);
  const [confirmDeleteLogId, setConfirmDeleteLogId] = useState<string | null>(
    null
  );
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const postureIssues = useMemo(() => getLocalizedPostureIssues(lang), [lang]);
  const progressionLadders = useMemo(
    () => getLocalizedProgressionLadders(lang),
    [lang]
  );
  const starterGuide = useMemo(() => getLocalizedHomeStarterGuide(lang), [lang]);

  const selectedIssue = useMemo(
    () => postureIssues.find((i) => i.id === selectedIssueId) ?? postureIssues[0],
    [postureIssues, selectedIssueId]
  );

  const weightedLogCount = useMemo(
    () => videoLogs.filter((l) => l.usedAddedWeight).length,
    [videoLogs]
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 4000);
  };

  const eqLabelShort = (eq: 'bodyweight' | 'dumbbell' | 'barbell') => {
    if (eq === 'bodyweight') return bi('徒手', 'Bodyweight');
    if (eq === 'dumbbell') return bi('啞鈴', 'Dumbbell');
    return bi('槓鈴', 'Barbell');
  };

  const handleConvertVideoToRoutine = async (vw: VideoWorkout) => {
    const now = Date.now();
    const customToSave: Exercise[] = [];
    const items = vw.exercises.map((item, idx) => {
      let exerciseId = item.matchedExerciseId;
      if (!exerciseId) {
        const customId = `custom_vw_${now}_${idx}`;
        exerciseId = customId;
        customToSave.push({
          id: customId,
          nameZh: item.nameZh,
          nameEn: item.nameEn || item.nameZh,
          groupId: 'back',
          primaryMuscles: ['upper_back'],
          secondaryMuscles: ['transverse_core'],
          equipment: item.equipment,
          isCompound: false,
          resistanceProfile: 'midrange',
          difficulty: 'beginner',
          movementPattern: 'external_rotation',
          formSteps: {
            setupZh: [
              bi(
                '參照原影片教學準備站姿／仰臥起始姿勢。',
                'Set up your standing or supine start position per the source video.'
              ),
            ],
            executionZh: [
              item.formCueZh ||
                bi(
                  '控制速度完成目標動作，避免聳肩或下腰代償。',
                  'Move with steady control, avoiding shoulder shrugs or lower-back arch.'
                ),
            ],
            breathingZh: bi(
              '發力時慢吐氣、回放時吸氣。',
              'Exhale slowly during effort, inhale on release.'
            ),
            cueZh:
              item.formCueZh ||
              bi(
                '保持脊椎中立與肩頸放鬆。',
                'Maintain neutral spine and keep neck/traps relaxed.'
              ),
          },
          commonErrors: [
            {
              mistakeZh:
                item.commonMistakeZh ||
                bi(
                  '速度過快或使用過大重量導致代償',
                  'Rushing reps or overloading causing compensation'
                ),
              whyBadZh: bi(
                '目標肌群刺激減少且肩頸／腰部緊繃。',
                'Reduces target muscle activation and tightens neck/lower back.'
              ),
              riskLevel: 'medium',
              fixZh: bi(
                '減慢動作節奏或改回較輕重量／純徒手。',
                'Slow the tempo or drop back to lighter dumbbells / bodyweight.'
              ),
            },
          ],
          substitutes: [],
          youtubeQueryZh: `${item.nameZh} 教學`,
          youtubeQueryEn: `${item.nameEn || item.nameZh} form`,
          isCustom: true,
        });
      }

      const targetRep =
        item.trackingMode === 'time'
          ? item.targetDurationSec ?? 45
          : item.targetReps ?? 12;

      return {
        id: `ri_${now}_${idx}`,
        exerciseId,
        sets: item.sets,
        repMin: targetRep,
        repMax: targetRep,
        targetRir: 2,
        restSec: 45,
        defaultSetType: 'working' as const,
        note:
          item.trackingMode === 'time'
            ? bi(`影片計時秒數 (${targetRep}s)`, `Timed video hold (${targetRep}s)`)
            : item.weightProgressionTipZh,
      };
    });

    if (customToSave.length > 0) {
      await db.customExercises.bulkPut(customToSave);
    }

    const routine: Routine = {
      id: `routine_vw_${now}`,
      name: `${bi('影片轉存', 'Video Routine')} · ${vw.title}`,
      descriptionZh: bi(
        `由線上跟練影片轉換（原網址：${vw.videoUrl}），支援在課表調整組數並用「即時紀錄」追蹤啞鈴／槓鈴加重！`,
        `Converted from follow-along video (${vw.videoUrl}). Adjust sets or track dumbbell/barbell overload in Live Workout!`
      ),
      goal: 'hypertrophy',
      daysPerWeek: 1,
      isTemplate: false,
      createdAt: now,
      updatedAt: now,
      days: [
        {
          id: `day_vw_${now}`,
          name: vw.title,
          focusZh: bi('影片跟練轉存課表', 'Imported Video Routine'),
          exercises: items,
        },
      ],
    };

    await db.routines.put(routine);
    showToast(
      bi(
        `已將「${vw.title}」轉存為正式課表！可到「課表規劃」開始紀錄。`,
        `Converted "${vw.title}" to a saved routine in Planner!`
      )
    );
  };

  const handleLaunchPostureRoutine = async (issue = selectedIssue) => {
    const now = Date.now();
    const issueLabel = getPostureIssueLabel(issue.id, lang);
    const day: RoutineDay = {
      id: `posture_day_${issue.id}`,
      name: `${bi('體態矯正', 'Posture Rehab')} · ${issueLabel}`,
      focusZh: issue.subtitle,
      exercises: issue.recommendedItems.map((it, idx) => ({
        id: `pi_${now}_${idx}`,
        exerciseId: it.exerciseId,
        sets: it.sets,
        repMin: it.repMin,
        repMax: it.repMax,
        targetRir: 2,
        restSec: it.restSec,
        defaultSetType: 'working',
        note: it.note,
      })),
    };

    const virtualRoutine: Routine = {
      id: `virtual_posture_${issue.id}`,
      name: bi(
        `每日體態矯正 (${issue.dailyMinutes}分鐘)`,
        `Daily Posture Session (${issue.dailyMinutes} min)`
      ),
      descriptionZh: issue.subtitle,
      goal: 'hypertrophy',
      daysPerWeek: 3,
      days: [day],
      createdAt: now,
      updatedAt: now,
    };

    await onStartDayWorkout(virtualRoutine, day);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            {bi('體態矯正與線上影片跟練室', 'Posture Studio & Video Follow-Along')}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {bi(
              '貼上 YouTube 跟練影片自動拆解動作清單、即時跟練計時，並無痛追蹤從「徒手」到「居家啞鈴／槓鈴」的每一次加重成長',
              'Import workout video links to extract checklists & timers, and track progression from bodyweight to home dumbbells & barbells'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setImportModalTarget('new')}
          className="px-3.5 py-2.5 rounded-xl btn-accent text-xs font-bold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{bi('匯入跟練影片', 'Import Video')}</span>
        </button>
      </div>

      {toastMsg && (
        <div className="rounded-xl bg-[var(--ok-soft)] border border-[var(--ok)]/40 text-[var(--ok)] px-3.5 py-2.5 text-xs flex items-center justify-between gap-2">
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => onNavigate('planner')}
            className="font-bold underline shrink-0"
          >
            {bi('前往課表規劃', 'Open Planner')}
          </button>
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => setSubTab('videos')}
          className={`py-2 px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
            subTab === 'videos'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <Film className="w-3.5 h-3.5" />
          <span>
            {bi(`影片跟練 (${videoWorkouts.length})`, `Videos (${videoWorkouts.length})`)}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('posture')}
          className={`py-2 px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
            subTab === 'posture'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <HeartHandshake className="w-3.5 h-3.5" />
          <span>{bi('體態矯正專區', 'Posture Rehab')}</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('home_weights')}
          className={`py-2 px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
            subTab === 'home_weights'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <Dumbbell className="w-3.5 h-3.5" />
          <span>{bi('徒手→啞鈴槓鈴', 'Home Weights')}</span>
        </button>
      </div>

      {/* === Sub-tab 1: Saved Follow-Along Videos & History === */}
      {subTab === 'videos' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="surface-card p-3">
              <div className="text-[11px] text-[var(--text-secondary)]">
                {bi('已匯入影片課表', 'Saved Video Routines')}
              </div>
              <div className="font-mono-num text-xl font-bold mt-0.5">
                {videoWorkouts.length}
              </div>
            </div>
            <div className="surface-card p-3">
              <div className="text-[11px] text-[var(--text-secondary)]">
                {bi('累計跟練打卡', 'Sessions Logged')}
              </div>
              <div className="font-mono-num text-xl font-bold mt-0.5">
                {videoLogs.length} {bi('次', '')}
              </div>
            </div>
            <div className="surface-card p-3">
              <div className="text-[11px] text-[var(--text-secondary)]">
                {bi('加負重進階場次', 'Weighted Sessions')}
              </div>
              <div className="font-mono-num text-xl font-bold mt-0.5 text-[var(--accent)]">
                {weightedLogCount} {bi('次', '')}
              </div>
            </div>
          </div>

          {videoWorkouts.length === 0 ? (
            <div className="surface-card p-6 sm:p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mx-auto">
                <Film className="w-6 h-6" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h2 className="font-bold text-base">
                  {bi(
                    '把喜歡的線上跟練影片存進專屬訓練表！',
                    'Save Your Favorite Online Follow-Along Videos!'
                  )}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {bi(
                    '只要貼上 YouTube 影片網址＋影片簡介時間軸（免 API Key 即時解析），系統就會拆出動作清單與時間點跳轉、內建秒數倒數計時，還能讓她在每個動作隨時紀錄「徒手 → 1–5kg 啞鈴 → 槓鈴」的進步重量！',
                    'Paste any YouTube URL and its description chapters (zero API keys needed) to build an interactive checklist with timestamps, hold timers, and progression tracking from bodyweight to dumbbells & barbells.'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setImportModalTarget('new')}
                  className="px-4 py-2.5 rounded-xl btn-accent text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>{bi('立刻匯入第一支跟練影片', 'Import Your First Video')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('posture')}
                  className="px-4 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
                >
                  {bi('先瀏覽內建體態矯正課表', 'Browse Posture Rehab Guides')}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {videoWorkouts.map((vw) => {
                const logsForVw = videoLogs
                  .filter((l) => l.videoWorkoutId === vw.id)
                  .sort((a, b) => b.completedAt - a.completedAt);
                const lastLog = logsForVw[0];
                const eqSet = Array.from(
                  new Set(vw.exercises.map((e) => e.equipment))
                );

                return (
                  <div
                    key={vw.id}
                    className="surface-card p-3.5 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start gap-3">
                        {vw.youtubeId ? (
                          <img
                            src={`https://i.ytimg.com/vi/${vw.youtubeId}/hqdefault.jpg`}
                            alt={vw.title}
                            className="w-24 h-16 rounded-lg object-cover bg-[#0D1117] border border-[var(--border-subtle)] shrink-0"
                          />
                        ) : (
                          <div className="w-24 h-16 rounded-lg bg-[#0D1117] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                            <Film className="w-6 h-6 text-[var(--accent)]" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1 space-y-1">
                          <h3 className="font-bold text-sm leading-snug line-clamp-2">
                            {vw.title}
                          </h3>
                          {vw.channelName && (
                            <div className="text-[11px] text-[var(--text-secondary)] truncate">
                              {vw.channelName}
                            </div>
                          )}
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {vw.exercises.length} {bi('個動作', 'exercises')} ·{' '}
                            {bi('跟練', 'Done')} {logsForVw.length} {bi('次', 'x')}
                            {lastLog
                              ? ` · ${bi('上次', 'Last')} ${new Date(
                                  lastLog.completedAt
                                ).toLocaleDateString(locale)}`
                              : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {vw.postureTags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded bg-[var(--info-soft)] text-[var(--info)] text-[10px] font-semibold"
                          >
                            {getPostureIssueLabel(tag, lang)}
                          </span>
                        ))}
                        {eqSet.map((eq) => (
                          <span
                            key={eq}
                            className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)] text-[10px]"
                          >
                            {eqLabelShort(eq)}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
                      <button
                        type="button"
                        onClick={() => setActiveVideoWorkout(vw)}
                        className="flex-1 py-2 px-3 rounded-xl btn-accent text-xs font-bold inline-flex items-center justify-center gap-1"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{bi('開始跟練', 'Start Follow-Along')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConvertVideoToRoutine(vw)}
                        className="px-2.5 py-2 rounded-xl btn-ghost text-xs inline-flex items-center gap-1"
                        title={bi(
                          '轉存為一般課表，方便在課表規劃調整與用正式訓練器紀錄',
                          'Save as a Planner routine'
                        )}
                      >
                        <CalendarPlus className="w-3.5 h-3.5 text-[var(--info)]" />
                        <span>{bi('轉存課表', 'To Planner')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setImportModalTarget(vw)}
                        className="p-2 rounded-xl btn-ghost"
                        title={bi('編輯影片動作', 'Edit video')}
                        aria-label={bi('編輯影片動作', 'Edit video')}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteVideo(vw)}
                        className="p-2 rounded-xl btn-ghost text-[var(--danger)]"
                        title={bi('刪除影片課表', 'Delete video')}
                        aria-label={bi('刪除影片課表', 'Delete video')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Video Workout Logs History */}
          {videoLogs.length > 0 && (
            <div className="surface-card p-4 space-y-3">
              <h2 className="font-bold text-sm">
                {bi('最近影片跟練紀錄與重量進階軌跡', 'Recent Video Sessions & Resistance Log')}
              </h2>
              <div className="space-y-2">
                {videoLogs.slice(0, 10).map((log) => {
                  const open = expandedLogId === log.id;
                  return (
                    <div key={log.id} className="elevated-panel p-3 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedLogId(open ? null : log.id)}
                          className="text-left flex-1 min-w-0 flex items-center gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold truncate flex items-center gap-1.5">
                              <span>{log.videoTitle}</span>
                              {log.usedAddedWeight && (
                                <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-bold">
                                  {bi('有加負重', 'Added Load')}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[var(--text-secondary)]">
                              {new Date(log.completedAt).toLocaleString(locale)} ·{' '}
                              {formatDuration(log.durationSec)} ·{' '}
                              {bi(
                                `完成 ${log.totalCompletedSets} 組`,
                                `${log.totalCompletedSets} sets done`
                              )}
                            </div>
                          </div>
                          {open ? (
                            <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteLogId(log.id)}
                          className="p-1.5 rounded-lg btn-ghost text-[var(--danger)] shrink-0"
                          title={bi('刪除跟練紀錄', 'Delete session log')}
                          aria-label={bi('刪除跟練紀錄', 'Delete session log')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {open && (
                        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5 text-[11px]">
                          {log.note && (
                            <p className="text-[var(--info)] bg-[var(--bg-surface)] px-2.5 py-1.5 rounded-lg">
                              {bi('心得：', 'Note: ')}
                              {log.note}
                            </p>
                          )}
                          {log.exercises.map((ex) => {
                            const done = ex.sets.filter((s) => s.completed);
                            if (done.length === 0) return null;
                            const matchedDef = ex.matchedExerciseId
                              ? allExercisesMap[ex.matchedExerciseId]
                              : undefined;
                            return (
                              <div
                                key={ex.exerciseItemId}
                                className="flex flex-wrap items-baseline justify-between gap-2 bg-[var(--bg-surface)] px-2.5 py-1.5 rounded-lg"
                              >
                                <span className="font-semibold">
                                  {matchedDef ? getExerciseTitle(matchedDef, lang) : ex.nameZh} (
                                  {eqLabelShort(ex.equipment)})
                                </span>
                                <span className="font-mono-num text-[var(--text-secondary)]">
                                  {done
                                    .map((s) => {
                                      const wStr =
                                        s.weightKg > 0
                                          ? `${toDisplayWeight(
                                              s.weightKg,
                                              profile.weightUnit
                                            )}${profile.weightUnit}×`
                                          : `${bi('徒手 ', 'BW ')}`;
                                      const vStr =
                                        s.durationSec !== undefined
                                          ? `${s.durationSec}s`
                                          : `${s.reps ?? 12} ${bi('下', 'reps')}`;
                                      return `${wStr}${vStr}`;
                                    })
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
        </div>
      )}

      {/* === Sub-tab 2: Posture Correction Zone === */}
      {subTab === 'posture' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {postureIssues.map((issue) => {
              const active = issue.id === selectedIssue.id;
              return (
                <button
                  key={issue.id}
                  type="button"
                  onClick={() => setSelectedIssueId(issue.id)}
                  className={`p-3 rounded-xl border text-left transition ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                      : 'surface-card hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="font-bold text-xs sm:text-sm">
                    {getPostureIssueLabel(issue.id, lang)}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-1 line-clamp-2">
                    {issue.subtitle}
                  </div>
                  <div className="text-[10px] font-mono-num text-[var(--accent)] mt-1.5 font-semibold">
                    {bi(
                      `約 ${issue.dailyMinutes} 分鐘日常處方`,
                      `~${issue.dailyMinutes} min daily routine`
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Issue Breakdown + Actionable Exercises */}
          <div className="surface-card p-4 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 flex-1 min-w-[220px]">
                <h2 className="font-bold text-base">{selectedIssue.title}</h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  <strong>{bi('自我快速檢測：', 'Quick Self-Check: ')}</strong>
                  {selectedIssue.selfCheck}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleLaunchPostureRoutine(selectedIssue)}
                className="px-4 py-2.5 rounded-xl btn-accent text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{bi('一鍵開始此體態訓練', 'Start Posture Routine')}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-[var(--warn-soft)] border border-[var(--warn)]/30 p-3 space-y-1">
                <div className="font-bold text-[var(--warn)]">
                  {bi('需要放鬆／伸展的緊繃肌群', 'Tight Muscles to Stretch / Release')}
                </div>
                <p className="text-[var(--text-primary)] leading-relaxed">
                  {selectedIssue.tightMuscles}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--ok-soft)] border border-[var(--ok)]/30 p-3 space-y-1">
                <div className="font-bold text-[var(--ok)]">
                  {bi('需要喚醒／強化的無力肌群', 'Weak Muscles to Strengthen')}
                </div>
                <p className="text-[var(--text-primary)] leading-relaxed">
                  {selectedIssue.weakMuscles}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-xs text-[var(--text-secondary)]">
                {bi(
                  '精選矯正處方動作（點擊卡片可查看圖解、呼吸與常見代償修正）',
                  'Prescribed Corrective Drills (Tap any exercise for form cues & common mistake fixes)'
                )}
              </div>
              <div className="space-y-2">
                {selectedIssue.recommendedItems.map((it, idx) => {
                  const ex = allExercisesMap[it.exerciseId];
                  if (!ex) return null;
                  return (
                    <button
                      key={it.exerciseId}
                      type="button"
                      onClick={() => setDetailExercise(ex)}
                      className="w-full text-left elevated-panel p-3 hover:border-[var(--accent)] transition flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ExerciseThumbnail exercise={ex} size="sm" />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num text-[11px] text-[var(--text-muted)]">
                              #{idx + 1}
                            </span>
                            <span className="font-bold text-sm truncate">
                              {getExerciseTitle(ex, lang)}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)] truncate">
                            {it.note}
                          </div>
                        </div>
                      </div>
                      <div className="text-right font-mono-num text-xs shrink-0">
                        <div className="font-bold text-[var(--accent)]">
                          {it.sets} {bi('組', 'x')} × {it.repMin}-{it.repMax}
                        </div>
                        <div className="text-[10px] text-[var(--text-muted)]">
                          {bi('休', 'Rest')} {it.restSec}s
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === Sub-tab 3: Home Bodyweight -> Dumbbell -> Barbell Progression === */}
      {subTab === 'home_weights' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--info)]/35 bg-[var(--info-soft)] p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="font-bold text-sm text-[var(--info)] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>{starterGuide.title}</span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="px-3 py-1.5 rounded-lg btn-accent text-xs font-bold inline-flex items-center gap-1"
              >
                <span>
                  {bi('查看完整 2 套居家課表範本', 'View Full Home Routine Templates')}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <ul className="space-y-1.5 leading-relaxed text-[var(--text-primary)]">
              {starterGuide.tips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            {progressionLadders.map((ladder) => {
              const bwEx = allExercisesMap[ladder.bodyweightId];
              const dbEx = allExercisesMap[ladder.dumbbellId];
              const bbEx = allExercisesMap[ladder.barbellId];

              const stages = [
                {
                  badge: bi('Lv.1 徒手打底', 'Lv.1 Bodyweight Base'),
                  badgeCls: 'bg-[var(--ok-soft)] text-[var(--ok)]',
                  ex: bwEx,
                  note: ladder.bodyweightNote,
                },
                {
                  badge: bi('Lv.2 居家啞鈴', 'Lv.2 Home Dumbbell'),
                  badgeCls: 'bg-[var(--info-soft)] text-[var(--info)]',
                  ex: dbEx,
                  note: ladder.dumbbellNote,
                },
                {
                  badge: bi('Lv.3 居家槓鈴', 'Lv.3 Home Barbell'),
                  badgeCls: 'bg-[var(--accent-soft)] text-[var(--accent)]',
                  ex: bbEx,
                  note: ladder.barbellNote,
                },
              ];

              return (
                <div key={ladder.id} className="surface-card p-4 space-y-3">
                  <div>
                    <h3 className="font-bold text-sm sm:text-base">
                      {ladder.title}
                    </h3>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {bi('體態核心目的：', 'Postural Focus: ')}
                      {ladder.focusPosture}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {stages.map((st) => {
                      if (!st.ex) return null;
                      const stSub = getExerciseSubtitle(st.ex, lang);
                      return (
                        <button
                          key={`${ladder.id}_${st.badge}`}
                          type="button"
                          onClick={() => setDetailExercise(st.ex!)}
                          className="elevated-panel p-3 text-left hover:border-[var(--accent)] transition flex flex-col justify-between gap-2"
                        >
                          <div className="space-y-2">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${st.badgeCls}`}
                            >
                              {st.badge}
                            </span>
                            <div className="flex items-center gap-2.5">
                              <ExerciseThumbnail exercise={st.ex} size="sm" />
                              <div className="min-w-0">
                                <div className="font-bold text-xs leading-snug">
                                  {getExerciseTitle(st.ex, lang)}
                                </div>
                                {stSub && (
                                  <div className="text-[10px] text-[var(--text-secondary)] truncate">
                                    {stSub}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed pt-1 border-t border-[var(--border-subtle)]">
                            {st.note}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modals */}
      {importModalTarget && (
        <VideoImportModal
          initial={importModalTarget === 'new' ? undefined : importModalTarget}
          allExercises={allExercises}
          allExercisesMap={allExercisesMap}
          profile={profile}
          onSaved={() => {
            setImportModalTarget(null);
            showToast(
              bi(
                '已儲存線上影片跟練課表！隨時按「開始跟練」打卡紀錄。',
                'Saved online video routine! Tap Start Follow-Along anytime.'
              )
            );
          }}
          onClose={() => setImportModalTarget(null)}
        />
      )}

      {activeVideoWorkout && (
        <VideoFollowAlongModal
          workout={activeVideoWorkout}
          previousLogs={videoLogs}
          allExercisesMap={allExercisesMap}
          overridesMap={overridesMap}
          profile={profile}
          onSaveOverride={onSaveOverride}
          onSavedLog={(savedLog) => {
            setActiveVideoWorkout(null);
            showToast(
              bi(
                `漂亮完成「${savedLog.videoTitle}」共 ${savedLog.totalCompletedSets} 組跟練！`,
                `Finished "${savedLog.videoTitle}" (${savedLog.totalCompletedSets} sets logged)!`
              )
            );
          }}
          onClose={() => setActiveVideoWorkout(null)}
        />
      )}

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

      {confirmDeleteVideo && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="surface-card w-full max-w-sm rounded-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-bold text-base">
                  {bi('刪除影片課表', 'Delete Video Routine')}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {bi(
                    `確定刪除「${confirmDeleteVideo.title}」嗎？（不會刪除過去已儲存的跟練歷史紀錄）`,
                    `Delete "${confirmDeleteVideo.title}"? (Previously saved session logs will stay intact.)`
                  )}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteVideo(null)}
                className="flex-1 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
              >
                {bi('取消', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDeleteVideo.id;
                  setConfirmDeleteVideo(null);
                  await db.videoWorkouts.delete(id);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[var(--danger)] text-white text-xs font-bold"
              >
                {bi('確定刪除', 'Delete')}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmDeleteLogId && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="surface-card w-full max-w-sm rounded-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-bold text-base">
                  {bi('刪除跟練歷史', 'Delete Video Log')}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {bi('確定要刪除此筆影片跟練紀錄嗎？', 'Remove this follow-along session record?')}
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
                  await db.videoLogs.delete(id);
                }}
                className="flex-1 py-2.5 rounded-xl bg-[var(--danger)] text-white text-xs font-bold"
              >
                {bi('確定刪除', 'Delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
