import React from 'react';
import { AlertTriangle, Download, RotateCcw } from 'lucide-react';
import { getStoredLanguage } from '../i18n';
import { buildBackupPayload, triggerDownloadFile } from '../utils/backup';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : String(error),
    };
  }

  private handleEmergencyExport = async () => {
    const isEn = getStoredLanguage() === 'en';
    try {
      const payload = await buildBackupPayload();
      triggerDownloadFile(
        `gymbook-emergency-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(payload, null, 2)
      );
    } catch {
      window.alert(
        isEn
          ? 'Could not read local database automatically. Please reload the page and try again.'
          : '無法自動讀取資料庫，請重新整理頁面後再試。'
      );
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isEn = getStoredLanguage() === 'en';

    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-4">
        <div className="surface-card max-w-md w-full p-6 space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-bold text-lg">
              {isEn ? 'Unexpected Page Error' : '頁面發生非預期錯誤'}
            </h1>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {isEn
                ? 'All of your workouts, cardio logs, and body stats remain safely stored in local IndexedDB.'
                : '你的所有訓練與 InBody 資料皆安全保存在本機 IndexedDB，不會因畫面異常而遺失。'}
            </p>
            {this.state.errorMessage && (
              <p className="text-[11px] font-mono-num text-[var(--danger)] bg-[var(--bg-elevated)] p-2 rounded-lg break-words">
                {this.state.errorMessage}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-4 rounded-xl btn-accent text-sm inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEn ? 'Reload GymBook' : '重新載入 GymBook'}</span>
            </button>
            <button
              type="button"
              onClick={this.handleEmergencyExport}
              className="w-full py-2.5 px-4 rounded-xl btn-ghost text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>{isEn ? 'Export Local JSON Backup' : '匯出本機 JSON 備份'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
