import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Calculator,
  CalendarRange,
  CheckCircle2,
  Dumbbell,
  GraduationCap,
  Play,
  PlayCircle,
  RefreshCw,
  Watch,
  X,
} from 'lucide-react';
import { OnboardingModal } from './components/OnboardingModal';
import { PlateCalculatorModal } from './components/PlateCalculatorModal';
import { PwaInstallBanner } from './components/PwaInstallBanner';
import { RestTimerBar } from './components/RestTimerBar';
import { BUILT_IN_EXERCISES } from './data/exercises';
import { getDayNameById } from './data/templatesEn';
import { db, DEFAULT_USER_PROFILE, ensureDatabaseSeeded } from './db/database';
import { getStoredLanguage, LanguageProvider } from './i18n';
import { AtlasPage } from './pages/AtlasPage';
import {
  AppLanguage,
  AppTab,
  Exercise,
  ExerciseOverride,
  Routine,
  RoutineDay,
} from './types';
import {
  extractImportHealthPayload,
  parseAppleHealthImport,
  saveAppleHealthImport,
} from './utils/appleHealth';
import { applyAppUpdate, usePwaState } from './utils/pwa';
import { buildActiveSessionFromDay } from './utils/session';
import {
  computeRemainingSeconds,
  playRestCompleteChime,
  requestScreenWakeLock,
  unlockAudioContext,
  WakeLockController,
} from './utils/timer';

const PosturePage = lazy(() =>
  import('./pages/PosturePage').then((m) => ({ default: m.PosturePage }))
);
const PlannerPage = lazy(() =>
  import('./pages/PlannerPage').then((m) => ({ default: m.PlannerPage }))
);
const WorkoutPage = lazy(() =>
  import('./pages/WorkoutPage').then((m) => ({ default: m.WorkoutPage }))
);
const ProgressPage = lazy(() =>
  import('./pages/ProgressPage').then((m) => ({ default: m.ProgressPage }))
);
const MethodsAndSettingsPage = lazy(() =>
  import('./pages/MethodsAndSettingsPage').then((m) => ({
    default: m.MethodsAndSettingsPage,
  }))
);

const VALID_TABS: AppTab[] = [
  'atlas',
  'posture',
  'planner',
  'workout',
  'progress',
  'methods',
];

function getTabFromHash(): AppTab {
  const hash = window.location.hash;
  if (/^#\/?importHealth(?:[?=]|$)/i.test(hash.trim())) {
    return 'progress';
  }
  const clean = hash.replace(/^#\/?/, '') as AppTab;
  return VALID_TABS.includes(clean) ? clean : 'atlas';
}

export function App() {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<AppTab>(getTabFromHash);
  const [plateModalOpen, setPlateModalOpen] = useState(false);
  const [pendingStart, setPendingStart] = useState<{
    routine: Routine;
    day: RoutineDay;
  } | null>(null);
  const [watchImportBanner, setWatchImportBanner] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [progressSubTabReq, setProgressSubTabReq] = useState<{
    tab: 'cardio' | 'body' | 'history';
    nonce: number;
  } | null>(null);

  const pwaState = usePwaState();

  const [restEndAt, setRestEndAt] = useState<number | null>(null);
  const [restRemaining, setRestRemaining] = useState(0);
  const [restTotal, setRestTotal] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const prevRemainingRef = useRef(0);
  const wakeLockRef = useRef<WakeLockController | null>(null);
  const handlingImportRef = useRef(false);

  useEffect(() => {
    void ensureDatabaseSeeded().then(() => setReady(true));
  }, []);

  useEffect(() => {
    const onHash = () => setTab(getTabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = (next: AppTab) => {
    setTab(next);
    if (window.location.hash !== `#/${next}`) {
      window.location.hash = `#/${next}`;
    }
  };

  // Live IndexedDB queries
  const profileQuery = useLiveQuery(() => db.profile.get('default'), []);
  const profile = profileQuery ?? DEFAULT_USER_PROFILE;
  const lang: AppLanguage = profile.language ?? getStoredLanguage();
  const bi = (zh: string, en: string) => (lang === 'en' ? en : zh);

  // Auto-import Apple Watch / Health metrics passed via #importHealth?... URL from iOS Shortcuts
  useEffect(() => {
    if (!ready) return;

    const processUrlImport = async () => {
      if (handlingImportRef.current) return;
      const raw = extractImportHealthPayload(
        window.location.hash,
        window.location.search
      );
      if (raw === null) return;

      handlingImportRef.current = true;
      try {
        const latestProfile =
          (await db.profile.get('default')) ?? DEFAULT_USER_PROFILE;
        const activeLang: AppLanguage =
          latestProfile.language ?? getStoredLanguage();
        const parsed = parseAppleHealthImport(raw);

        if (!parsed) {
          setWatchImportBanner({
            type: 'err',
            text:
              activeLang === 'en'
                ? 'Could not read Apple Watch / Health data from URL. Open Settings to check your Shortcut template.'
                : '無法從網址解析 Apple Watch / 健康數據，請至「設定」確認捷徑欄位格式。',
          });
        } else {
          const res = await saveAppleHealthImport(parsed, latestProfile);
          setWatchImportBanner({
            type: 'ok',
            text: activeLang === 'en' ? res.summaryEn : res.summaryZh,
          });
          setProgressSubTabReq({
            tab: res.targetSubTab,
            nonce: Date.now(),
          });
        }

        setTab('progress');
        window.history.replaceState(null, '', `${window.location.pathname}#/progress`);
      } finally {
        handlingImportRef.current = false;
      }
    };

    void processUrlImport();
    const onHashImport = () => {
      void processUrlImport();
    };
    window.addEventListener('hashchange', onHashImport);
    return () => window.removeEventListener('hashchange', onHashImport);
  }, [ready]);

  const customExercises = useLiveQuery(() => db.customExercises.toArray(), []) ?? [];
  const overrides = useLiveQuery(() => db.exerciseOverrides.toArray(), []) ?? [];
  const routines =
    useLiveQuery(() => db.routines.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const workoutLogs = useLiveQuery(() => db.workoutLogs.toArray(), []) ?? [];
  const bodyStats = useLiveQuery(() => db.bodyStats.toArray(), []) ?? [];
  const activeSession = useLiveQuery(() => db.activeSession.get('current'), []) ?? null;
  const videoWorkouts =
    useLiveQuery(() => db.videoWorkouts.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const videoLogs =
    useLiveQuery(() => db.videoLogs.orderBy('completedAt').reverse().toArray(), []) ?? [];
  const cardioLogs = useLiveQuery(() => db.cardioLogs.toArray(), []) ?? [];

  // Apply theme to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', profile.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute(
        'content',
        profile.theme === 'dark' ? '#0B0D10' : '#F5F7FA'
      );
    }
  }, [profile.theme]);

  // Manage Screen Wake Lock during active workout + re-acquire after backgrounding
  const hasActiveSession = Boolean(activeSession);
  useEffect(() => {
    let active = true;

    const acquire = () => {
      if (!active || !hasActiveSession || document.visibilityState !== 'visible') return;
      if (wakeLockRef.current) return;
      void requestScreenWakeLock().then((ctrl) => {
        if (!active && ctrl) {
          void ctrl.release();
          return;
        }
        wakeLockRef.current = ctrl;
      });
    };

    const release = () => {
      if (wakeLockRef.current) {
        const ctrl = wakeLockRef.current;
        wakeLockRef.current = null;
        void ctrl.release();
      }
    };

    if (hasActiveSession) {
      acquire();
      const onVis = () => {
        if (document.visibilityState === 'visible') {
          wakeLockRef.current = null;
          acquire();
        }
      };
      document.addEventListener('visibilitychange', onVis);
      return () => {
        active = false;
        document.removeEventListener('visibilitychange', onVis);
        release();
      };
    }

    release();
    return () => {
      active = false;
      release();
    };
  }, [hasActiveSession]);

  // Epoch-based rest countdown ticker
  useEffect(() => {
    if (!restEndAt) return;

    const sync = () => {
      const rem = computeRemainingSeconds(restEndAt, Date.now());
      setRestRemaining(rem);
      if (rem <= 0 && prevRemainingRef.current > 0) {
        prevRemainingRef.current = 0;
        setRestEndAt(null);
        if (soundEnabled) playRestCompleteChime();
      } else {
        prevRemainingRef.current = rem;
      }
    };

    sync();
    const id = window.setInterval(sync, 250);
    const onVis = () => {
      if (document.visibilityState === 'visible') sync();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [restEndAt, soundEnabled]);

  const startRestTimer = (seconds: number) => {
    unlockAudioContext();
    const s = Math.max(10, Math.round(seconds));
    const endAt = Date.now() + s * 1000;
    setRestTotal(s);
    setRestEndAt(endAt);
    setRestRemaining(s);
    prevRemainingRef.current = s;
  };

  const adjustRestTimer = (delta: number) => {
    if (!restEndAt) return;
    const now = Date.now();
    const nextEnd = restEndAt + delta * 1000;
    const rem = computeRemainingSeconds(nextEnd, now);
    if (rem <= 0) {
      setRestEndAt(null);
      setRestRemaining(0);
      prevRemainingRef.current = 0;
      return;
    }
    setRestEndAt(nextEnd);
    setRestRemaining(rem);
    prevRemainingRef.current = rem;
    setRestTotal((prev) => Math.max(prev, rem));
  };

  const stopRestTimer = () => {
    setRestEndAt(null);
    setRestRemaining(0);
    prevRemainingRef.current = 0;
  };

  const allExercises = useMemo<Exercise[]>(
    () => [...customExercises, ...BUILT_IN_EXERCISES],
    [customExercises]
  );

  const allExercisesMap = useMemo<Record<string, Exercise>>(
    () => Object.fromEntries(allExercises.map((e) => [e.id, e])),
    [allExercises]
  );

  const overridesMap = useMemo<Record<string, ExerciseOverride>>(
    () => Object.fromEntries(overrides.map((o) => [o.exerciseId, o])),
    [overrides]
  );

  const handleSaveOverride = async (
    exerciseId: string,
    next: Partial<ExerciseOverride>
  ) => {
    const existing = overridesMap[exerciseId];
    await db.exerciseOverrides.put({
      ...existing,
      ...next,
      exerciseId,
      updatedAt: Date.now(),
    });
  };

  const launchDayWorkout = async (routine: Routine, day: RoutineDay) => {
    const session = buildActiveSessionFromDay(routine, day, workoutLogs);
    await db.activeSession.put(session);
    navigate('workout');
  };

  const handleStartDayWorkout = async (routine: Routine, day: RoutineDay) => {
    if (activeSession) {
      setPendingStart({ routine, day });
      return;
    }
    await launchDayWorkout(routine, day);
  };

  const navItems: Array<{
    id: AppTab;
    label: string;
    mobileLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'atlas', label: bi('動作百科', 'Exercise Atlas'), mobileLabel: bi('百科', 'Atlas'), icon: BookOpen },
    { id: 'posture', label: bi('體態/影片跟練', 'Posture & Video'), mobileLabel: bi('體態跟練', 'Posture'), icon: PlayCircle },
    { id: 'planner', label: bi('課表規劃', 'Split Planner'), mobileLabel: bi('課表', 'Plan'), icon: CalendarRange },
    { id: 'workout', label: bi('即時紀錄', 'Live Workout'), mobileLabel: bi('紀錄', 'Train'), icon: Dumbbell },
    { id: 'progress', label: bi('進度熱圖', 'Progress & Cardio'), mobileLabel: bi('進度', 'Progress'), icon: Activity },
    { id: 'methods', label: bi('訓練法/設定', 'Methods & Settings'), mobileLabel: bi('設定', 'Settings'), icon: GraduationCap },
  ];

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-secondary)] text-sm">
        {bi('正在初始化 GymBook 本地訓練資料庫...', 'Initializing local GymBook database...')}
      </div>
    );
  }

  const pageFallback = (
    <div className="surface-card p-8 text-center text-xs text-[var(--text-secondary)]">
      {bi('載入功能模組中...', 'Loading module...')}
    </div>
  );

  return (
    <LanguageProvider language={lang}>
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col md:flex-row">
        {/* Desktop Left Navigation Rail */}
        <aside className="hidden md:flex md:flex-col md:w-60 md:shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 justify-between sticky top-0 h-screen">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5 px-2">
              <div className="w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center font-black">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-base tracking-tight leading-none">
                  GymBook
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                  {bi('重訓手冊 · 科學訓練系統', 'Strength & Hypertrophy Handbook')}
                </div>
              </div>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full px-3 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between transition ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.id === 'workout' && activeSession && (
                      <span className="w-2 h-2 rounded-full bg-[var(--ok)]" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2">
            {activeSession && tab !== 'workout' && (
              <button
                type="button"
                onClick={() => navigate('workout')}
                className="w-full p-2.5 rounded-xl bg-[var(--ok-soft)] border border-[var(--ok)]/40 text-[var(--ok)] text-xs font-semibold flex items-center justify-between"
              >
                <span className="truncate">
                  {bi('訓練進行中：返回紀錄', 'Active workout: Resume')}
                </span>
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setPlateModalOpen(true)}
              className="w-full px-3 py-2 rounded-xl btn-ghost text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Calculator className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{bi('槓片配重計算器', 'Plate Calculator')}</span>
            </button>
          </div>
        </aside>

        {/* Mobile Top Bar */}
        <header className="md:hidden sticky top-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur border-b border-[var(--border-subtle)] px-3.5 py-2.5 safe-top flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center">
              <Dumbbell className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm tracking-tight">
              {bi('GymBook 重訓手冊', 'GymBook')}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {activeSession && tab !== 'workout' && (
              <button
                type="button"
                onClick={() => navigate('workout')}
                className="px-2.5 py-1 rounded-lg bg-[var(--ok-soft)] text-[var(--ok)] text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{bi('訓練中', 'Active')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setPlateModalOpen(true)}
              className="p-1.5 rounded-lg btn-ghost"
              aria-label={bi('槓片計算器', 'Plate calculator')}
            >
              <Calculator className="w-4 h-4 text-[var(--accent)]" />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 min-w-0 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 pb-24 md:pb-8">
          {pwaState.needRefresh && (
            <div className="mb-3 rounded-xl border border-[var(--info)]/40 bg-[var(--info-soft)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[var(--text-primary)]">
                {bi(
                  'GymBook 有新版本已就緒，重新載入即可使用最新功能與修復',
                  'A new version of GymBook is ready — reload to apply latest updates.'
                )}
              </span>
              <button
                type="button"
                onClick={() => void applyAppUpdate()}
                className="px-3 py-1.5 rounded-lg btn-accent text-xs inline-flex items-center gap-1 shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{bi('立即更新', 'Update Now')}</span>
              </button>
            </div>
          )}

          <PwaInstallBanner />

          {watchImportBanner && (
            <div
              className={`mb-3 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs border ${
                watchImportBanner.type === 'ok'
                  ? 'bg-[var(--ok-soft)] border-[var(--ok)]/40 text-[var(--ok)]'
                  : 'bg-[var(--danger-soft)] border-[var(--danger)]/40 text-[var(--danger)]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {watchImportBanner.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <Watch className="w-4 h-4 shrink-0" />
                )}
                <span className="font-medium text-[var(--text-primary)]">
                  {watchImportBanner.text}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setWatchImportBanner(null)}
                aria-label={bi('關閉通知', 'Dismiss')}
                className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {tab === 'atlas' && (
            <AtlasPage
              allExercises={allExercises}
              allExercisesMap={allExercisesMap}
              overridesMap={overridesMap}
              profile={profile}
            />
          )}

        <Suspense fallback={pageFallback}>
          {tab === 'posture' && (
            <PosturePage
              allExercises={allExercises}
              allExercisesMap={allExercisesMap}
              overridesMap={overridesMap}
              profile={profile}
              videoWorkouts={videoWorkouts}
              videoLogs={videoLogs}
              onSaveOverride={handleSaveOverride}
              onStartDayWorkout={handleStartDayWorkout}
              onNavigate={navigate}
            />
          )}
          {tab === 'planner' && (
            <PlannerPage
              routines={routines}
              allExercises={allExercises}
              allExercisesMap={allExercisesMap}
              overridesMap={overridesMap}
              profile={profile}
              onSaveOverride={handleSaveOverride}
              onStartDayWorkout={handleStartDayWorkout}
            />
          )}
          {tab === 'workout' && (
            <WorkoutPage
              activeSession={activeSession}
              routines={routines}
              workoutLogs={workoutLogs}
              allExercises={allExercises}
              allExercisesMap={allExercisesMap}
              overridesMap={overridesMap}
              profile={profile}
              onSaveOverride={handleSaveOverride}
              onStartRestTimer={startRestTimer}
              onStopRestTimer={stopRestTimer}
              onNavigate={navigate}
            />
          )}
          {tab === 'progress' && (
            <ProgressPage
              workoutLogs={workoutLogs}
              bodyStats={bodyStats}
              cardioLogs={cardioLogs}
              allExercises={allExercises}
              allExercisesMap={allExercisesMap}
              profile={profile}
              requestedSubTab={progressSubTabReq}
            />
          )}
          {tab === 'methods' && (
            <MethodsAndSettingsPage
              profile={profile}
              workoutLogs={workoutLogs}
              bodyStats={bodyStats}
              cardioLogs={cardioLogs}
              allExercisesMap={allExercisesMap}
            />
          )}
        </Suspense>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur border-t border-[var(--border-subtle)] safe-bottom">
        <div className="grid grid-cols-6">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`py-2 px-0.5 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium relative ${
                  active ? 'text-[var(--accent)] font-bold' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-full whitespace-nowrap">
                  {item.mobileLabel}
                </span>
                {item.id === 'workout' && activeSession && (
                  <span className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-[var(--ok)]" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Global Rest Timer Bar */}
      <RestTimerBar
        remainingSec={restRemaining}
        totalSec={restTotal}
        isRunning={restEndAt !== null}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((s) => !s)}
        onAdjust={adjustRestTimer}
        onStop={stopRestTimer}
      />

      {/* Global Plate Calculator */}
      {plateModalOpen && (
        <PlateCalculatorModal
          unit={profile.weightUnit}
          onClose={() => setPlateModalOpen(false)}
        />
      )}

      {/* Confirm overwriting active workout */}
      {pendingStart && activeSession && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="surface-card w-full max-w-sm rounded-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-bold text-base">
                  {bi('目前已有進行中的訓練', 'Workout Already In Progress')}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {lang === 'en' ? (
                    <>
                      You currently have <strong>{getDayNameById(activeSession.dayId, activeSession.dayName, lang)}</strong> running. Return to it, or overwrite it with <strong>{getDayNameById(pendingStart.day.id, pendingStart.day.name, lang)}</strong>?
                    </>
                  ) : (
                    <>
                      你正在進行「<strong>{activeSession.dayName}</strong>」。要回到原本訓練，還是改為開始「
                      <strong>{pendingStart.day.name}</strong>」？
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingStart(null);
                  navigate('workout');
                }}
                className="flex-1 py-2.5 px-3 rounded-xl btn-ghost text-xs font-semibold"
              >
                {bi('繼續原本訓練', 'Resume Current')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = pendingStart;
                  setPendingStart(null);
                  void launchDayWorkout(target.routine, target.day);
                }}
                className="flex-1 py-2.5 px-3 rounded-xl btn-accent text-xs font-bold"
              >
                {bi('覆蓋並開始新課表', 'Start New Session')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* First-time Onboarding (or explicitly re-opened from Settings) */}
      {ready &&
        (profile.onboardingCompleted === false ||
          (profile.onboardingCompleted === undefined && workoutLogs.length === 0)) && (
          <OnboardingModal profile={profile} onComplete={() => {}} />
        )}
    </div>
    </LanguageProvider>
  );
}

export default App;
