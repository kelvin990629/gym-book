import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Flame,
  Plus,
  Scale,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { MuscleMapSvg } from '../components/MuscleMapSvg';
import { ALL_SUB_MUSCLE_IDS, SUB_MUSCLES } from '../data/muscles';
import { db } from '../db/database';
import {
  calculateMuscleRecovery,
  getPersonalizedLandmarks,
} from '../engine/prescription';
import {
  BodyStatEntry,
  Exercise,
  SubMuscleId,
  UserProfile,
  WorkoutLog,
} from '../types';
import {
  computeLoggedExerciseVolumeKg,
  estimate1RM,
  formatWeight,
  toDisplayWeight,
} from '../utils/metrics';

interface ProgressPageProps {
  workoutLogs: WorkoutLog[];
  bodyStats: BodyStatEntry[];
  allExercises: Exercise[];
  allExercisesMap: Record<string, Exercise>;
  profile: UserProfile;
}

type ProgressTab = 'heatmap' | 'lifts' | 'body';

function SimpleLineChart({
  points,
  unitLabel,
  color = '#F59E0B',
}: {
  points: Array<{ label: string; value: number }>;
  unitLabel: string;
  color?: string;
}) {
  if (points.length === 0) return null;

  const w = 520;
  const h = 180;
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const vals = points.map((p) => p.value);
  const rawMin = Math.min(...vals);
  const rawMax = Math.max(...vals);
  const span = Math.max(1, rawMax - rawMin);
  const minVal = Math.max(0, rawMin - span * 0.12);
  const maxVal = rawMax + span * 0.12;

  const coords = points.map((p, i) => {
    const x =
      points.length === 1
        ? padL + innerW / 2
        : padL + (i / (points.length - 1)) * innerW;
    const y = padT + innerH - ((p.value - minVal) / (maxVal - minVal)) * innerH;
    return { x, y, ...p };
  });

  const pathD = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-44 select-none">
      {/* Horizontal guide lines */}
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

      {/* Line */}
      {coords.length > 1 && (
        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Points + Labels */}
      {coords.map((c, idx) => {
        const showLabel =
          coords.length <= 6 || idx === 0 || idx === coords.length - 1;
        return (
          <g key={idx}>
            <circle cx={c.x} cy={c.y} r="4" fill={color} stroke="var(--bg-surface)" strokeWidth="1.5">
              <title>{`${c.label}: ${c.value} ${unitLabel}`}</title>
            </circle>
            {showLabel && (
              <text
                x={c.x}
                y={h - 6}
                textAnchor="middle"
                fill="var(--text-muted)"
                fontSize="10"
              >
                {c.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export const ProgressPage: React.FC<ProgressPageProps> = ({
  workoutLogs,
  bodyStats,
  allExercises,
  allExercisesMap,
  profile,
}) => {
  const [subTab, setSubTab] = useState<ProgressTab>('heatmap');
  const [heatmapMode, setHeatmapMode] = useState<'recovery' | 'volume'>('recovery');
  const [selectedMuscle, setSelectedMuscle] = useState<SubMuscleId | null>('upper_chest');

  // Logged exercise IDs sorted by frequency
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

  // Body stat form state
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
          labels[id] = '尚未記錄 · 恢復 100%';
        } else if (rec.recoveryPct >= 90) {
          colors[id] = '#22C55E';
          labels[id] = `已恢復 ${rec.recoveryPct}%（可全力訓練）`;
        } else if (rec.recoveryPct >= 60) {
          colors[id] = '#F59E0B';
          labels[id] = `恢復中 ${rec.recoveryPct}%（距上次 ${rec.hoursSinceLastTrained}h）`;
        } else {
          colors[id] = '#EF4444';
          labels[id] = `疲勞 ${rec.recoveryPct}%（距上次 ${rec.hoursSinceLastTrained}h）`;
        }
      } else {
        const sets = rec.weeklyEffectiveSets;
        if (sets === 0) {
          colors[id] = '#374557';
          labels[id] = `近7日 0 組（建議 ${lm.mavMin}-${lm.mavMax} 組）`;
        } else if (sets < lm.mev) {
          colors[id] = '#38BDF8';
          labels[id] = `近7日 ${sets} 組（偏少，低於 MEV ${lm.mev}）`;
        } else if (sets <= lm.mavMax) {
          colors[id] = '#22C55E';
          labels[id] = `近7日 ${sets} 組（最佳 MAV ${lm.mavMin}-${lm.mavMax}）`;
        } else if (sets <= lm.mrv) {
          colors[id] = '#F59E0B';
          labels[id] = `近7日 ${sets} 組（高訓練量，上限 ${lm.mrv}）`;
        } else {
          colors[id] = '#EF4444';
          labels[id] = `近7日 ${sets} 組（超過恢復上限 MRV ${lm.mrv}）`;
        }
      }
    }

    return { heatmapColors: colors, heatmapLabels: labels };
  }, [recoveryMap, heatmapMode, profile.level, profile.goal]);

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
        dateLabel: new Date(log.startedAt).toLocaleDateString('zh-TW', {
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
  }, [workoutLogs, activeLiftId, profile.weightUnit]);

  const sortedBodyStats = useMemo(
    () => [...bodyStats].sort((a, b) => a.date.localeCompare(b.date)),
    [bodyStats]
  );

  const handleSaveBodyStat = async (e: React.FormEvent) => {
    e.preventDefault();
    const wVal = Number(statWeight);
    if (!wVal || wVal <= 0) return;

    const weightKg =
      profile.weightUnit === 'kg' ? wVal : Math.round((wVal / 2.20462) * 10) / 10;

    await db.bodyStats.put({
      id: `stat_${Date.now()}`,
      date: statDate,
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
  };

  const totalWeeklySets = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 3600 * 1000;
    return workoutLogs
      .filter((l) => l.startedAt >= sevenDaysAgo)
      .reduce((sum, l) => sum + l.totalWorkingSets, 0);
  }, [workoutLogs]);

  return (
    <div className="space-y-4">
      {/* Header + Overview Cards */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
          訓練進度、肌群熱圖與體態追蹤
        </h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          檢視 27 個細部肌群恢復率、力量 1RM 成長曲線與體態圍度變化
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="surface-card p-3">
          <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-[var(--accent)]" />
            總完訓次數
          </div>
          <div className="font-mono-num text-xl font-bold mt-1">{workoutLogs.length}</div>
        </div>
        <div className="surface-card p-3">
          <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[var(--ok)]" />
            近 7 日正式組
          </div>
          <div className="font-mono-num text-xl font-bold mt-1">{totalWeeklySets}</div>
        </div>
        <div className="surface-card p-3">
          <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-[var(--info)]" />
            最新體重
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
      <div className="flex gap-1.5 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        {(
          [
            ['heatmap', '肌群熱圖與恢復', Activity],
            ['lifts', '動作 PR 與曲線', TrendingUp],
            ['body', '體態與圍度', Scale],
          ] as const
        ).map(([k, label, Icon]) => (
          <button
            key={k}
            type="button"
            onClick={() => setSubTab(k)}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
              subTab === k
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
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
                疲勞恢復狀態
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
                近7日組數達標度
              </button>
            </div>

            <div className="flex flex-wrap gap-3 text-[11px] text-[var(--text-secondary)]">
              {heatmapMode === 'recovery' ? (
                <>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#22C55E]" />
                    完全恢復 ≥90%
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]" />
                    恢復中 60-89%
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444]" />
                    疲勞 &lt;60%
                  </span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#38BDF8]" />
                    偏少 (&lt;MEV)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#22C55E]" />
                    最佳 MAV
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]" />
                    高量
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444]" />
                    超上限 MRV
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

          {/* Selected Muscle Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {ALL_SUB_MUSCLE_IDS.map((id) => {
              const rec = recoveryMap[id];
              const info = SUB_MUSCLES[id];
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
                    <span className="font-semibold">{info.nameZh.split('（')[0]}</span>
                    <span className="font-mono-num text-[11px]" style={{ color: heatmapColors[id] }}>
                      {heatmapMode === 'recovery'
                        ? `${rec.recoveryPct}%`
                        : `${rec.weeklyEffectiveSets} / ${lm.mavMax} 組`}
                    </span>
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                    {rec.hoursSinceLastTrained === null
                      ? '尚未有訓練紀錄'
                      : `上次訓練：${rec.hoursSinceLastTrained} 小時前 · 近7日 ${rec.weeklyEffectiveSets} 組`}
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
              選擇動作查看力量成長曲線：
            </label>
            <select
              value={activeLiftId}
              onChange={(e) => setSelectedLiftId(e.target.value)}
              className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold sm:w-80"
            >
              {loggedExerciseIds.length > 0 && (
                <optgroup label="已記錄過的動作">
                  {loggedExerciseIds.map((id) => {
                    const ex = allExercisesMap[id];
                    return ex ? (
                      <option key={id} value={id}>
                        {ex.nameZh} ({ex.nameEn})
                      </option>
                    ) : null;
                  })}
                </optgroup>
              )}
              <optgroup label="所有動作庫">
                {allExercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.nameZh} ({ex.nameEn})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {liftHistory.length === 0 ? (
            <div className="elevated-panel p-8 text-center text-xs text-[var(--text-secondary)]">
              此動作目前還沒有完訓紀錄。到「即時紀錄」完成一次訓練後，這裡會自動繪製推估 1RM 與訓練容量趨勢圖！
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="elevated-panel p-3">
                  <div className="text-[11px] text-[var(--text-secondary)]">歷史最佳推估 1RM</div>
                  <div className="font-mono-num text-lg font-bold text-[var(--accent)] mt-0.5">
                    {formatWeight(
                      Math.max(...liftHistory.map((r) => r.est1RmKg)),
                      profile.weightUnit
                    )}
                  </div>
                </div>
                <div className="elevated-panel p-3">
                  <div className="text-[11px] text-[var(--text-secondary)]">歷史最大使用重量</div>
                  <div className="font-mono-num text-lg font-bold mt-0.5">
                    {formatWeight(
                      Math.max(...liftHistory.map((r) => r.topWeightKg)),
                      profile.weightUnit
                    )}
                  </div>
                </div>
                <div className="elevated-panel p-3 col-span-2 sm:col-span-1">
                  <div className="text-[11px] text-[var(--text-secondary)]">單次最高容量 Volume</div>
                  <div className="font-mono-num text-lg font-bold text-[var(--ok)] mt-0.5">
                    {formatWeight(
                      Math.max(...liftHistory.map((r) => r.volumeKg)),
                      profile.weightUnit
                    )}
                  </div>
                </div>
              </div>

              <div className="elevated-panel p-3 space-y-1">
                <div className="text-xs font-semibold">
                  推估 1RM 趨勢（{profile.weightUnit}）
                </div>
                <SimpleLineChart
                  points={liftHistory.map((r) => ({
                    label: r.dateLabel,
                    value: toDisplayWeight(r.est1RmKg, profile.weightUnit),
                  }))}
                  unitLabel={profile.weightUnit}
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[var(--text-secondary)]">
                  歷史紀錄明細
                </div>
                {[...liftHistory].reverse().map((r, i) => (
                  <div
                    key={i}
                    className="elevated-panel px-3 py-2 flex items-center justify-between text-xs font-mono-num"
                  >
                    <span className="text-[var(--text-secondary)]">
                      {new Date(r.startedAt).toLocaleDateString('zh-TW')}
                    </span>
                    <span>最佳組：{r.bestSetText}</span>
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

      {/* SubTab 3: Body Weight & Measurements */}
      {subTab === 'body' && (
        <div className="space-y-4">
          <form onSubmit={handleSaveBodyStat} className="surface-card p-4 space-y-3 text-xs">
            <h2 className="font-bold text-sm">新增今日體態與圍度紀錄</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">日期</label>
                <input
                  type="date"
                  value={statDate}
                  onChange={(e) => setStatDate(e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  體重 ({profile.weightUnit}) *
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
                <label className="text-[var(--text-secondary)] block mb-1">體脂率 (%)</label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="例 15.2"
                  value={statBf}
                  onChange={(e) => setStatBf(e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">胸圍 (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={statChest}
                  onChange={(e) => setStatChest(e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">臂圍 (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={statArm}
                  onChange={(e) => setStatArm(e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">腰圍 (cm)</label>
                <input
                  type="number"
                  step="0.5"
                  value={statWaist}
                  onChange={(e) => setStatWaist(e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">腿圍 (cm)</label>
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
                  <span>儲存紀錄</span>
                </button>
              </div>
            </div>
          </form>

          {sortedBodyStats.length > 0 && (
            <div className="surface-card p-4 space-y-3">
              <div className="text-xs font-semibold">體重趨勢（{profile.weightUnit}）</div>
              <SimpleLineChart
                points={sortedBodyStats.map((s) => ({
                  label: s.date.slice(5),
                  value: toDisplayWeight(s.weightKg, profile.weightUnit),
                }))}
                unitLabel={profile.weightUnit}
                color="#38BDF8"
              />

              <div className="space-y-1.5 pt-2">
                {[...sortedBodyStats].reverse().map((s) => (
                  <div
                    key={s.id}
                    className="elevated-panel p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[var(--text-secondary)]">{s.date}</span>
                      <span className="font-bold">
                        {formatWeight(s.weightKg, profile.weightUnit)}
                      </span>
                      {s.bodyFatPct !== undefined && (
                        <span className="text-[var(--info)]">體脂 {s.bodyFatPct}%</span>
                      )}
                      {s.chestCm && <span>胸 {s.chestCm}cm</span>}
                      {s.armCm && <span>臂 {s.armCm}cm</span>}
                      {s.waistCm && <span>腰 {s.waistCm}cm</span>}
                      {s.thighCm && <span>腿 {s.thighCm}cm</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => db.bodyStats.delete(s.id)}
                      className="p-1 text-[var(--text-muted)] hover:text-[var(--danger)]"
                      title="刪除"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
