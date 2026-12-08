import React, { useState } from 'react';
import { Award, CheckCircle2, Flame, Watch, X } from 'lucide-react';
import { UserProfile, WorkoutLog } from '../types';
import {
  buildAppleHealthPayload,
  syncWorkoutViaAppleShortcut,
} from '../utils/appleHealth';
import { formatDuration, formatWeight } from '../utils/metrics';

interface WorkoutSummaryModalProps {
  log: WorkoutLog;
  newPrNames: string[];
  baselinePrNames?: string[];
  profile: UserProfile;
  onAddPostWorkoutCardio?: () => void;
  onClose: () => void;
}

export const WorkoutSummaryModal: React.FC<WorkoutSummaryModalProps> = ({
  log,
  newPrNames,
  baselinePrNames = [],
  profile,
  onAddPostWorkoutCardio,
  onClose,
}) => {
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const payload = buildAppleHealthPayload(log, profile.bodyWeightKg);

  const handleAppleWatchSync = async () => {
    const res = await syncWorkoutViaAppleShortcut(
      profile.appleShortcutName,
      payload
    );
    setSyncStatus(
      res.launched
        ? '已複製訓練摘要並嘗試喚起 Apple 捷徑（iOS 會自動寫入健康與 Apple Watch 圓環）！若尚未建立捷徑，可前往「訓練法＆設定」照 4 步驟設定。'
        : '已複製訓練 JSON 至剪貼簿，請於 iPhone 捷徑執行匯入 Apple Health。'
    );
  };

  const shownBaselines = baselinePrNames.slice(0, 6);
  const extraBaselineCount = Math.max(0, baselinePrNames.length - shownBaselines.length);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="surface-card w-full max-w-md rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-bold text-lg">訓練完成！漂亮一仗</h2>
              <p className="text-xs text-[var(--text-secondary)]">{log.dayName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="elevated-panel p-3 text-center">
            <div className="text-[11px] text-[var(--text-secondary)]">訓練時長</div>
            <div className="font-mono-num font-bold text-base mt-0.5">
              {formatDuration(log.durationSec)}
            </div>
          </div>
          <div className="elevated-panel p-3 text-center">
            <div className="text-[11px] text-[var(--text-secondary)]">有效正式組</div>
            <div className="font-mono-num font-bold text-base mt-0.5">
              {log.totalWorkingSets} 組
            </div>
          </div>
          <div className="elevated-panel p-3 text-center">
            <div className="text-[11px] text-[var(--text-secondary)]">總容量 Volume</div>
            <div className="font-mono-num font-bold text-base mt-0.5">
              {formatWeight(log.totalVolumeKg, profile.weightUnit)}
            </div>
          </div>
        </div>

        <div className="elevated-panel p-3 flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
            <Flame className="w-4 h-4 text-[var(--accent)]" />
            估算重訓動態消耗
          </span>
          <span className="font-mono-num font-bold text-sm">
            ~{payload.estimatedCaloriesKcal} kcal
          </span>
        </div>

        {newPrNames.length > 0 && (
          <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent)]">
              <Award className="w-4 h-4" />
              <span>本次突破個人紀錄 (PR)！</span>
            </div>
            <div className="text-xs text-[var(--text-primary)]">
              {newPrNames.join('、')}
            </div>
          </div>
        )}

        {shownBaselines.length > 0 && (
          <div className="rounded-xl border border-[var(--info)]/35 bg-[var(--info-soft)] p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--info)]">
              <Award className="w-4 h-4" />
              <span>首次建立個人基準紀錄（下次將自動計算漸進負重目標）</span>
            </div>
            <div className="text-xs text-[var(--text-primary)]">
              {shownBaselines.join('、')}
              {extraBaselineCount > 0 ? ` 等 ${baselinePrNames.length} 個動作` : ''}
            </div>
          </div>
        )}

        <div className="space-y-2 pt-1">
          {onAddPostWorkoutCardio && (
            <button
              type="button"
              onClick={onAddPostWorkoutCardio}
              className="w-full py-2.5 px-4 rounded-xl btn-ghost flex items-center justify-center gap-2 text-sm font-semibold border-[var(--warn)]/40 text-[var(--warn)]"
            >
              <Flame className="w-4 h-4" />
              <span>接續紀錄有氧燃脂（跑步機／樓梯機）</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleAppleWatchSync}
            className="w-full py-2.5 px-4 rounded-xl btn-ghost flex items-center justify-center gap-2 text-sm font-semibold border-[var(--info)]/40 text-[var(--info)]"
          >
            <Watch className="w-4 h-4" />
            <span>同步至 Apple Health / Apple Watch（iOS 捷徑）</span>
          </button>

          {syncStatus && (
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-elevated)] p-2.5 rounded-lg">
              {syncStatus}
            </p>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl btn-accent text-sm"
          >
            回到主畫面
          </button>
        </div>
      </div>
    </div>
  );
};
