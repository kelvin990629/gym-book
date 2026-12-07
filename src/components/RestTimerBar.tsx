import React from 'react';
import { Minus, Plus, SkipForward, Timer, Volume2, VolumeX } from 'lucide-react';
import { formatDuration } from '../utils/metrics';

interface RestTimerBarProps {
  remainingSec: number;
  totalSec: number;
  isRunning: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onAdjust: (deltaSec: number) => void;
  onStop: () => void;
}

export const RestTimerBar: React.FC<RestTimerBarProps> = ({
  remainingSec,
  totalSec,
  isRunning,
  soundEnabled,
  onToggleSound,
  onAdjust,
  onStop,
}) => {
  if (!isRunning && remainingSec <= 0) return null;

  const pct = totalSec > 0 ? Math.min(100, Math.max(0, (remainingSec / totalSec) * 100)) : 0;

  return (
    <div className="fixed bottom-[4.4rem] md:bottom-4 left-3 right-3 md:left-auto md:right-6 md:w-96 z-40 surface-card shadow-2xl overflow-hidden border-[var(--accent)]/45">
      <div className="h-1 w-full bg-[var(--bg-elevated)]">
        <div
          className="h-full bg-[var(--accent)] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <Timer className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[11px] text-[var(--text-secondary)]">組間休息倒數</div>
            <div className="font-mono-num text-lg font-bold leading-tight text-[var(--text-primary)]">
              {formatDuration(remainingSec)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAdjust(-15)}
            className="px-2 py-1.5 rounded-lg btn-ghost text-xs font-mono-num flex items-center gap-0.5"
            title="減少15秒"
          >
            <Minus className="w-3 h-3" />
            15s
          </button>
          <button
            type="button"
            onClick={() => onAdjust(15)}
            className="px-2 py-1.5 rounded-lg btn-ghost text-xs font-mono-num flex items-center gap-0.5"
            title="增加15秒"
          >
            <Plus className="w-3 h-3" />
            15s
          </button>
          <button
            type="button"
            onClick={onToggleSound}
            className="p-1.5 rounded-lg btn-ghost text-[var(--text-secondary)]"
            title={soundEnabled ? '靜音提示' : '開啟音效'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onStop}
            className="px-2.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold flex items-center gap-1"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>跳過</span>
          </button>
        </div>
      </div>
    </div>
  );
};
