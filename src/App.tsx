import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  BookOpen,
  Calculator,
  CalendarRange,
  Dumbbell,
  GraduationCap,
  Play,
} from 'lucide-react';
import { PlateCalculatorModal } from './components/PlateCalculatorModal';
import { RestTimerBar } from './components/RestTimerBar';
import { BUILT_IN_EXERCISES } from './data/exercises';
import { db, DEFAULT_USER_PROFILE, ensureDatabaseSeeded } from './db/database';
import { AtlasPage } from './pages/AtlasPage';
import { MethodsAndSettingsPage } from './pages/MethodsAndSettingsPage';
import { PlannerPage } from './pages/PlannerPage';
import { ProgressPage } from './pages/ProgressPage';
import { WorkoutPage } from './pages/WorkoutPage';
import {
  AppTab,
  Exercise,
  ExerciseOverride,
  LoggedExercise,
  LoggedSet,
  Routine,
  RoutineDay,
} from './types';
import { getPreviousExercisePerformance } from './utils/metrics';
import {
  playRestCompleteChime,
  requestScreenWakeLock,
  WakeLockController,
} from './utils/timer';

const VALID_TABS: AppTab[] = ['atlas', 'planner', 'workout', 'progress', 'methods'];

function getTabFromHash(): AppTab {
  const hash = window.location.hash.replace(/^#\/?/, '') as AppTab;
  return VALID_TABS.includes(hash) ? hash : 'atlas';
}

export function App() {
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<AppTab>(getTabFromHash);
  const [plateModalOpen, setPlateModalOpen] = useState(false);

  // Rest timer state
  const [restRemaining, setRestRemaining] = useState(0);
  const [restTotal, setRestTotal] = useState(0);
  const [restRunning, setRestRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const wakeLockRef = useRef<WakeLockController | null>(null);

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

  const customExercises = useLiveQuery(() => db.customExercises.toArray(), []) ?? [];
  const overrides = useLiveQuery(() => db.exerciseOverrides.toArray(), []) ?? [];
  const routines =
    useLiveQuery(() => db.routines.orderBy('updatedAt').reverse().toArray(), []) ?? [];
  const workoutLogs = useLiveQuery(() => db.workoutLogs.toArray(), []) ?? [];
  const bodyStats = useLiveQuery(() => db.bodyStats.toArray(), []) ?? [];
  const activeSession = useLiveQuery(() => db.activeSession.get('current'), []) ?? null;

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

  // Manage Screen Wake Lock during active workout
  useEffect(() => {
    if (activeSession) {
      void requestScreenWakeLock().then((ctrl) => {
        wakeLockRef.current = ctrl;
      });
    } else if (wakeLockRef.current) {
      void wakeLockRef.current.release();
      wakeLockRef.current = null;
    }
    return () => {
      if (wakeLockRef.current) {
        void wakeLockRef.current.release();
        wakeLockRef.current = null;
      }
    };
  }, [Boolean(activeSession)]);

  // Rest countdown ticker
  useEffect(() => {
    if (!restRunning) return;
    const id = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          if (soundEnabled) playRestCompleteChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restRunning, soundEnabled]);

  const startRestTimer = (seconds: number) => {
    const s = Math.max(10, Math.round(seconds));
    setRestTotal(s);
    setRestRemaining(s);
    setRestRunning(true);
  };

  const adjustRestTimer = (delta: number) => {
    setRestRemaining((prev) => {
      const next = Math.max(0, prev + delta);
      if (next === 0) setRestRunning(false);
      else if (next > restTotal) setRestTotal(next);
      return next;
    });
  };

  const stopRestTimer = () => {
    setRestRunning(false);
    setRestRemaining(0);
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

  const handleStartDayWorkout = async (routine: Routine, day: RoutineDay) => {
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
    navigate('workout');
  };

  const navItems: Array<{ id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'atlas', label: '動作百科', icon: BookOpen },
    { id: 'planner', label: '課表規劃', icon: CalendarRange },
    { id: 'workout', label: '即時紀錄', icon: Dumbbell },
    { id: 'progress', label: '進度熱圖', icon: Activity },
    { id: 'methods', label: '訓練法/設定', icon: GraduationCap },
  ];

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-secondary)] text-sm">
        正在初始化 GymBook 本地訓練資料庫...
      </div>
    );
  }

  return (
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
                重訓手冊 · 科學訓練系統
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
              <span className="truncate">訓練進行中：返回紀錄</span>
              <Play className="w-3.5 h-3.5 fill-current shrink-0" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setPlateModalOpen(true)}
            className="w-full px-3 py-2 rounded-xl btn-ghost text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Calculator className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>槓片配重計算器</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur border-b border-[var(--border-subtle)] px-3.5 py-2.5 safe-top flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center">
            <Dumbbell className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm tracking-tight">GymBook 重訓手冊</span>
        </div>

        <div className="flex items-center gap-1.5">
          {activeSession && tab !== 'workout' && (
            <button
              type="button"
              onClick={() => navigate('workout')}
              className="px-2.5 py-1 rounded-lg bg-[var(--ok-soft)] text-[var(--ok)] text-[11px] font-bold inline-flex items-center gap-1"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>訓練中</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setPlateModalOpen(true)}
            className="p-1.5 rounded-lg btn-ghost"
            aria-label="槓片計算器"
          >
            <Calculator className="w-4 h-4 text-[var(--accent)]" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 max-w-6xl w-full mx-auto px-3 sm:px-6 py-4 pb-24 md:pb-8">
        {tab === 'atlas' && (
          <AtlasPage
            allExercises={allExercises}
            allExercisesMap={allExercisesMap}
            overridesMap={overridesMap}
            profile={profile}
          />
        )}
        {tab === 'planner' && (
          <PlannerPage
            routines={routines}
            allExercises={allExercises}
            allExercisesMap={allExercisesMap}
            profile={profile}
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
            onStartRestTimer={startRestTimer}
            onStopRestTimer={stopRestTimer}
          />
        )}
        {tab === 'progress' && (
          <ProgressPage
            workoutLogs={workoutLogs}
            bodyStats={bodyStats}
            allExercises={allExercises}
            allExercisesMap={allExercisesMap}
            profile={profile}
          />
        )}
        {tab === 'methods' && (
          <MethodsAndSettingsPage
            profile={profile}
            workoutLogs={workoutLogs}
            bodyStats={bodyStats}
            allExercisesMap={allExercisesMap}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--bg-surface)]/95 backdrop-blur border-t border-[var(--border-subtle)] safe-bottom">
        <div className="grid grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`py-2 px-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium relative ${
                  active ? 'text-[var(--accent)] font-bold' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-full">{item.label}</span>
                {item.id === 'workout' && activeSession && (
                  <span className="absolute top-1.5 right-4 w-2 h-2 rounded-full bg-[var(--ok)]" />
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
        isRunning={restRunning}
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
    </div>
  );
}

export default App;
