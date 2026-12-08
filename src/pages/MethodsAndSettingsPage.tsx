import React, { useRef, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  CloudDownload,
  CloudUpload,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Moon,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sun,
  Upload,
  Watch,
} from 'lucide-react';
import { EQUIPMENT_LABELS } from '../data/exercises';
import {
  METHOD_CATEGORY_LABELS,
  TRAINING_METHODS,
} from '../data/trainingMethods';
import { db } from '../db/database';
import {
  BodyStatEntry,
  CardioLog,
  EquipmentType,
  Exercise,
  ExperienceLevel,
  TrainingGoal,
  TrainingMethod,
  UserProfile,
  WorkoutLog,
} from '../types';
import {
  buildAppleHealthPayload,
  exportBodyStatsToCsv,
  exportCardioLogsToCsv,
  exportWorkoutsToCsv,
  syncWorkoutViaAppleShortcut,
} from '../utils/appleHealth';
import {
  buildBackupPayload,
  importBackupPayload,
  triggerDownloadFile,
  validateBackupPayload,
} from '../utils/backup';
import { pullFromPrivateGist, pushToPrivateGist } from '../utils/gistSync';
import {
  APP_VERSION,
  applyAppUpdate,
  checkForAppUpdate,
  usePwaState,
} from '../utils/pwa';

interface MethodsAndSettingsPageProps {
  profile: UserProfile;
  workoutLogs: WorkoutLog[];
  bodyStats: BodyStatEntry[];
  cardioLogs: CardioLog[];
  allExercisesMap: Record<string, Exercise>;
}

export const MethodsAndSettingsPage: React.FC<MethodsAndSettingsPageProps> = ({
  profile,
  workoutLogs,
  bodyStats,
  cardioLogs,
  allExercisesMap,
}) => {
  const [subTab, setSubTab] = useState<'methods' | 'settings'>('methods');
  const [methodCat, setMethodCat] = useState<TrainingMethod['category'] | 'all'>('all');
  const [expandedMethodId, setExpandedMethodId] = useState<string | null>(
    TRAINING_METHODS[0].id
  );

  const pwaState = usePwaState();

  // Sync & Backup Feedback
  const [syncMessage, setSyncMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateMsg(null);
    const res = await checkForAppUpdate();
    setCheckingUpdate(false);
    if (res === 'updated') {
      setUpdateMsg('偵測到 GymBook 新版本，請點擊右側「立即更新至最新版」！');
    } else if (res === 'up-to-date') {
      setUpdateMsg(`目前已是最新正式版 v${APP_VERSION}。`);
    } else {
      setUpdateMsg('目前環境未啟用 Service Worker（離線更新僅於 HTTPS / 已安裝 PWA 啟用）。');
    }
  };

  const updateProfile = async (patch: Partial<UserProfile>) => {
    await db.profile.update('default', { ...patch, updatedAt: Date.now() });
  };

  const toggleEquipment = async (eq: EquipmentType) => {
    const has = profile.availableEquipment.includes(eq);
    const next = has
      ? profile.availableEquipment.filter((x) => x !== eq)
      : [...profile.availableEquipment, eq];
    if (next.length === 0) return;
    await updateProfile({ availableEquipment: next });
  };

  const handleExportJson = async () => {
    const payload = await buildBackupPayload();
    triggerDownloadFile(
      `gymbook-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2)
    );
    setSyncMessage({ type: 'ok', text: '已匯出完整 JSON 備份檔案。' });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!validateBackupPayload(parsed)) {
        setSyncMessage({ type: 'err', text: '檔案格式錯誤或非 GymBook 備份檔。' });
        return;
      }
      await importBackupPayload(parsed, 'merge');
      setSyncMessage({
        type: 'ok',
        text: `已成功匯入並智慧合併 ${parsed.workoutLogs.length} 筆訓練紀錄與 ${parsed.routines.length} 份課表！`,
      });
    } catch (err) {
      setSyncMessage({
        type: 'err',
        text: `匯入失敗：${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleGistPush = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      const id = await pushToPrivateGist(profile.githubToken ?? '', profile.gistId);
      setSyncMessage({
        type: 'ok',
        text: `已安全上傳至你的私有 GitHub Gist (${id.slice(0, 8)}...)！在另一台裝置貼上同一個 Token 即可下載同步。`,
      });
    } catch (err) {
      setSyncMessage({
        type: 'err',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleGistPull = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      const res = await pullFromPrivateGist(
        profile.githubToken ?? '',
        profile.gistId,
        'merge'
      );
      setSyncMessage({
        type: 'ok',
        text: `已從私有 Gist 下載並合併 ${res.logsCount} 筆訓練紀錄！`,
      });
    } catch (err) {
      setSyncMessage({
        type: 'err',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleTestAppleShortcut = async () => {
    const sampleLog: WorkoutLog = {
      id: 'sample',
      routineName: '測試課表',
      dayName: 'GymBook 測試同步',
      startedAt: Date.now() - 45 * 60 * 1000,
      endedAt: Date.now(),
      durationSec: 45 * 60,
      totalVolumeKg: 4200,
      totalWorkingSets: 16,
      exercises: [],
    };
    const payload = buildAppleHealthPayload(sampleLog, profile.bodyWeightKg);
    await syncWorkoutViaAppleShortcut(profile.appleShortcutName, payload);
    setSyncMessage({
      type: 'ok',
      text: '已複製範例訓練 JSON 到剪貼簿並嘗試觸發 iPhone 捷徑。',
    });
  };

  const visibleMethods = TRAINING_METHODS.filter(
    (m) => methodCat === 'all' || m.category === methodCat
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
          重訓方法百科與個人設定
        </h1>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          系統化學習 14 種進階訓練法，並管理個人年資參數、Apple Watch 捷徑與跨裝置 Gist 同步
        </p>
      </div>

      {/* Sub-tab Switcher */}
      <div className="flex gap-1.5 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        <button
          type="button"
          onClick={() => setSubTab('methods')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
            subTab === 'methods'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>訓練法百科 (14)</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('settings')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
            subTab === 'settings'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-secondary)]'
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
          <span>個人參數 · Watch · 同步</span>
        </button>
      </div>

      {/* === Training Methods Tab === */}
      {subTab === 'methods' && (
        <div className="space-y-3">
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setMethodCat('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                methodCat === 'all'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'btn-ghost'
              }`}
            >
              全部方法 ({TRAINING_METHODS.length})
            </button>
            {Object.entries(METHOD_CATEGORY_LABELS).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setMethodCat(k as TrainingMethod['category'])}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                  methodCat === k
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'btn-ghost'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {visibleMethods.map((m) => {
              const open = expandedMethodId === m.id;
              return (
                <div key={m.id} className="surface-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedMethodId(open ? null : m.id)}
                    className="w-full p-4 text-left flex items-start justify-between gap-3 hover:bg-[var(--bg-elevated)]/40 transition"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-semibold">
                          {METHOD_CATEGORY_LABELS[m.category]}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">{m.nameEn}</span>
                      </div>
                      <h2 className="font-bold text-sm sm:text-base">{m.nameZh}</h2>
                      <p className="text-xs text-[var(--text-secondary)]">{m.summaryZh}</p>
                    </div>
                    {open ? (
                      <ChevronUp className="w-5 h-5 text-[var(--text-secondary)] shrink-0" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-[var(--text-secondary)] shrink-0" />
                    )}
                  </button>

                  {open && (
                    <div className="px-4 pb-4 pt-2 border-t border-[var(--border-subtle)] space-y-3 text-xs leading-relaxed">
                      <div className="elevated-panel p-3 space-y-1">
                        <div className="font-semibold text-[var(--accent)]">運動科學原理</div>
                        <p className="whitespace-pre-line text-[var(--text-primary)]">
                          {m.mechanismZh}
                        </p>
                      </div>

                      <div>
                        <div className="font-semibold text-[var(--text-secondary)] mb-1">
                          執行步驟
                        </div>
                        <ol className="list-decimal pl-5 space-y-1">
                          {m.howToStepsZh.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ol>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="rounded-lg bg-[var(--ok-soft)] p-3 space-y-1">
                          <div className="font-semibold text-[var(--ok)]">優點</div>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {m.prosZh.map((p, i) => (
                              <li key={i}>{p}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-lg bg-[var(--warn-soft)] p-3 space-y-1">
                          <div className="font-semibold text-[var(--warn)]">注意事項／限制</div>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {m.consZh.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="elevated-panel p-3 space-y-1">
                        <div>
                          <span className="font-semibold text-[var(--info)]">最適用對象／部位：</span>
                          {m.bestForZh}
                        </div>
                        <div className="whitespace-pre-line pt-1 text-[var(--text-secondary)]">
                          <span className="font-semibold text-[var(--text-primary)]">實戰範例：</span>
                          {m.exampleZh}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* === Settings Tab === */}
      {subTab === 'settings' && (
        <div className="space-y-4">
          {syncMessage && (
            <div
              className={`p-3 rounded-xl text-xs border ${
                syncMessage.type === 'ok'
                  ? 'bg-[var(--ok-soft)] border-[var(--ok)]/40 text-[var(--ok)]'
                  : 'bg-[var(--danger-soft)] border-[var(--danger)]/40 text-[var(--danger)]'
              }`}
            >
              {syncMessage.text}
            </div>
          )}

          {/* Profile Preferences */}
          <div className="surface-card p-4 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">個人訓練參數（驅動最佳組數引擎）</h2>
              <button
                type="button"
                onClick={() =>
                  updateProfile({
                    theme: profile.theme === 'dark' ? 'light' : 'dark',
                  })
                }
                className="px-3 py-1.5 rounded-lg btn-ghost inline-flex items-center gap-1.5"
              >
                {profile.theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>切換淺色模式</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5" />
                    <span>切換深色模式</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">主要訓練目標</label>
                <select
                  value={profile.goal}
                  onChange={(e) => updateProfile({ goal: e.target.value as TrainingGoal })}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
                >
                  <option value="hypertrophy">肌肥大雕塑 (Hypertrophy)</option>
                  <option value="powerbuilding">力量＋增肌 (Powerbuilding)</option>
                  <option value="strength">最大肌力 (Strength)</option>
                  <option value="cut">減脂保肌 (Fat Loss Cut)</option>
                </select>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">重訓年資程度</label>
                <select
                  value={profile.level}
                  onChange={(e) => updateProfile({ level: e.target.value as ExperienceLevel })}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
                >
                  <option value="beginner">新手（1 年以內）</option>
                  <option value="intermediate">中階（1–3 年）</option>
                  <option value="advanced">進階（3 年以上）</option>
                </select>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">重量單位切換</label>
                <div className="flex rounded-lg p-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  {(['kg', 'lb'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => updateProfile({ weightUnit: u })}
                      className={`flex-1 py-1 rounded text-xs font-bold ${
                        profile.weightUnit === u
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {u.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">體重 (kg · 用於計算卡路里)</label>
                <input
                  type="number"
                  step="0.5"
                  value={profile.bodyWeightKg}
                  onChange={(e) =>
                    updateProfile({ bodyWeightKg: Math.max(30, Number(e.target.value)) })
                  }
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  身高 (cm · 計算 InBody FFMI)
                </label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="例 175"
                  value={profile.heightCm ?? ''}
                  onChange={(e) =>
                    updateProfile({
                      heightCm: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  複合動作預設休息秒數 (秒)
                </label>
                <input
                  type="number"
                  step={15}
                  value={profile.defaultCompoundRestSec}
                  onChange={(e) =>
                    updateProfile({
                      defaultCompoundRestSec: Math.max(30, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  孤立動作預設休息秒數 (秒)
                </label>
                <input
                  type="number"
                  step={15}
                  value={profile.defaultIsolationRestSec}
                  onChange={(e) =>
                    updateProfile({
                      defaultIsolationRestSec: Math.max(15, Number(e.target.value)),
                    })
                  }
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  Gemini Key（選配 · InBody 拍照辨識）
                </label>
                <input
                  type="password"
                  placeholder="AIzaSy...（僅存本機）"
                  value={profile.geminiApiKey ?? ''}
                  onChange={(e) =>
                    updateProfile({ geminiApiKey: e.target.value || undefined })
                  }
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="text-[var(--text-secondary)] block mb-1.5">
                你擁有的健身器材（影響課表生成與一鍵替換推薦）
              </label>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(EQUIPMENT_LABELS).map(([k, label]) => {
                  const eq = k as EquipmentType;
                  const active = profile.availableEquipment.includes(eq);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => toggleEquipment(eq)}
                      className={`px-2.5 py-1.5 rounded-lg border font-medium ${
                        active
                          ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                          : 'btn-ghost text-[var(--text-muted)]'
                      }`}
                    >
                      {label.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Apple Watch / Apple Health Shortcut Bridge */}
          <div className="surface-card p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Watch className="w-5 h-5 text-[var(--info)]" />
                <h2 className="font-bold text-sm">
                  Apple Watch / Apple Health 連動（iOS 捷徑橋接）
                </h2>
              </div>
              <button
                type="button"
                onClick={handleTestAppleShortcut}
                className="px-3 py-1.5 rounded-lg btn-ghost text-[var(--info)] border-[var(--info)]/35 font-semibold"
              >
                測試呼叫捷徑
              </button>
            </div>

            <div className="rounded-lg bg-[var(--info-soft)] border border-[var(--info)]/30 p-3 leading-relaxed">
              <strong>技術說明：</strong> 由於蘋果 iOS 安全規範，純網頁版 PWA 無法直接讀寫 HealthKit 或安裝獨立手錶 App；因此 GymBook 內建了 <strong>iPhone「捷徑 (Shortcuts)」無痛寫入橋接</strong>：每次完訓按下「同步至 Apple Watch」，就會自動把訓練起訖時間與消耗大卡複製並喚醒捷徑寫入「Apple 健康」，直接點亮你的 <strong>Apple Watch 運動與活動圓環</strong>！
            </div>

            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                iPhone 捷徑名稱（需與 iOS「捷徑」App 中命名完全一致）
              </label>
              <input
                type="text"
                value={profile.appleShortcutName}
                onChange={(e) => updateProfile({ appleShortcutName: e.target.value })}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 font-mono-num"
              />
            </div>

            <div className="elevated-panel p-3 space-y-1.5">
              <div className="font-semibold text-[var(--text-primary)]">
                1 分鐘建立「GymBook Log Workout」捷徑 4 步驟：
              </div>
              <ol className="list-decimal pl-5 space-y-1 text-[var(--text-secondary)]">
                <li>打開 iPhone 內建「捷徑 (Shortcuts)」App → 點右上角 <strong>＋</strong>，名稱改為 <code className="text-[var(--accent)]">{profile.appleShortcutName}</code>。</li>
                <li>加入動作「<strong>取得剪貼簿 (Get Clipboard)</strong>」→ 再加「<strong>從輸入取得辭典 (Get Dictionary from Input)</strong>」。</li>
                <li>加入動作「<strong>記錄體能訓練 (Log Workout)</strong>」：類型選 <strong>傳統肌力訓練</strong>。</li>
                <li>將「消耗能量」對應辭典的 <code className="text-[var(--text-primary)]">estimatedCaloriesKcal</code>（大卡），「開始時間」與「結束時間」分別對應 <code className="text-[var(--text-primary)]">startISO</code> 與 <code className="text-[var(--text-primary)]">endISO</code>，完成！</li>
              </ol>
            </div>
          </div>

          {/* Private GitHub Gist Cross-Device Sync & JSON/CSV */}
          <div className="surface-card p-4 space-y-3 text-xs">
            <h2 className="font-bold text-sm">跨裝置同步（私有 GitHub Gist）與資料備份</h2>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              所有資料優先離線秒存於你的手機／電腦本地瀏覽器（IndexedDB）。若想在手機與電腦之間同步紀錄、課表與個人器材筆記，貼上具備 <code className="text-[var(--accent)]">gist</code> 權限的個人 GitHub Token 即可一鍵私有同步。
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  GitHub Personal Access Token（僅存於本機）
                </label>
                <input
                  type="password"
                  value={profile.githubToken ?? ''}
                  onChange={(e) => updateProfile({ githubToken: e.target.value })}
                  placeholder="ghp_... 或 github_pat_..."
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  私有 Gist ID（首次上傳會自動尋找或建立）
                </label>
                <input
                  type="text"
                  value={profile.gistId ?? ''}
                  onChange={(e) => updateProfile({ gistId: e.target.value })}
                  placeholder="自動生成或貼上現有 Gist ID"
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 font-mono-num"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={isSyncing}
                onClick={handleGistPush}
                className="px-3.5 py-2 rounded-xl btn-accent inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <CloudUpload className="w-4 h-4" />
                <span>上傳同步至私有 Gist</span>
              </button>
              <button
                type="button"
                disabled={isSyncing}
                onClick={handleGistPull}
                className="px-3.5 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <CloudDownload className="w-4 h-4" />
                <span>從 Gist 下載並合併</span>
              </button>
              {profile.lastSyncAt && (
                <span className="self-center text-[11px] text-[var(--text-muted)]">
                  上次同步：{new Date(profile.lastSyncAt).toLocaleString('zh-TW')}
                </span>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="px-3 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>匯出 JSON 備份</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5"
              >
                <Upload className="w-4 h-4" />
                <span>匯入 JSON 還原</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportJson}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => exportWorkoutsToCsv(workoutLogs, allExercisesMap)}
                className="px-3 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>匯出訓練 CSV</span>
              </button>
              <button
                type="button"
                onClick={() => exportBodyStatsToCsv(bodyStats)}
                className="px-3 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>匯出體態 CSV</span>
              </button>
              <button
                type="button"
                onClick={() => exportCardioLogsToCsv(cardioLogs)}
                className="px-3 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>匯出有氧 CSV</span>
              </button>
            </div>
          </div>

          {/* About & Version Update */}
          <div className="surface-card p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--ok)]" />
                <h2 className="font-bold text-sm">關於 GymBook 與版本更新</h2>
                <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] font-mono-num text-[11px] font-bold">
                  GymBook v{APP_VERSION}
                </span>
              </div>
              <a
                href="https://github.com/kelvin990629/gym-book"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[var(--info)] hover:underline"
              >
                <span>GitHub 官方專案</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <p className="text-[var(--text-secondary)] leading-relaxed">
              離線優先 IndexedDB 架構：所有訓練日誌、個人重量、InBody 檢測與設定資料皆完全保存在你的本機瀏覽器中，不經任何第三方伺服器。動作圖庫採用{' '}
              <a
                href="https://github.com/yuhonas/free-exercise-db"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--info)] hover:underline"
              >
                free-exercise-db
              </a>
              （Unlicense 授權）並透過 PWA 自動快取離線瀏覽。
            </p>

            {updateMsg && (
              <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 text-[var(--text-primary)]">
                {updateMsg}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={checkingUpdate}
                onClick={handleCheckUpdate}
                className="px-3.5 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`}
                />
                <span>檢查最新版本</span>
              </button>

              {pwaState.needRefresh && (
                <button
                  type="button"
                  onClick={() => void applyAppUpdate()}
                  className="px-3.5 py-2 rounded-xl btn-accent inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>立即更新至最新版</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void updateProfile({ onboardingCompleted: false })}
                className="px-3.5 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重新開啟開練快速設定</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
