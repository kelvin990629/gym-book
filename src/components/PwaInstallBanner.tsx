import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import {
  isIosSafari,
  isStandalonePwa,
  triggerInstallPrompt,
  usePwaState,
} from '../utils/pwa';

const DISMISS_KEY = 'gymbook_install_dismissed';

export const PwaInstallBanner: React.FC = () => {
  const { deferredInstallPrompt } = usePwaState();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (dismissed || isStandalonePwa()) return null;

  const iosSafari = isIosSafari();
  if (!deferredInstallPrompt && !iosSafari) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage failure
    }
  };

  return (
    <div className="mb-3 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-xs">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] flex items-center justify-center shrink-0">
          <Smartphone className="w-4 h-4" />
        </div>
        {deferredInstallPrompt ? (
          <div className="min-w-0">
            <div className="font-bold text-[var(--text-primary)]">
              安裝 GymBook 到手機桌面
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] truncate">
              今晚去健身房免網路也能秒開計時、看動作圖！
            </div>
          </div>
        ) : (
          <div className="min-w-0">
            <div className="font-bold text-[var(--text-primary)] flex items-center gap-1">
              <span>加到 iPhone 主畫面</span>
              <Share className="w-3.5 h-3.5 text-[var(--accent)] inline" />
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] leading-snug">
              點底部「分享」→「加入主畫面」，今晚在健身房全螢幕離線使用
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {deferredInstallPrompt && (
          <button
            type="button"
            onClick={() => void triggerInstallPrompt()}
            className="px-3 py-1.5 rounded-lg btn-accent text-xs inline-flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>安裝 App</span>
          </button>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]"
          aria-label="關閉安裝提示"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
