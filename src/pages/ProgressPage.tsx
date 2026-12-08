import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Droplets,
  FileUp,
  Flame,
  HeartPulse,
  Plus,
  Scale,
  Sparkles,
  Trash2,
  TrendingUp,
  Watch,
} from 'lucide-react';
import { CardioLogModal } from '../components/CardioLogModal';
import { InBodyImportModal } from '../components/InBodyImportModal';
import { MuscleMapSvg } from '../components/MuscleMapSvg';
import { PastWorkoutModal } from '../components/PastWorkoutModal';
import { ALL_SUB_MUSCLE_IDS, getSubMuscleName } from '../data/muscles';
import { db } from '../db/database';
import { analyzeInBodyHistory } from '../engine/inbody';
import {
  calculateMuscleRecovery,
  getPersonalizedLandmarks,
} from '../engine/prescription';
import { getExerciseTitle, useLanguage } from '../i18n';
import {
  BodyStatEntry,
  CardioLog,
  Exercise,
  SubMuscleId,
  UserProfile,
  WorkoutLog,
} from '../types';
import {
  buildAppleCardioPayload,
  parseAppleHealthImport,
  saveAppleHealthImport,
  syncWorkoutViaAppleShortcut,
} from '../utils/appleHealth';
import {
  buildCardioSummaryDetails,
  getCardioLabel,
} from '../utils/cardio';
import {
  computeLoggedExerciseVolumeKg,
  estimate1RM,
  formatWeight,
  toDisplayWeight,
} from '../utils/metrics';

interface ProgressPageProps {
  workoutLogs: WorkoutLog[];
  bodyStats: BodyStatEntry[];
  cardioLogs?: CardioLog[];
  allExercises: Exercise[];
  allExercisesMap: Record<string, Exercise>;
  profile: UserProfile;
  requestedSubTab?: { tab: 'cardio' | 'body' | 'history'; nonce: number } | null;
}

type ProgressTab = 'heatmap' | 'lifts' | 'cardio' | 'body';
type InBodyChartMode = 'smm_bfm' | 'pbf' | 'weight' | 'score';

interface ChartSeries {
  name: string;
  color: string;
  unit: string;
  points: Array<{ label: string; value: number }>;
}

function MultiLineChart({ seriesList }: { seriesList: ChartSeries[] }) {
  const nonEmpty = seriesList.filter((s) => s.points.length > 0);
  if (nonEmpty.length === 0) return null;

  const w = 540;
  const h = 195;
  const padL = 44;
  const padR = 18;
  const padT = 18;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const allVals = nonEmpty.flatMap((s) => s.points.map((p) => p.value));
  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals);
  const span = Math.max(1, rawMax - rawMin);
  const minVal = Math.max(0, rawMin - span * 0.14);
  const maxVal = rawMax + span * 0.14;

  const primaryLabels = nonEmpty[0].points.map((p) => p.label);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3 text-[11px]">
        {nonEmpty.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1.5 font-medium">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: s.color }}
            />
            <span>
              {s.name} ({s.unit})
            </span>
          </span>
        ))}
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-48 select-none">
        {[0, 0.5, 1].map((t) => {
          const y = padT + innerH * (1 - t);
          const v = minVal + (maxVal - minVal) * t;
          return (
            <g key={t}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke="var(--border-subtle)"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 6}
                y={y + 4}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="10"
                className="font-mono-num"
              >
                {Math.round(v * 10) / 10}
              </text>
            </g>
          );
        })}

        {nonEmpty.map((series) => {
          const coords = series.points.map((p, i) => {
            const x =
              series.points.length === 1
                ? padL + innerW / 2
                : padL + (i / (series.points.length - 1)) * innerW;
            const y =
              padT + innerH - ((p.value - minVal) / (maxVal - minVal)) * innerH;
            return { x, y, ...p };
          });

          const pathD = coords
            .map(
              (c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`
            )
            .join(' ');

          return (
            <g key={series.name}>
              {coords.length > 1 && (
                <path
                  d={pathD}
                  fill="none"
                  stroke={series.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {coords.map((c, idx) => (
                <circle
                  key={idx}
                  cx={c.x}
                  cy={c.y}
                  r="4"
                  fill={series.color}
                  stroke="var(--bg-surface)"
                  strokeWidth="1.5"
                >
                  <title>{`${series.name} (${c.label}): ${c.value} ${series.unit}`}</title>
                </circle>
              ))}
            </g>
          );
        })}

        {primaryLabels.map((lbl, idx) => {
          const n = primaryLabels.length;
          const showLabel = n <= 6 || idx === 0 || idx === n - 1 || idx === Math.floor(n / 2);
          if (!showLabel) return null;
          const x = n === 1 ? padL + innerW / 2 : padL + (idx / (n - 1)) * innerW;
          return (
            <text
              key={`${lbl}_${idx}`}
              x={x}
              y={h - 6}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize="10"
            >
              {lbl}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

function DeltaPill({
  delta,
  unit,
  goodWhenPositive,
}: {
  delta?: number;
  unit: string;
  goodWhenPositive: boolean;
}) {
  if (delta === undefined || delta === 0) return null;
  const isPos = delta > 0;
  const isGood = goodWhenPositive ? isPos : !isPos;
  return (
    <span
      className={`text-[10px] font-mono-num font-bold px-1.5 py-0.5 rounded ${
        isGood
          ? 'bg-[var(--ok-soft)] text-[var(--ok)]'
          : 'bg-[var(--danger-soft)] text-[var(--danger)]'
      }`}
    >
      {isPos ? `+${delta}` : delta} {unit}
    </span>
  );
}

export const ProgressPage: React.FC<ProgressPageProps> = ({
  workoutLogs,
  bodyStats,
  cardioLogs = [],
  allExercises,
  allExercisesMap,
  profile,
  requestedSubTab,
}) => {
  const { lang, locale, bi } = useLanguage();
  const [subTab, setSubTab] = useState<ProgressTab>(() =>
    requestedSubTab
      ? requestedSubTab.tab === 'history'
        ? 'heatmap'
        : requestedSubTab.tab
      : 'heatmap'
  );
  const [heatmapMode, setHeatmapMode] = useState<'recovery' | 'volume'>('recovery');
  const [selectedMuscle, setSelectedMuscle] = useState<SubMuscleId | null>('upper_chest');

  const [showInBodyModal, setShowInBodyModal] = useState(false);
  const [showPastModal, setShowPastModal] = useState(false);
  const [showCardioModal, setShowCardioModal] = useState(false);
  const [pastSavedToast, setPastSavedToast] = useState<string | null>(null);
  const [cardioSyncNotice, setCardioSyncNotice] = useState<string | null>(null);
  const [showQuickManualForm, setShowQuickManualForm] = useState(false);
  const [chartMode, setChartMode] = useState<InBodyChartMode>('smm_bfm');
  const [expandedStatId, setExpandedStatId] = useState<string | null>(null);

  useEffect(() => {
    if (!requestedSubTab) return;
    setSubTab(
      requestedSubTab.tab === 'history' ? 'heatmap' : requestedSubTab.tab
    );
  }, [requestedSubTab]);

  const handleImportWatchClipboard = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        setCardioSyncNotice(
          bi(
            '目前瀏覽器不支援讀取剪貼簿；請在 Shortcuts 結尾改用「打開 URL」，系統會自動匯入！',
            'Clipboard read is unavailable here. Use "Open URLs" in your iPhone Shortcut to auto-import.'
          )
        );
        return;
      }
      const clipText = await navigator.clipboard.readText();
      const parsed = parseAppleHealthImport(clipText);
      if (!parsed) {
        setCardioSyncNotice(
          bi(
            '剪貼簿尚未偵測到 Watch 運動或健康格式；請先在 iPhone「捷徑」執行同步，或到「訓練法＆設定」複製範本。',
            'No Apple Watch / Health payload found in clipboard. Run your iPhone Shortcut first or copy the template in Methods & Settings.'
          )
        );
        return;
      }
      const res = await saveAppleHealthImport(parsed, profile);
      setCardioSyncNotice(lang === 'en' ? res.summaryEn : res.summaryZh);
    } catch {
      setCardioSyncNotice(
        bi(
          '無法讀取剪貼簿權限，請允許貼上權限，或於捷徑使用「打開 URL」直接匯入。',
          'Clipboard access was blocked. Allow paste access or use "Open URLs" in your Shortcut.'
        )
      );
    }
  };

  const loggedExerciseIds = useMemo(() => {
    const counts = new Map<string, number>();
    for (const log of workoutLogs) {
      for (const ex of log.exercises) {
        if (ex.sets.some((s) => s.completed && s.setType !== 'warmup')) {
          counts.set(ex.exerciseId, (counts.get(ex.exerciseId) ?? 0) + 1);
        }
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id);
  }, [workoutLogs]);

  const [selectedLiftId, setSelectedLiftId] = useState<string>(
    loggedExerciseIds[0] ?? allExercises[0]?.id ?? ''
  );

  // Quick manual weight/circumference form state
  const [statDate, setStatDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [statWeight, setStatWeight] = useState(String(profile.bodyWeightKg));
  const [statBf, setStatBf] = useState('');
  const [statChest, setStatChest] = useState('');
  const [statArm, setStatArm] = useState('');
  const [statWaist, setStatWaist] = useState('');
  const [statThigh, setStatThigh] = useState('');

  const recoveryMap = useMemo(
    () => calculateMuscleRecovery(workoutLogs, allExercisesMap),
    [workoutLogs, allExercisesMap]
  );

  const { heatmapColors, heatmapLabels } = useMemo(() => {
    const colors: Partial<Record<SubMuscleId, string>> = {};
    const labels: Partial<Record<SubMuscleId, string>> = {};

    for (const id of ALL_SUB_MUSCLE_IDS) {
      const rec = recoveryMap[id];
      const lm = getPersonalizedLandmarks(id, profile.level, profile.goal);

      if (heatmapMode === 'recovery') {
        if (rec.hoursSinceLastTrained === null) {
          colors[id] = '#374557';
          labels[id] = bi('尚未記錄 · 恢復 100%', 'Untrained · 100% Ready');
        } else if (rec.recoveryPct >= 90) {
          colors[id] = '#22C55E';
          labels[id] = bi(
            `已恢復 ${rec.recoveryPct}%（可全力訓練）`,
            `Recovered ${rec.recoveryPct}% (Ready)`
          );
        } else if (rec.recoveryPct >= 60) {
          colors[id] = '#F59E0B';
          labels[id] = bi(
            `恢復中 ${rec.recoveryPct}%（距上次 ${rec.hoursSinceLastTrained}h）`,
            `Recovering ${rec.recoveryPct}% (${rec.hoursSinceLastTrained}h ago)`
          );
        } else {
          colors[id] = '#EF4444';
          labels[id] = bi(
            `疲勞 ${rec.recoveryPct}%（距上次 ${rec.hoursSinceLastTrained}h）`,
            `Fatigued ${rec.recoveryPct}% (${rec.hoursSinceLastTrained}h ago)`
          );
        }
      } else {
        const sets = rec.weeklyEffectiveSets;
        if (sets === 0) {
          colors[id] = '#374557';
          labels[id] = bi(
            `近7日 0 組（建議 ${lm.mavMin}-${lm.mavMax} 組）`,
            `7d: 0 sets (Target ${lm.mavMin}-${lm.mavMax})`
          );
        } else if (sets < lm.mev) {
          colors[id] = '#38BDF8';
          labels[id] = bi(
            `近7日 ${sets} 組（偏少，低於 MEV ${lm.mev}）`,
            `7d: ${sets} sets (Low, < MEV ${lm.mev})`
          );
        } else if (sets <= lm.mavMax) {
          colors[id] = '#22C55E';
          labels[id] = bi(
            `近7日 ${sets} 組（最佳 MAV ${lm.mavMin}-${lm.mavMax}）`,
            `7d: ${sets} sets (Optimal MAV ${lm.mavMin}-${lm.mavMax})`
          );
        } else if (sets <= lm.mrv) {
          colors[id] = '#F59E0B';
          labels[id] = bi(
            `近7日 ${sets} 組（高訓練量，上限 ${lm.mrv}）`,
            `7d: ${sets} sets (High, MRV ${lm.mrv})`
          );
        } else {
          colors[id] = '#EF4444';
          labels[id] = bi(
            `近7日 ${sets} 組（超過恢復上限 MRV ${lm.mrv}）`,
            `7d: ${sets} sets (> MRV ${lm.mrv})`
          );
        }
      }
    }

    return { heatmapColors: colors, heatmapLabels: labels };
  }, [recoveryMap, heatmapMode, profile.level, profile.goal, bi]);

  const activeLiftId =
    selectedLiftId || loggedExerciseIds[0] || allExercises[0]?.id || '';

  const liftHistory = useMemo(() => {
    const rows: Array<{
      dateLabel: string;
      startedAt: number;
      est1RmKg: number;
      topWeightKg: number;
      volumeKg: number;
      bestSetText: string;
    }> = [];

    const sorted = [...workoutLogs].sort((a, b) => a.startedAt - b.startedAt);
    for (const log of sorted) {
      const ex = log.exercises.find((e) => e.exerciseId === activeLiftId);
      if (!ex) continue;
      const valid = ex.sets.filter((s) => s.completed && s.setType !== 'warmup');
      if (valid.length === 0) continue;

      let best1Rm = 0;
      let bestSet = valid[0];
      let topW = 0;
      for (const s of valid) {
        topW = Math.max(topW, s.weightKg);
        const e1 = estimate1RM(s.weightKg, s.reps);
        if (e1 >= best1Rm) {
          best1Rm = e1;
          bestSet = s;
        }
      }

      rows.push({
        dateLabel: new Date(log.startedAt).toLocaleDateString(locale, {
          month: 'numeric',
          day: 'numeric',
        }),
        startedAt: log.startedAt,
        est1RmKg: best1Rm,
        topWeightKg: topW,
        volumeKg: computeLoggedExerciseVolumeKg(ex),
        bestSetText: `${formatWeight(bestSet.weightKg, profile.weightUnit)} × ${bestSet.reps}`,
      });
    }
    return rows;
  }, [workoutLogs, activeLiftId, profile.weightUnit, locale]);

  const sortedBodyStats = useMemo(
    () =>
      [...bodyStats].sort((a, b) =>
        a.date === b.date ? a.createdAt - b.createdAt : a.date.localeCompare(b.date)
      ),
    [bodyStats]
  );

  const inbodyAnalysis = useMemo(
    () => analyzeInBodyHistory(sortedBodyStats, profile.heightCm, profile.daysPerWeek, lang),
    [sortedBodyStats, profile.heightCm, profile.daysPerWeek, lang]
  );

  const inbodyChartSeries = useMemo<ChartSeries[]>(() => {
    const unit = profile.weightUnit;
    if (chartMode === 'smm_bfm') {
      return [
        {
          name: bi('骨骼肌重 SMM', 'Skeletal Muscle (SMM)'),
          color: '#22C55E',
          unit,
          points: sortedBodyStats
            .filter((s) => s.skeletalMuscleMassKg !== undefined)
            .map((s) => ({
              label: s.date.slice(5),
              value: toDisplayWeight(s.skeletalMuscleMassKg!, unit),
            })),
        },
        {
          name: bi('體脂肪重 BFM', 'Body Fat Mass (BFM)'),
          color: '#EF4444',
          unit,
          points: sortedBodyStats
            .filter((s) => s.bodyFatMassKg !== undefined)
            .map((s) => ({
              label: s.date.slice(5),
              value: toDisplayWeight(s.bodyFatMassKg!, unit),
            })),
        },
      ];
    }

    if (chartMode === 'pbf') {
      return [
        {
          name: bi('體脂率 PBF', 'Body Fat % (PBF)'),
          color: '#F59E0B',
          unit: '%',
          points: sortedBodyStats
            .filter((s) => s.bodyFatPct !== undefined)
            .map((s) => ({ label: s.date.slice(5), value: s.bodyFatPct! })),
        },
      ];
    }

    if (chartMode === 'score') {
      const scorePts = sortedBodyStats
        .filter((s) => s.inbodyScore !== undefined)
        .map((s) => ({ label: s.date.slice(5), value: s.inbodyScore! }));
      const vflPts = sortedBodyStats
        .filter((s) => s.visceralFatLevel !== undefined)
        .map((s) => ({ label: s.date.slice(5), value: s.visceralFatLevel! }));
      return [
        { name: bi('InBody 評分', 'InBody Score'), color: '#38BDF8', unit: bi('分', 'pts'), points: scorePts },
        { name: bi('內臟脂肪等級', 'Visceral Fat'), color: '#F59E0B', unit: bi('級', 'Lv'), points: vflPts },
      ];
    }

    return [
      {
        name: bi('體重 Weight', 'Weight'),
        color: '#38BDF8',
        unit,
        points: sortedBodyStats.map((s) => ({
          label: s.date.slice(5),
          value: toDisplayWeight(s.weightKg, unit),
        })),
      },
    ];
  }, [chartMode, sortedBodyStats, profile.weightUnit, bi]);

  const handleSaveBodyStat = async (e: React.FormEvent) => {
    e.preventDefault();
    const wVal = Number(statWeight);
    if (!wVal || wVal <= 0) return;

    const weightKg =
      profile.weightUnit === 'kg' ? wVal : Math.round((wVal / 2.20462) * 10) / 10;

    await db.bodyStats.put({
      id: `stat_${Date.now()}`,
      date: statDate,
      source: 'manual',
      weightKg,
      bodyFatPct: statBf ? Number(statBf) : undefined,
      chestCm: statChest ? Number(statChest) : undefined,
      armCm: statArm ? Number(statArm) : undefined,
      waistCm: statWaist ? Number(statWaist) : undefined,
      thighCm: statThigh ? Number(statThigh) : undefined,
      createdAt: Date.now(),
    });
    await db.profile.update('default', { bodyWeightKg: weightKg, updatedAt: Date.now() });
    setStatBf('');
    setStatChest('');
    setStatArm('');
    setStatWaist('');
    setStatThigh('');
    setShowQuickManualForm(false);
  };

  const totalWeeklySets = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
    return workoutLogs
      .filter((l) => l.startedAt >= sevenDaysAgo)
      .reduce((sum, l) => sum + l.totalWorkingSets, 0);
  }, [workoutLogs]);

  const weeklyCardioStats = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
    const recent = cardioLogs.filter((c) => c.startedAt >= sevenDaysAgo);
    const minutes = Math.round(recent.reduce((sum, c) => sum + c.durationSec, 0) / 60);
    const kcal = recent.reduce((sum, c) => sum + c.estimatedCalories, 0);
    const postCount = recent.filter((c) => c.postWorkout).length;
    return {
      sessions: recent.length,
      minutes,
      kcal,
      postCount,
      goalPct: Math.min(100, Math.round((minutes / 150) * 100)),
    };
  }, [cardioLogs]);

  const sortedCardioLogs = useMemo(
    () => [...cardioLogs].sort((a, b) => b.startedAt - a.startedAt),
    [cardioLogs]
  );

  return (
    <div className="space-y-4">
      {/* Header + Overview Cards */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            {bi('訓練進度、熱圖、有氧與體態分析', 'Progress, Recovery, Cardio & Body Analytics')}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {bi(
              '檢視肌群恢復率、力量 1RM 成長、有氧燃脂耗能與 24/7 HowBody / InBody 體組成趨勢',
              'Monitor muscle recovery, estimated 1RM PR curves, cardio burn & 24/7 HowBody / InBody trends'
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowCardioModal(true)}
            className="px-3 py-2 rounded-xl btn-ghost text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <HeartPulse className="w-4 h-4 text-[var(--warn)]" />
            <span>{bi('紀錄有氧', 'Log Cardio')}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowPastModal(true)}
            className="px-3.5 py-2 rounded-xl btn-accent text-xs font-bold inline-flex items-center gap-1.5"
          >
            <CalendarClock className="w-4 h-4" />
            <span>{bi('補登過往訓練', 'Backfill Past Session')}</span>
          </button>
        </div>
      </div>

      {pastSavedToast && (
        <div className="rounded-xl bg-[var(--ok-soft)] border border-[var(--ok)]/40 text-[var(--ok)] px-3.5 py-2.5 text-xs">
          {pastSavedToast}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2.5">
        <div className="surface-card p-3">
          <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-[var(--accent)]" />
            {bi('總完訓次數', 'Workouts Done')}
          </div>
          <div className="font-mono-num text-xl font-bold mt-1">{workoutLogs.length}</div>
        </div>
        <div className="surface-card p-3">
          <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[var(--ok)]" />
            {bi('近 7 日正式組', '7d Working Sets')}
          </div>
          <div className="font-mono-num text-xl font-bold mt-1">{totalWeeklySets}</div>
        </div>
        <div className="surface-card p-3">
          <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-[var(--info)]" />
            {bi('最新體重', 'Current Weight')}
          </div>
          <div className="font-mono-num text-xl font-bold mt-1">
            {sortedBodyStats.length > 0
              ? formatWeight(
                  sortedBodyStats[sortedBodyStats.length - 1].weightKg,
                  profile.weightUnit
                )
              : formatWeight(profile.bodyWeightKg, profile.weightUnit)}
          </div>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex gap-1.5 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-x-auto">
        {(
          [
            ['heatmap', bi('肌群恢復', 'Recovery'), Activity],
            ['lifts', bi('動作 PR', 'Lift PRs'), TrendingUp],
            ['cardio', bi('有氧燃脂', 'Cardio'), HeartPulse],
            ['body', bi('體態/HowBody', 'HowBody/InBody'), Scale],
          ] as const
        ).map(([k, label, Icon]) => (
          <button
            key={k}
            type="button"
            onClick={() => setSubTab(k)}
            className={`flex-1 min-w-fit py-2 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition ${
              subTab === k
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* SubTab 1: Muscle Heatmap */}
      {subTab === 'heatmap' && (
        <div className="surface-card p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex rounded-lg p-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setHeatmapMode('recovery')}
                className={`px-3 py-1 rounded text-xs font-semibold ${
                  heatmapMode === 'recovery'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {bi('疲勞恢復狀態', 'Recovery Status')}
              </button>
              <button
                type="button"
                onClick={() => setHeatmapMode('volume')}
                className={`px-3 py-1 rounded text-xs font-semibold ${
                  heatmapMode === 'volume'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {bi('近7日組數達標度', '7-Day Volume Load')}
              </button>
            </div>

            <div className="flex flex-wrap gap-3 text-[11px] text-[var(--text-secondary)]">
              {heatmapMode === 'recovery' ? (
                <>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#22C55E]" />
                    {bi('完全恢復 ≥90%', 'Recovered ≥90%')}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]" />
                    {bi('恢復中 60-89%', 'Recovering 60-89%')}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444]" />
                    {bi('疲勞 <60%', 'Fatigued <60%')}
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#38BDF8]" />
                    {bi('偏少 (<MEV)', 'Low (<MEV)')}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#22C55E]" />
                    {bi('最佳 MAV', 'Optimal MAV')}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]" />
                    {bi('高量', 'High')}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444]" />
                    {bi('超上限 MRV', 'Over MRV')}
                  </span>
                </>
              )}
            </div>
          </div>

          <MuscleMapSvg
            mode="heatmap"
            selectedMuscle={selectedMuscle}
            heatmapColors={heatmapColors}
            heatmapLabels={heatmapLabels}
            onSelectMuscle={(id) => setSelectedMuscle(id)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {ALL_SUB_MUSCLE_IDS.map((id) => {
              const rec = recoveryMap[id];
              const lm = getPersonalizedLandmarks(id, profile.level, profile.goal);
              const isSelected = selectedMuscle === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedMuscle(id)}
                  className={`text-left elevated-panel p-2.5 text-xs transition ${
                    isSelected ? 'border-[var(--accent)]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      {getSubMuscleName(id, lang).split('（')[0]}
                    </span>
                    <span
                      className="font-mono-num text-[11px]"
                      style={{ color: heatmapColors[id] }}
                    >
                      {heatmapMode === 'recovery'
                        ? `${rec.recoveryPct}%`
                        : `${rec.weeklyEffectiveSets} / ${lm.mavMax} ${bi('組', 'sets')}`}
                    </span>
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                    {rec.hoursSinceLastTrained === null
                      ? bi('尚未有訓練紀錄', 'No workouts logged yet')
                      : bi(
                          `上次訓練：${rec.hoursSinceLastTrained} 小時前 · 近7日 ${rec.weeklyEffectiveSets} 組`,
                          `Last hit: ${rec.hoursSinceLastTrained}h ago · 7d: ${rec.weeklyEffectiveSets} sets`
                        )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* SubTab 2: Exercise PR & Trends */}
      {subTab === 'lifts' && (
        <div className="surface-card p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              {bi('選擇動作查看力量成長曲線：', 'Select Exercise for Strength Trend:')}
            </label>
            <select
              value={activeLiftId}
              onChange={(e) => setSelectedLiftId(e.target.value)}
              className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold sm:w-80"
            >
              {loggedExerciseIds.length > 0 && (
                <optgroup label={bi('已記錄過的動作', 'Previously Logged')}>
                  {loggedExerciseIds.map((id) => {
                    const ex = allExercisesMap[id];
                    return ex ? (
                      <option key={id} value={id}>
                        {getExerciseTitle(ex, lang)}
                        {lang !== 'en' ? ` (${ex.nameEn})` : ''}
                      </option>
                    ) : null;
                  })}
                </optgroup>
              )}
              <optgroup label={bi('所有動作庫', 'Full Exercise Atlas')}>
                {allExercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {getExerciseTitle(ex, lang)}
                    {lang !== 'en' ? ` (${ex.nameEn})` : ''}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {liftHistory.length === 0 ? (
            <div className="elevated-panel p-8 text-center text-xs text-[var(--text-secondary)]">
              {bi(
                '此動作目前還沒有完訓紀錄。到「即時紀錄」完成一次訓練後，這裡會自動繪製推估 1RM 與訓練容量趨勢圖！',
                'No logged sessions for this movement yet. Complete a workout in Train to plot your 1RM and volume curve!'
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="elevated-panel p-3">
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {bi('歷史最佳推估 1RM', 'All-Time Est. 1RM')}
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[var(--accent)] mt-0.5">
                    {formatWeight(
                      Math.max(...liftHistory.map((r) => r.est1RmKg)),
                      profile.weightUnit
                    )}
                  </div>
                </div>
                <div className="elevated-panel p-3">
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {bi('歷史最大使用重量', 'Heaviest Top Set')}
                  </div>
                  <div className="font-mono-num text-lg font-bold mt-0.5">
                    {formatWeight(
                      Math.max(...liftHistory.map((r) => r.topWeightKg)),
                      profile.weightUnit
                    )}
                  </div>
                </div>
                <div className="elevated-panel p-3 col-span-2 sm:col-span-1">
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {bi('單次最高容量 Volume', 'Best Session Volume')}
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[var(--ok)] mt-0.5">
                    {formatWeight(
                      Math.max(...liftHistory.map((r) => r.volumeKg)),
                      profile.weightUnit
                    )}
                  </div>
                </div>
              </div>

              <div className="elevated-panel p-3 space-y-1">
                <MultiLineChart
                  seriesList={[
                    {
                      name: bi('推估 1RM', 'Est. 1RM'),
                      color: '#F59E0B',
                      unit: profile.weightUnit,
                      points: liftHistory.map((r) => ({
                        label: r.dateLabel,
                        value: toDisplayWeight(r.est1RmKg, profile.weightUnit),
                      })),
                    },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[var(--text-secondary)]">
                  {bi('歷史紀錄明細', 'Session Log Breakdown')}
                </div>
                {[...liftHistory].reverse().map((r, i) => (
                  <div
                    key={i}
                    className="elevated-panel px-3 py-2 flex items-center justify-between text-xs font-mono-num"
                  >
                    <span className="text-[var(--text-secondary)]">
                      {new Date(r.startedAt).toLocaleDateString(locale)}
                    </span>
                    <span>
                      {bi('最佳組：', 'Best: ')}
                      {r.bestSetText}
                    </span>
                    <span className="text-[var(--accent)] font-bold">
                      1RM {formatWeight(r.est1RmKg, profile.weightUnit)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SubTab 3: Cardio & Fat Burn Analytics */}
      {subTab === 'cardio' && (
        <div className="space-y-4">
          <div className="surface-card p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h2 className="font-bold text-sm">
                {bi(
                  '有氧燃脂紀錄與每週 150 分鐘追蹤',
                  'Fat-Burn Cardio & 150 Min Weekly Target'
                )}
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {bi(
                  '支援 Apple Watch / 健康自動匯入有氧與體重，亦可手動紀錄重訓後跑步機爬坡或樓梯機',
                  'Auto-import workouts & body stats from Apple Watch / Health, or log post-lift treadmill & StairMaster'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleImportWatchClipboard()}
                className="px-3 py-2 rounded-xl btn-ghost text-[var(--info)] border-[var(--info)]/35 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Watch className="w-4 h-4" />
                <span>{bi('從 Watch 匯入', 'Import from Watch')}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCardioModal(true)}
                className="px-3.5 py-2 rounded-xl btn-accent text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{bi('新增有氧紀錄', 'Log Cardio')}</span>
              </button>
            </div>
          </div>

          {cardioSyncNotice && (
            <div className="rounded-xl bg-[var(--info-soft)] border border-[var(--info)]/40 text-[var(--info)] px-3.5 py-2.5 text-xs">
              {cardioSyncNotice}
            </div>
          )}

          {/* Weekly Cardio KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="surface-card p-3 space-y-1.5">
              <div className="text-[11px] text-[var(--text-secondary)] flex items-center justify-between">
                <span>{bi('近 7 日有氧累積', '7-Day Cardio Minutes')}</span>
                <span className="font-mono-num text-[var(--accent)] font-bold">
                  {weeklyCardioStats.goalPct}%
                </span>
              </div>
              <div className="font-mono-num text-lg font-bold">
                {weeklyCardioStats.minutes} / 150 {bi('分鐘', 'min')}
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all"
                  style={{ width: `${weeklyCardioStats.goalPct}%` }}
                />
              </div>
            </div>

            <div className="surface-card p-3 space-y-1">
              <div className="text-[11px] text-[var(--text-secondary)]">
                {bi('近 7 日估算耗能', '7-Day Estimated Burn')}
              </div>
              <div className="font-mono-num text-lg font-bold text-[var(--warn)]">
                {weeklyCardioStats.kcal} kcal
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">
                {bi(
                  `共完成 ${weeklyCardioStats.sessions} 次有氧訓練`,
                  `${weeklyCardioStats.sessions} cardio session(s) completed`
                )}
              </div>
            </div>

            <div className="surface-card p-3 space-y-1 col-span-2 sm:col-span-1">
              <div className="text-[11px] text-[var(--text-secondary)]">
                {bi('重訓後燃脂銜接', 'Post-Lift Cardio Sessions')}
              </div>
              <div className="font-mono-num text-lg font-bold text-[var(--ok)]">
                {weeklyCardioStats.postCount} / {weeklyCardioStats.sessions}{' '}
                {bi('次', '')}
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">
                {bi('於重訓後接續燃脂之場次比例', 'Sessions paired directly after lifting')}
              </div>
            </div>
          </div>

          {sortedCardioLogs.length === 0 ? (
            <div className="surface-card p-8 text-center space-y-3">
              <HeartPulse className="w-8 h-8 text-[var(--warn)] mx-auto" />
              <div className="text-sm font-semibold">
                {bi('尚無有氧燃脂紀錄', 'No Cardio Logs Yet')}
              </div>
              <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                {bi(
                  '重訓後走 30 分鐘跑步機爬坡（12% / 4.8 km/h）或踩 20 分鐘樓梯機，可提升全天脂肪氧化率。點擊右上角「＋ 新增有氧紀錄」開始累積！',
                  'Doing 30 min of 12% incline treadmill walk or 20 min on the StairMaster after lifting amplifies fat oxidation. Tap Log Cardio above to start!'
                )}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">
                {bi(
                  `歷史有氧明細（共 ${sortedCardioLogs.length} 筆）`,
                  `Cardio History (${sortedCardioLogs.length} sessions)`
                )}
              </div>
              {sortedCardioLogs.map((c) => {
                const label = getCardioLabel(c.type, lang);
                return (
                  <div
                    key={c.id}
                    className="surface-card p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[var(--text-primary)]">
                          {label}
                        </span>
                        {c.postWorkout && (
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--warn-soft)] text-[var(--warn)] font-semibold">
                            {bi('重訓後燃脂', 'Post-Lift Burn')}
                          </span>
                        )}
                        <span className="text-[11px] text-[var(--text-secondary)] font-mono-num">
                          {new Date(c.startedAt).toLocaleString(locale, {
                            month: 'numeric',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <div className="font-mono-num text-[11px] text-[var(--text-secondary)]">
                        {buildCardioSummaryDetails(c, lang)}
                      </div>
                      {c.note && (
                        <div className="text-[11px] text-[var(--text-primary)]">
                          {bi('備註：', 'Note: ')}
                          {c.note}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const res = syncWorkoutViaAppleShortcut(
                            profile.appleShortcutName,
                            buildAppleCardioPayload(c, lang)
                          );
                          setCardioSyncNotice(
                            res.launched
                              ? bi(
                                  `已傳送「${label}」有氧資料並喚起 Apple 捷徑（iOS Health / Watch）！`,
                                  `Sent "${label}" cardio payload and launched Apple Shortcuts!`
                                )
                              : bi(
                                  '已複製有氧 JSON 至剪貼簿，請於 iPhone 捷徑執行匯入 Apple Health。',
                                  'Copied cardio JSON to clipboard. Run your iPhone Shortcut to save into Apple Health.'
                                )
                          );
                        }}
                        title={bi('同步至 Apple Watch / 健康捷徑', 'Sync to Apple Health / Watch')}
                        className="px-2.5 py-1.5 rounded-lg btn-ghost text-[11px] text-[var(--info)] inline-flex items-center gap-1"
                      >
                        <Watch className="w-3.5 h-3.5" />
                        <span>{bi('Watch 同步', 'Watch Sync')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await db.cardioLogs.delete(c.id);
                        }}
                        aria-label={bi('刪除此有氧紀錄', 'Delete cardio record')}
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)]"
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

      {/* SubTab 4: 24/7 HowBody / InBody Analytics & Body Stats */}
      {subTab === 'body' && (
        <div className="space-y-4">
          {/* Action Bar */}
          <div className="surface-card p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h2 className="font-bold text-sm">
                {bi(
                  '24/7 Fitness HowBody / InBody 體態分析中心',
                  '24/7 Fitness HowBody / InBody Analytics'
                )}
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {bi(
                  '免 API Key 香港可用：支援多張 HowBody 截圖離線 OCR 辨識、逐頁原況文字累加、CSV 或手動填寫，自動判讀 C/I/D 體型與 FFMI',
                  'No API Key · Works in HK: Offline multi-screenshot OCR, Live Text paste, CSV & C/I/D + FFMI diagnostics'
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowQuickManualForm((s) => !s)}
                className="px-3 py-2 rounded-xl btn-ghost text-xs inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{bi('快速記體重／圍度', 'Quick Weigh-In')}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowInBodyModal(true)}
                className="px-3.5 py-2 rounded-xl btn-accent text-xs font-bold inline-flex items-center gap-1.5"
              >
                <FileUp className="w-4 h-4" />
                <span>{bi('匯入 24/7 HowBody / InBody', 'Import 24/7 HowBody / InBody')}</span>
              </button>
            </div>
          </div>

          {/* Collapsible Quick Manual Body Stat Form */}
          {showQuickManualForm && (
            <form onSubmit={handleSaveBodyStat} className="surface-card p-4 space-y-3 text-xs">
              <div className="font-bold text-sm">
                {bi('快速新增體重與圍度紀錄', 'Quick Weight & Measurements Entry')}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">
                    {bi('日期', 'Date')}
                  </label>
                  <input
                    type="date"
                    value={statDate}
                    onChange={(e) => setStatDate(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">
                    {bi(`體重 (${profile.weightUnit}) *`, `Weight (${profile.weightUnit}) *`)}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={statWeight}
                    onChange={(e) => setStatWeight(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                  />
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">
                    {bi('體脂率 (%)', 'Body Fat (%)')}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder={bi('例 15.2', 'e.g. 15.2')}
                    value={statBf}
                    onChange={(e) => setStatBf(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                  />
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">
                    {bi('胸圍 (cm)', 'Chest (cm)')}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={statChest}
                    onChange={(e) => setStatChest(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                  />
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">
                    {bi('臂圍 (cm)', 'Arm (cm)')}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={statArm}
                    onChange={(e) => setStatArm(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                  />
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">
                    {bi('腰圍 (cm)', 'Waist (cm)')}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={statWaist}
                    onChange={(e) => setStatWaist(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                  />
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">
                    {bi('腿圍 (cm)', 'Thigh (cm)')}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={statThigh}
                    onChange={(e) => setStatThigh(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg btn-accent inline-flex items-center justify-center gap-1 font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{bi('儲存紀錄', 'Save')}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {!inbodyAnalysis ? (
            <div className="surface-card p-8 text-center space-y-3">
              <Scale className="w-8 h-8 text-[var(--accent)] mx-auto" />
              <div className="text-sm font-semibold">
                {bi('尚無 HowBody / InBody 或體態測量紀錄', 'No HowBody / InBody Records Yet')}
              </div>
              <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                {bi(
                  '點擊右上角「匯入 24/7 HowBody / InBody」，即可一次選取多張 HowBody 截圖離線 OCR 合併辨識、逐頁原況文字累加或手動填寫，開始追蹤肌肉與體脂趨勢！',
                  'Click Import 24/7 HowBody / InBody above to scan multi-page screenshots offline on-device, paste Live Text page-by-page, or enter numbers manually.'
                )}
              </p>
            </div>
          ) : (
            <>
              {/* 8 Key Metric Snapshot Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="surface-card p-3 space-y-1">
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {bi('體重 Weight', 'Weight')}
                  </div>
                  <div className="font-mono-num text-lg font-bold">
                    {formatWeight(inbodyAnalysis.latest.weightKg, profile.weightUnit)}
                  </div>
                  <DeltaPill
                    delta={
                      inbodyAnalysis.deltas?.weightKg !== undefined
                        ? toDisplayWeight(inbodyAnalysis.deltas.weightKg, profile.weightUnit)
                        : undefined
                    }
                    unit={profile.weightUnit}
                    goodWhenPositive={profile.goal === 'hypertrophy'}
                  />
                </div>

                <div className="surface-card p-3 space-y-1">
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {bi('骨骼肌重 SMM', 'Skeletal Muscle (SMM)')}
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[var(--ok)]">
                    {inbodyAnalysis.latest.skeletalMuscleMassKg !== undefined
                      ? formatWeight(inbodyAnalysis.latest.skeletalMuscleMassKg, profile.weightUnit)
                      : '—'}
                  </div>
                  <DeltaPill
                    delta={
                      inbodyAnalysis.deltas?.skeletalMuscleMassKg !== undefined
                        ? toDisplayWeight(
                            inbodyAnalysis.deltas.skeletalMuscleMassKg,
                            profile.weightUnit
                          )
                        : undefined
                    }
                    unit={profile.weightUnit}
                    goodWhenPositive={true}
                  />
                </div>

                <div className="surface-card p-3 space-y-1">
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {bi('體脂率 PBF', 'Body Fat % (PBF)')}
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[var(--warn)]">
                    {inbodyAnalysis.latest.bodyFatPct !== undefined
                      ? `${inbodyAnalysis.latest.bodyFatPct}%`
                      : '—'}
                  </div>
                  <DeltaPill
                    delta={inbodyAnalysis.deltas?.bodyFatPct}
                    unit="%"
                    goodWhenPositive={false}
                  />
                </div>

                <div className="surface-card p-3 space-y-1">
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {bi('體脂肪重 BFM', 'Body Fat Mass (BFM)')}
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[var(--danger)]">
                    {inbodyAnalysis.latest.bodyFatMassKg !== undefined
                      ? formatWeight(inbodyAnalysis.latest.bodyFatMassKg, profile.weightUnit)
                      : '—'}
                  </div>
                  <DeltaPill
                    delta={
                      inbodyAnalysis.deltas?.bodyFatMassKg !== undefined
                        ? toDisplayWeight(inbodyAnalysis.deltas.bodyFatMassKg, profile.weightUnit)
                        : undefined
                    }
                    unit={profile.weightUnit}
                    goodWhenPositive={false}
                  />
                </div>

                <div className="surface-card p-3 space-y-1">
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {bi('InBody 評分', 'Body / InBody Score')}
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[var(--info)]">
                    {inbodyAnalysis.latest.inbodyScore !== undefined
                      ? `${inbodyAnalysis.latest.inbodyScore} ${bi('分', 'pts')}`
                      : '—'}
                  </div>
                  <DeltaPill
                    delta={inbodyAnalysis.deltas?.inbodyScore}
                    unit={bi('分', 'pts')}
                    goodWhenPositive={true}
                  />
                </div>

                <div className="surface-card p-3 space-y-1">
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {bi('內臟脂肪 VFL', 'Visceral Fat (VFL)')}
                  </div>
                  <div className="font-mono-num text-lg font-bold">
                    {inbodyAnalysis.latest.visceralFatLevel !== undefined
                      ? `Lv.${inbodyAnalysis.latest.visceralFatLevel}`
                      : '—'}
                  </div>
                  <DeltaPill
                    delta={inbodyAnalysis.deltas?.visceralFatLevel}
                    unit={bi('級', 'Lv')}
                    goodWhenPositive={false}
                  />
                </div>

                <div className="surface-card p-3 space-y-1">
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {bi('基礎代謝 BMR', 'BMR')}
                  </div>
                  <div className="font-mono-num text-lg font-bold">
                    {inbodyAnalysis.latest.bmrKcal !== undefined
                      ? `${inbodyAnalysis.latest.bmrKcal} kcal`
                      : `${inbodyAnalysis.nutritionTargets?.bmrKcal ?? '—'}*`}
                  </div>
                  <DeltaPill
                    delta={inbodyAnalysis.deltas?.bmrKcal}
                    unit="kcal"
                    goodWhenPositive={true}
                  />
                </div>

                <div className="surface-card p-3 space-y-1">
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {bi('FFMI 體格指數', 'FFMI Index')}
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[var(--accent)]">
                    {inbodyAnalysis.ffmi
                      ? inbodyAnalysis.ffmi.value
                      : bi('待填身高', 'Add Height')}
                  </div>
                  {inbodyAnalysis.ffmi && (
                    <div className="text-[10px] text-[var(--text-secondary)]">
                      {inbodyAnalysis.ffmi.labelZh}
                    </div>
                  )}
                </div>
              </div>

              {/* Scientific Analysis Cards: C/I/D, Cycle Verdict & Nutrition Targets */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {inbodyAnalysis.bodyType && (
                  <div className="surface-card p-4 space-y-1.5">
                    <div className="flex items-center gap-2 font-bold text-sm text-[var(--accent)]">
                      <Sparkles className="w-4 h-4" />
                      <span>{inbodyAnalysis.bodyType.labelZh}</span>
                    </div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">
                      {inbodyAnalysis.bodyType.detailZh}
                    </p>
                    {inbodyAnalysis.ffmKg !== undefined && (
                      <div className="pt-1 text-[11px] font-mono-num text-[var(--text-primary)]">
                        {bi('去脂體重 (FFM)：', 'Fat-Free Mass (FFM): ')}
                        <strong>{inbodyAnalysis.ffmKg} kg</strong>
                      </div>
                    )}
                  </div>
                )}

                {inbodyAnalysis.cycleVerdict && (
                  <div
                    className={`surface-card p-4 space-y-1.5 border ${
                      inbodyAnalysis.cycleVerdict.code === 'recomp' ||
                      inbodyAnalysis.cycleVerdict.code === 'lean_bulk' ||
                      inbodyAnalysis.cycleVerdict.code === 'good_cut'
                        ? 'border-[var(--ok)]/40 bg-[var(--ok-soft)]'
                        : inbodyAnalysis.cycleVerdict.code === 'muscle_loss'
                        ? 'border-[var(--danger)]/40 bg-[var(--danger-soft)]'
                        : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="font-bold text-sm">
                      {bi('週期變化診斷：', 'Cycle Diagnostic: ')}
                      {inbodyAnalysis.cycleVerdict.titleZh}
                    </div>
                    <p className="text-[var(--text-secondary)] leading-relaxed">
                      {inbodyAnalysis.cycleVerdict.detailZh}
                    </p>
                  </div>
                )}

                {inbodyAnalysis.nutritionTargets && (
                  <div className="surface-card p-4 space-y-2 md:col-span-2">
                    <div className="font-bold text-sm">
                      {bi(
                        `依目前 BMR 與每週 ${profile.daysPerWeek} 練估算每日營養目標`,
                        `Daily Calorie & Protein Targets (${profile.daysPerWeek}x/wk activity)`
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-num">
                      <div className="elevated-panel p-2.5">
                        <div className="text-[10px] text-[var(--text-secondary)]">
                          {bi('預估維持 TDEE', 'Est. Maintenance TDEE')}
                        </div>
                        <div className="font-bold text-sm">
                          {inbodyAnalysis.nutritionTargets.estimatedTdeeKcal} kcal
                        </div>
                      </div>
                      <div className="elevated-panel p-2.5">
                        <div className="text-[10px] text-[var(--ok)]">
                          {bi('乾淨增肌建議', 'Lean Bulk (+250)')}
                        </div>
                        <div className="font-bold text-sm text-[var(--ok)]">
                          {inbodyAnalysis.nutritionTargets.leanBulkKcal} kcal
                        </div>
                      </div>
                      <div className="elevated-panel p-2.5">
                        <div className="text-[10px] text-[var(--info)]">
                          {bi('溫和減脂建議', 'Moderate Cut (-400)')}
                        </div>
                        <div className="font-bold text-sm text-[var(--info)]">
                          {inbodyAnalysis.nutritionTargets.cutKcal} kcal
                        </div>
                      </div>
                      <div className="elevated-panel p-2.5">
                        <div className="text-[10px] text-[var(--accent)]">
                          {bi('每日蛋白質 (1.6-2.2g)', 'Daily Protein (1.6-2.2g/kg)')}
                        </div>
                        <div className="font-bold text-sm text-[var(--accent)]">
                          {inbodyAnalysis.nutritionTargets.proteinMinG}–
                          {inbodyAnalysis.nutritionTargets.proteinMaxG} g
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Segmental Muscle Symmetry & ECW Hydration */}
              {(inbodyAnalysis.symmetry || inbodyAnalysis.ecwStatus) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {inbodyAnalysis.symmetry && (
                    <div className="surface-card p-4 space-y-2.5">
                      <div className="font-bold text-sm">
                        {bi('部位別肌肉左右對稱分析', 'Segmental Muscle Symmetry')}
                      </div>
                      <div className="space-y-2 font-mono-num">
                        {inbodyAnalysis.symmetry.leftArmKg && inbodyAnalysis.symmetry.rightArmKg && (
                          <div className="elevated-panel p-2.5 flex items-center justify-between">
                            <span>
                              {bi(
                                `上肢：左 ${inbodyAnalysis.symmetry.leftArmKg} kg vs 右 ${inbodyAnalysis.symmetry.rightArmKg} kg`,
                                `Arms: L ${inbodyAnalysis.symmetry.leftArmKg} kg vs R ${inbodyAnalysis.symmetry.rightArmKg} kg`
                              )}
                            </span>
                            <span
                              className={
                                Math.abs(inbodyAnalysis.symmetry.armDiffPct ?? 0) >= 5
                                  ? 'text-[var(--warn)] font-bold'
                                  : 'text-[var(--ok)]'
                              }
                            >
                              {bi('差', 'Diff')} {Math.abs(inbodyAnalysis.symmetry.armDiffPct ?? 0)}%
                            </span>
                          </div>
                        )}
                        {inbodyAnalysis.symmetry.leftLegKg && inbodyAnalysis.symmetry.rightLegKg && (
                          <div className="elevated-panel p-2.5 flex items-center justify-between">
                            <span>
                              {bi(
                                `下肢：左 ${inbodyAnalysis.symmetry.leftLegKg} kg vs 右 ${inbodyAnalysis.symmetry.rightLegKg} kg`,
                                `Legs: L ${inbodyAnalysis.symmetry.leftLegKg} kg vs R ${inbodyAnalysis.symmetry.rightLegKg} kg`
                              )}
                            </span>
                            <span
                              className={
                                Math.abs(inbodyAnalysis.symmetry.legDiffPct ?? 0) >= 5
                                  ? 'text-[var(--warn)] font-bold'
                                  : 'text-[var(--ok)]'
                              }
                            >
                              {bi('差', 'Diff')} {Math.abs(inbodyAnalysis.symmetry.legDiffPct ?? 0)}%
                            </span>
                          </div>
                        )}
                        {inbodyAnalysis.symmetry.trunkKg && (
                          <div className="elevated-panel p-2.5 flex items-center justify-between">
                            <span>{bi('軀幹核心肌肉量', 'Trunk Lean Mass')}</span>
                            <strong>{inbodyAnalysis.symmetry.trunkKg} kg</strong>
                          </div>
                        )}
                      </div>
                      {inbodyAnalysis.symmetry.upperLowerNoteZh && (
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {inbodyAnalysis.symmetry.upperLowerNoteZh}
                        </p>
                      )}
                      {inbodyAnalysis.symmetry.imbalanceAlertsZh.map((alert, i) => (
                        <div
                          key={i}
                          className="rounded-lg bg-[var(--warn-soft)] text-[var(--warn)] p-2.5 text-[11px] flex items-start gap-1.5"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{alert}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {inbodyAnalysis.ecwStatus && (
                    <div className="surface-card p-4 space-y-2">
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <Droplets className="w-4 h-4 text-[var(--info)]" />
                        <span>{bi('ECW/TBW 水分與恢復指標', 'ECW/TBW Hydration & Inflammation')}</span>
                      </div>
                      <div className="font-mono-num text-xl font-bold">
                        {inbodyAnalysis.ecwStatus.ratio.toFixed(3)}
                      </div>
                      <p
                        className={`text-xs leading-relaxed ${
                          inbodyAnalysis.ecwStatus.level === 'elevated'
                            ? 'text-[var(--warn)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {inbodyAnalysis.ecwStatus.noteZh}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Multi-Series Interactive Trend Chart */}
              <div className="surface-card p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold">
                    {bi('體組成趨勢折線圖', 'Body Composition Trend Chart')}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['smm_bfm', bi('骨骼肌 vs 體脂肪', 'SMM vs BFM')],
                        ['pbf', bi('體脂率 %', 'Body Fat %')],
                        ['weight', bi('體重', 'Weight')],
                        ['score', bi('評分 / 內臟脂肪', 'Score / VFL')],
                      ] as const
                    ).map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setChartMode(k)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                          chartMode === k
                            ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'btn-ghost'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                {inbodyChartSeries.some((s) => s.points.length > 0) ? (
                  <MultiLineChart seriesList={inbodyChartSeries} />
                ) : (
                  <div className="elevated-panel p-6 text-center text-xs text-[var(--text-secondary)]">
                    {bi(
                      '目前切換的指標尚無足夠數據，點上方按鈕匯入 InBody 報告或切換到「體重」檢視。',
                      'Not enough entries for this chart metric yet — import an InBody report or switch to Weight view.'
                    )}
                  </div>
                )}
              </div>

              {/* History List */}
              <div className="surface-card p-4 space-y-2.5">
                <div className="text-xs font-bold">
                  {bi(
                    `測量歷史紀錄 (${sortedBodyStats.length})`,
                    `Measurement History (${sortedBodyStats.length})`
                  )}
                </div>
                {[...sortedBodyStats].reverse().map((s) => {
                  const open = expandedStatId === s.id;
                  return (
                    <div key={s.id} className="elevated-panel p-3 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedStatId(open ? null : s.id)}
                          className="flex flex-wrap items-center gap-2 text-left flex-1 min-w-0 font-mono-num"
                        >
                          <span className="text-[var(--text-secondary)]">{s.date}</span>
                          {s.source === 'inbody' && (
                            <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-sans font-bold">
                              {s.gymLocation ?? '24/7 InBody'}
                            </span>
                          )}
                          <span className="font-bold">
                            {formatWeight(s.weightKg, profile.weightUnit)}
                          </span>
                          {s.skeletalMuscleMassKg !== undefined && (
                            <span className="text-[var(--ok)]">
                              {bi('肌', 'SMM')} {formatWeight(s.skeletalMuscleMassKg, profile.weightUnit)}
                            </span>
                          )}
                          {s.bodyFatPct !== undefined && (
                            <span className="text-[var(--warn)]">
                              {bi('脂', 'PBF')} {s.bodyFatPct}%
                            </span>
                          )}
                          {s.inbodyScore !== undefined && (
                            <span className="text-[var(--info)]">
                              {s.inbodyScore}
                              {bi('分', 'pt')}
                            </span>
                          )}
                          {open ? (
                            <ChevronUp className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => db.bodyStats.delete(s.id)}
                          className="p-1 text-[var(--text-muted)] hover:text-[var(--danger)]"
                          title={bi('刪除紀錄', 'Delete entry')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {open && (
                        <div className="pt-2 border-t border-[var(--border-subtle)] grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-num text-[var(--text-secondary)]">
                          {s.bodyFatMassKg !== undefined && (
                            <div>{bi('體脂肪重：', 'BFM: ')}{s.bodyFatMassKg} kg</div>
                          )}
                          {s.bmi !== undefined && <div>BMI：{s.bmi}</div>}
                          {s.visceralFatLevel !== undefined && (
                            <div>{bi('內臟脂肪：', 'VFL: ')}Lv.{s.visceralFatLevel}</div>
                          )}
                          {s.bmrKcal !== undefined && <div>BMR：{s.bmrKcal} kcal</div>}
                          {s.whr !== undefined && <div>{bi('腰臀比：', 'WHR: ')}{s.whr}</div>}
                          {s.ecwRatio !== undefined && (
                            <div>ECW/TBW：{s.ecwRatio.toFixed(3)}</div>
                          )}
                          {s.segLeanLeftArmKg !== undefined && (
                            <div>{bi('左上肢：', 'L. Arm: ')}{s.segLeanLeftArmKg} kg</div>
                          )}
                          {s.segLeanRightArmKg !== undefined && (
                            <div>{bi('右上肢：', 'R. Arm: ')}{s.segLeanRightArmKg} kg</div>
                          )}
                          {s.segLeanTrunkKg !== undefined && (
                            <div>{bi('軀幹：', 'Trunk: ')}{s.segLeanTrunkKg} kg</div>
                          )}
                          {s.segLeanLeftLegKg !== undefined && (
                            <div>{bi('左下肢：', 'L. Leg: ')}{s.segLeanLeftLegKg} kg</div>
                          )}
                          {s.segLeanRightLegKg !== undefined && (
                            <div>{bi('右下肢：', 'R. Leg: ')}{s.segLeanRightLegKg} kg</div>
                          )}
                          {s.chestCm && <div>{bi('胸圍：', 'Chest: ')}{s.chestCm} cm</div>}
                          {s.armCm && <div>{bi('臂圍：', 'Arm: ')}{s.armCm} cm</div>}
                          {s.waistCm && <div>{bi('腰圍：', 'Waist: ')}{s.waistCm} cm</div>}
                          {s.thighCm && <div>{bi('腿圍：', 'Thigh: ')}{s.thighCm} cm</div>}
                          {s.note && (
                            <div className="col-span-2 sm:col-span-4 font-sans text-[var(--text-primary)]">
                              {bi('備註：', 'Note: ')}
                              {s.note}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {showInBodyModal && (
        <InBodyImportModal
          profile={profile}
          onClose={() => setShowInBodyModal(false)}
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
            setSubTab('heatmap');
            setPastSavedToast(
              bi(
                `已補登「${log.dayName}」！肌群恢復熱圖與近 7 日組數已立即更新。`,
                `Backfilled "${log.dayName}"! Recovery heatmaps and 7-day sets updated.`
              )
            );
            window.setTimeout(() => setPastSavedToast(null), 5000);
          }}
          onClose={() => setShowPastModal(false)}
        />
      )}

      {showCardioModal && (
        <CardioLogModal
          profile={profile}
          initialPostWorkout={true}
          onSaved={(saved) => {
            setShowCardioModal(false);
            setSubTab('cardio');
            setPastSavedToast(
              bi(
                `已儲存「${getCardioLabel(saved.type, lang)}」有氧紀錄（${Math.max(
                  1,
                  Math.round(saved.durationSec / 60)
                )} 分鐘 · 約 ${saved.estimatedCalories} kcal）！`,
                `Saved "${getCardioLabel(saved.type, lang)}" (${Math.max(
                  1,
                  Math.round(saved.durationSec / 60)
                )} min · ~${saved.estimatedCalories} kcal)!`
              )
            );
            window.setTimeout(() => setPastSavedToast(null), 5000);
          }}
          onClose={() => setShowCardioModal(false)}
        />
      )}
    </div>
  );
};
