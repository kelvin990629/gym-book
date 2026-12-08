import React, { useMemo, useState } from 'react';
import { Activity, Flame, HeartPulse, Info, Sparkles, Timer, X } from 'lucide-react';
import { db } from '../db/database';
import { useLanguage } from '../i18n';
import { CardioLog, CardioType, UserProfile, WorkoutLog } from '../types';
import {
  CARDIO_PRESETS,
  CARDIO_TYPE_ORDER,
  estimateCardioCalories,
  getCardioPresetText,
} from '../utils/cardio';
import { combineLocalDateTime, toLocalDateTimeParts } from '../utils/session';
import { NumericCellInput } from './NumericCellInput';

interface CardioLogModalProps {
  profile: UserProfile;
  initialPostWorkout?: boolean;
  linkedWorkoutLog?: WorkoutLog;
  onSaved: (log: CardioLog) => void;
  onClose: () => void;
}

const DURATION_CHIPS = [15, 20, 30, 45];

export const CardioLogModal: React.FC<CardioLogModalProps> = ({
  profile,
  initialPostWorkout = false,
  linkedWorkoutLog,
  onSaved,
  onClose,
}) => {
  const { lang, bi } = useLanguage();
  const defaultType: CardioType = 'treadmill_incline_walk';
  const initialPreset = CARDIO_PRESETS[defaultType];

  const baseDateTime = useMemo(() => {
    const ts = linkedWorkoutLog ? linkedWorkoutLog.endedAt : Date.now();
    return toLocalDateTimeParts(ts);
  }, [linkedWorkoutLog]);

  const [type, setType] = useState<CardioType>(defaultType);
  const [dateStr, setDateStr] = useState(baseDateTime.date);
  const [timeStr, setTimeStr] = useState(baseDateTime.time);
  const [durationMin, setDurationMin] = useState<number>(initialPreset.defaultDurationMin);
  const [inclinePct, setInclinePct] = useState<number | undefined>(
    initialPreset.defaultInclinePct
  );
  const [speedKmh, setSpeedKmh] = useState<number | undefined>(
    initialPreset.defaultSpeedKmh
  );
  const [level, setLevel] = useState<number | undefined>(initialPreset.defaultLevel);
  const [floors, setFloors] = useState<number | undefined>(undefined);
  const [distanceKm, setDistanceKm] = useState<number | undefined>(undefined);
  const [avgHeartRate, setAvgHeartRate] = useState<number | undefined>(undefined);
  const [manualKcal, setManualKcal] = useState<number | undefined>(undefined);
  const [postWorkout, setPostWorkout] = useState<boolean>(
    initialPostWorkout || Boolean(linkedWorkoutLog)
  );
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const preset = CARDIO_PRESETS[type];
  const presetText = getCardioPresetText(type, lang);

  const handleSelectType = (nextType: CardioType) => {
    const nextPreset = CARDIO_PRESETS[nextType];
    setType(nextType);
    setDurationMin(nextPreset.defaultDurationMin);
    setInclinePct(nextPreset.defaultInclinePct);
    setSpeedKmh(nextPreset.defaultSpeedKmh);
    setLevel(nextPreset.defaultLevel);
    setFloors(undefined);
    setDistanceKm(undefined);
    setManualKcal(undefined);
  };

  const applyTimePreset = (offsetDays: number) => {
    const ts = Date.now() + offsetDays * 86400 * 1000;
    const parts = toLocalDateTimeParts(ts);
    setDateStr(parts.date);
    setTimeStr(parts.time);
  };

  const autoCalories = useMemo(
    () =>
      estimateCardioCalories({
        type,
        durationSec: Math.max(1, durationMin) * 60,
        bodyWeightKg: profile.bodyWeightKg,
        inclinePct,
        speedKmh,
        level,
      }),
    [type, durationMin, profile.bodyWeightKg, inclinePct, speedKmh, level]
  );

  const effectiveCalories = manualKcal !== undefined ? manualKcal : autoCalories;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const safeDurationMin = Math.max(1, Math.min(360, durationMin || 1));
    setSaving(true);
    try {
      const startedAt = combineLocalDateTime(dateStr, timeStr);
      const entry: CardioLog = {
        id: `cardio_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type,
        startedAt,
        durationSec: safeDurationMin * 60,
        estimatedCalories: Math.max(1, Math.round(effectiveCalories)),
        inclinePct: preset.showInclineSpeed ? inclinePct : undefined,
        speedKmh: preset.showInclineSpeed ? speedKmh : undefined,
        level:
          preset.showLevelFloors || type === 'stationary_bike' || type === 'rowing_machine'
            ? level
            : undefined,
        floors: preset.showLevelFloors ? floors : undefined,
        distanceKm: preset.showDistance ? distanceKm : undefined,
        avgHeartRate,
        postWorkout,
        linkedWorkoutLogId: linkedWorkoutLog?.id,
        note: note.trim() || undefined,
      };
      await db.cardioLogs.put(entry);
      onSaved(entry);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="surface-card w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[var(--warn-soft)] text-[var(--warn)] flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-base">
                {bi('紀錄有氧燃脂訓練', 'Log Fat-Burn Cardio')}
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {linkedWorkoutLog
                  ? bi(
                      `接續重訓：${linkedWorkoutLog.dayName}（自動連結本次訓練）`,
                      `After lifting: ${linkedWorkoutLog.dayName} (auto-linked)`
                    )
                  : bi(
                      '支援跑步機爬坡、樓梯機、慢跑等有氧，即時估算消脂耗能',
                      'Incline walk, StairMaster, running & more with live calorie burn estimates'
                    )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={bi('關閉視窗', 'Close modal')}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-4 overflow-y-auto space-y-4 text-xs flex-1">
          {/* Cardio Machine Selector */}
          <div className="space-y-2">
            <div className="font-semibold text-[var(--text-secondary)]">
              {bi('選擇有氧器材／項目', 'Select Cardio Machine / Activity')}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CARDIO_TYPE_ORDER.map((key) => {
                const itemText = getCardioPresetText(key, lang);
                const active = type === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleSelectType(key)}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]'
                        : 'bg-[var(--bg-elevated)]/70 border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center justify-between gap-1">
                      <span className="truncate">{itemText.label}</span>
                      {(key === 'treadmill_incline_walk' || key === 'stairmaster') && (
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded font-semibold shrink-0 whitespace-nowrap ${
                            active
                              ? 'bg-black/20 text-[var(--accent-fg)]'
                              : 'bg-[var(--warn-soft)] text-[var(--warn)]'
                          }`}
                        >
                          {bi('消脂熱門', 'Top Burn')}
                        </span>
                      )}
                    </div>
                    <div
                      className={`text-[10px] mt-0.5 line-clamp-1 ${
                        active ? 'opacity-85' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {itemText.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Time + Post Workout toggle */}
          <div className="elevated-panel p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text-primary)]">
                {bi('日期與時段', 'Date & Time')}
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => applyTimePreset(0)}
                  className="px-2.5 py-1 rounded-lg btn-ghost text-[11px]"
                >
                  {bi('剛完成', 'Just Now')}
                </button>
                <button
                  type="button"
                  onClick={() => applyTimePreset(-1)}
                  className="px-2.5 py-1 rounded-lg btn-ghost text-[11px]"
                >
                  {bi('昨天此時', 'Yesterday')}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={dateStr}
                aria-label={bi('日期', 'Date')}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
              />
              <input
                type="time"
                value={timeStr}
                aria-label={bi('時間', 'Time')}
                onChange={(e) => setTimeStr(e.target.value)}
                className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer pt-0.5 select-none">
              <input
                type="checkbox"
                checked={postWorkout}
                onChange={(e) => setPostWorkout(e.target.checked)}
                className="rounded accent-[var(--accent)] w-4 h-4 shrink-0"
              />
              <span className="text-[var(--text-primary)] font-medium">
                {bi(
                  '標記為「重訓後燃脂有氧」（肝醣先消耗後做有氧更利減脂）',
                  'Post-Workout Fat Burn (post-lift cardio taps fat efficiently)'
                )}
              </span>
            </label>
          </div>

          {/* Duration & Machine Parameters */}
          <div className="elevated-panel p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold flex items-center gap-1.5">
                <Timer className="w-3.5 h-3.5 text-[var(--accent)]" />
                {bi('時長與機台參數', 'Duration & Machine Settings')}
              </span>
              <div className="flex gap-1">
                {DURATION_CHIPS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDurationMin(m)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-num font-semibold ${
                      durationMin === m
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'btn-ghost'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                  {bi('時長 (分鐘) *', 'Duration (min) *')}
                </label>
                <NumericCellInput
                  mode="integer"
                  min={1}
                  max={360}
                  allowEmpty={false}
                  value={durationMin}
                  ariaLabel={bi('時長 (分鐘)', 'Duration (min)')}
                  onCommit={(v) => setDurationMin(v ?? 20)}
                  className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
                />
              </div>

              {preset.showInclineSpeed && (
                <>
                  <div>
                    <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                      {bi('坡度 Incline (%)', 'Incline (%)')}
                    </label>
                    <NumericCellInput
                      mode="decimal"
                      min={0}
                      max={30}
                      placeholder={bi('例 12', 'e.g. 12')}
                      value={inclinePct}
                      ariaLabel={bi('坡度 (%)', 'Incline (%)')}
                      onCommit={setInclinePct}
                      className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                      {bi('速度 Speed (km/h)', 'Speed (km/h)')}
                    </label>
                    <NumericCellInput
                      mode="decimal"
                      min={1}
                      max={25}
                      placeholder={bi('例 4.8', 'e.g. 4.8')}
                      value={speedKmh}
                      ariaLabel={bi('速度 (km/h)', 'Speed (km/h)')}
                      onCommit={setSpeedKmh}
                      className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
                    />
                  </div>
                </>
              )}

              {(preset.showLevelFloors ||
                type === 'stationary_bike' ||
                type === 'rowing_machine') && (
                <div>
                  <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                    {bi('阻力 / 速度等級 (Lv.)', 'Resistance Lv.')}
                  </label>
                  <NumericCellInput
                    mode="integer"
                    min={1}
                    max={25}
                    placeholder={bi('例 7', 'e.g. 7')}
                    value={level}
                    ariaLabel={bi('阻力等級', 'Resistance Lv.')}
                    onCommit={setLevel}
                    className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
                  />
                </div>
              )}

              {preset.showLevelFloors && (
                <div>
                  <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                    {bi('總樓層數 Floors (選填)', 'Floors (optional)')}
                  </label>
                  <NumericCellInput
                    mode="integer"
                    min={1}
                    max={500}
                    placeholder={bi('例 50', 'e.g. 50')}
                    value={floors}
                    ariaLabel={bi('總樓層數', 'Floors')}
                    onCommit={setFloors}
                    className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
                  />
                </div>
              )}

              {preset.showDistance && (
                <div>
                  <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                    {bi('距離 (km · 選填)', 'Distance (km · optional)')}
                  </label>
                  <NumericCellInput
                    mode="decimal"
                    min={0.1}
                    max={100}
                    placeholder={bi('例 2.4', 'e.g. 2.4')}
                    value={distanceKm}
                    ariaLabel={bi('距離 (km)', 'Distance (km)')}
                    onCommit={setDistanceKm}
                    className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
                  />
                </div>
              )}

              <div>
                <label className="text-[11px] text-[var(--text-secondary)] block mb-1 flex items-center gap-1">
                  <HeartPulse className="w-3 h-3 text-[var(--danger)]" />
                  <span>{bi('平均心率 (bpm · 選填)', 'Avg HR (bpm · optional)')}</span>
                </label>
                <NumericCellInput
                  mode="integer"
                  min={50}
                  max={220}
                  placeholder={bi('例 135', 'e.g. 135')}
                  value={avgHeartRate}
                  ariaLabel={bi('平均心率 (bpm)', 'Avg HR (bpm)')}
                  onCommit={setAvgHeartRate}
                  className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
                />
              </div>
            </div>
          </div>

          {/* Live Calorie Estimation */}
          <div className="rounded-xl border border-[var(--warn)]/35 bg-[var(--warn-soft)]/50 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--warn)]">
                <Sparkles className="w-4 h-4" />
                <span>{bi('ACSM／METs 估算消耗熱量', 'ACSM / METs Calorie Estimate')}</span>
              </div>
              <div className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                {bi(`約 ${effectiveCalories} kcal`, `~${effectiveCalories} kcal`)}
              </div>
            </div>
            <div className="grid grid-cols-[1fr_auto] gap-2 items-center">
              <div>
                <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                  {bi(
                    '如欲改用機台或 Apple Watch 顯示熱量，可直接微調 (kcal)',
                    'Optional: override with machine or Apple Watch reading (kcal)'
                  )}
                </label>
                <NumericCellInput
                  mode="integer"
                  min={1}
                  max={3000}
                  placeholder={bi(`自動估算 ${autoCalories} kcal`, `Auto ${autoCalories} kcal`)}
                  value={manualKcal}
                  ariaLabel={bi('自訂消耗熱量 (kcal)', 'Manual calories (kcal)')}
                  onCommit={setManualKcal}
                  className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
                />
              </div>
              {manualKcal !== undefined && (
                <button
                  type="button"
                  onClick={() => setManualKcal(undefined)}
                  className="mt-4 px-2.5 py-1.5 rounded-lg btn-ghost text-[11px]"
                >
                  {bi('重設自動估算', 'Reset Auto')}
                </button>
              )}
            </div>
          </div>

          {/* Machine Tip & Note */}
          <div className="rounded-xl bg-[var(--bg-elevated)]/80 border border-[var(--border-subtle)] p-2.5 flex items-start gap-2 text-[11px] text-[var(--text-secondary)] leading-relaxed">
            <Info className="w-3.5 h-3.5 text-[var(--info)] shrink-0 mt-0.5" />
            <span>{presetText.tip}</span>
          </div>

          <div>
            <label className="text-[var(--text-secondary)] block mb-1">
              {bi(
                '備註（例：Zone 2 邊追劇完成、膝蓋無不適）',
                'Notes (e.g., Zone 2 steady pace, knees felt great)'
              )}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={bi('選填備註...', 'Optional notes...')}
              className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-1.5"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
            >
              {bi('取消', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-[1.5] py-2.5 rounded-xl btn-accent text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Activity className="w-4 h-4" />
              <span>
                {saving
                  ? bi('儲存中...', 'Saving...')
                  : bi('儲存有氧燃脂紀錄', 'Save Cardio Log')}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
