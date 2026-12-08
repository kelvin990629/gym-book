import React, { useState } from 'react';
import { Award, CheckCircle2, Flame, Watch, X } from 'lucide-react';
import { useLanguage } from '../i18n';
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
  const { lang, bi } = useLanguage();
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const payload = buildAppleHealthPayload(log, profile.bodyWeightKg, lang);

  const handleAppleWatchSync = async () => {
    const res = await syncWorkoutViaAppleShortcut(
      profile.appleShortcutName,
      payload
    );
    setSyncStatus(
      res.launched
        ? bi(
            '已複製訓練摘要並嘗試喚起 Apple 捷徑（iOS 會自動寫入健康與 Apple Watch 圓環）！若尚未建立捷徑，可前往「訓練法＆設定」照 4 步驟設定。',
            'Workout summary copied and Apple Shortcut triggered (iOS logs to Apple Health & Watch rings)! If you have not created the shortcut yet, follow the 4-step guide in Methods & Settings.'
          )
        : bi(
            '已複製訓練 JSON 至剪貼簿，請於 iPhone 捷徑執行匯入 Apple Health。',
            'Workout JSON copied to clipboard. Run the iOS Shortcut to import into Apple Health.'
          )
    );
  };

  const shownBaselines = baselinePrNames.slice(0, 6);
  const extraBaselineCount = Math.max(0, baselinePrNames.length - shownBaselines.length);
  const separator = bi('、', ', ');

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="surface-card w-full max-w-md rounded-2xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--ok-soft)] text-[var(--ok)] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-lg">
                {bi('訓練完成！漂亮一仗', 'Workout Complete! Great Session')}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] truncate">{log.dayName}</p>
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

        <div className="grid grid-cols-3 gap-2.5">
          <div className="elevated-panel p-3 text-center">
            <div className="text-[11px] text-[var(--text-secondary)]">
              {bi('訓練時長', 'Duration')}
            </div>
            <div className="font-mono-num font-bold text-base mt-0.5">
              {formatDuration(log.durationSec)}
            </div>
          </div>
          <div className="elevated-panel p-3 text-center">
            <div className="text-[11px] text-[var(--text-secondary)]">
              {bi('有效正式組', 'Working Sets')}
            </div>
            <div className="font-mono-num font-bold text-base mt-0.5">
              {bi(`${log.totalWorkingSets} 組`, `${log.totalWorkingSets} sets`)}
            </div>
          </div>
          <div className="elevated-panel p-3 text-center">
            <div className="text-[11px] text-[var(--text-secondary)]">
              {bi('總容量 Volume', 'Total Volume')}
            </div>
            <div className="font-mono-num font-bold text-base mt-0.5">
              {formatWeight(log.totalVolumeKg, profile.weightUnit)}
            </div>
          </div>
        </div>

        <div className="elevated-panel p-3 flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
            <Flame className="w-4 h-4 text-[var(--accent)]" />
            {bi('估算重訓動態消耗', 'Est. Active Burn')}
          </span>
          <span className="font-mono-num font-bold text-sm">
            ~{payload.estimatedCaloriesKcal} kcal
          </span>
        </div>

        {newPrNames.length > 0 && (
          <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent)]">
              <Award className="w-4 h-4" />
              <span>{bi('本次突破個人紀錄 (PR)！', 'New Personal Record (PR)!')}</span>
            </div>
            <div className="text-xs text-[var(--text-primary)]">
              {newPrNames.join(separator)}
            </div>
          </div>
        )}

        {shownBaselines.length > 0 && (
          <div className="rounded-xl border border-[var(--info)]/35 bg-[var(--info-soft)] p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--info)]">
              <Award className="w-4 h-4" />
              <span>
                {bi(
                  '首次建立個人基準紀錄（下次將自動計算漸進負重目標）',
                  'First Baseline Recorded (Auto-targets progression next time)'
                )}
              </span>
            </div>
            <div className="text-xs text-[var(--text-primary)]">
              {shownBaselines.join(separator)}
              {extraBaselineCount > 0
                ? bi(
                    ` 等 ${baselinePrNames.length} 個動作`,
                    ` (+${extraBaselineCount} more, ${baselinePrNames.length} total)`
                  )
                : ''}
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
              <Flame className="w-4 h-4 shrink-0" />
              <span>
                {bi(
                  '接續紀錄有氧燃脂（跑步機／樓梯機）',
                  'Log Post-Workout Cardio (Treadmill / StairMaster)'
                )}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={handleAppleWatchSync}
            className="w-full py-2.5 px-4 rounded-xl btn-ghost flex items-center justify-center gap-2 text-sm font-semibold border-[var(--info)]/40 text-[var(--info)]"
          >
            <Watch className="w-4 h-4 shrink-0" />
            <span>
              {bi(
                '同步至 Apple Health / Apple Watch（iOS 捷徑）',
                'Sync to Apple Health / Watch (iOS Shortcut)'
              )}
            </span>
          </button>

          {syncStatus && (
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed bg-[var(--bg-elevated)] p-2.5 rounded-lg">
              {syncStatus}
            </p>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl btn-accent text-sm font-bold"
          >
            {bi('回到主畫面', 'Back to Home')}
          </button>
        </div>
      </div>
    </div>
  );
};
