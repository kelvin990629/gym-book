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
  Languages,
  Moon,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sun,
  Upload,
  Watch,
} from 'lucide-react';
import { getEquipmentLabel } from '../data/exercises';
import { TRAINING_METHODS } from '../data/trainingMethods';
import {
  getLocalizedTrainingMethod,
  getMethodCategoryLabel,
  METHOD_CATEGORY_LABELS_EN,
} from '../data/trainingMethodsEn';
import { db } from '../db/database';
import { setStoredLanguage, useLanguage } from '../i18n';
import {
  AppLanguage,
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
  APPLE_SHORTCUT_CREATE_URL,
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

const METHOD_CATS = Object.keys(METHOD_CATEGORY_LABELS_EN) as Array<
  TrainingMethod['category']
>;

export const MethodsAndSettingsPage: React.FC<MethodsAndSettingsPageProps> = ({
  profile,
  workoutLogs,
  bodyStats,
  cardioLogs,
  allExercisesMap,
}) => {
  const { lang, bi, locale } = useLanguage();
  const [subTab, setSubTab] = useState<'methods' | 'settings'>('methods');
  const [methodCat, setMethodCat] = useState<TrainingMethod['category'] | 'all'>('all');
  const [expandedMethodId, setExpandedMethodId] = useState<string | null>(
    TRAINING_METHODS[0].id
  );

  const pwaState = usePwaState();

  const [syncMessage, setSyncMessage] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const updateProfile = async (patch: Partial<UserProfile>) => {
    if (patch.language) {
      setStoredLanguage(patch.language);
    }
    await db.profile.update('default', { ...patch, updatedAt: Date.now() });
  };

  const handleLanguageChange = async (nextLang: AppLanguage) => {
    await updateProfile({ language: nextLang });
  };

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setUpdateMsg(null);
    const res = await checkForAppUpdate();
    setCheckingUpdate(false);
    if (res === 'updated') {
      setUpdateMsg(
        bi(
          '偵測到 GymBook 新版本，請點擊右側「立即更新至最新版」！',
          'A new GymBook update is available — click "Update to Latest" right next to this button!'
        )
      );
    } else if (res === 'up-to-date') {
      setUpdateMsg(
        bi(
          `目前已是最新正式版 v${APP_VERSION}。`,
          `You are running the latest version v${APP_VERSION}.`
        )
      );
    } else {
      setUpdateMsg(
        bi(
          '目前環境未啟用 Service Worker（離線更新僅於 HTTPS / 已安裝 PWA 啟用）。',
          'Service Worker is inactive in this local preview (offline updates run on HTTPS / installed PWA).'
        )
      );
    }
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
    setSyncMessage({
      type: 'ok',
      text: bi('已匯出完整 JSON 備份檔案。', 'Exported full JSON backup file.'),
    });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      if (!validateBackupPayload(parsed)) {
        setSyncMessage({
          type: 'err',
          text: bi(
            '檔案格式錯誤或非 GymBook 備份檔。',
            'Invalid file format or not a GymBook backup file.'
          ),
        });
        return;
      }
      await importBackupPayload(parsed, 'merge');
      setSyncMessage({
        type: 'ok',
        text: bi(
          `已成功匯入並智慧合併 ${parsed.workoutLogs.length} 筆訓練紀錄與 ${parsed.routines.length} 份課表！`,
          `Successfully imported & merged ${parsed.workoutLogs.length} workouts and ${parsed.routines.length} routines!`
        ),
      });
    } catch (err) {
      setSyncMessage({
        type: 'err',
        text: `${bi('匯入失敗：', 'Import failed: ')}${err instanceof Error ? err.message : String(err)}`,
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleGistPush = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      const id = await pushToPrivateGist(
        profile.githubToken ?? '',
        profile.gistId,
        lang
      );
      setSyncMessage({
        type: 'ok',
        text: bi(
          `已安全上傳至你的私有 GitHub Gist (${id.slice(0, 8)}...)！在另一台裝置貼上同一個 Token 即可下載同步。`,
          `Pushed backup cleanly to private GitHub Gist (${id.slice(0, 8)}...)! Paste the same token on another device to pull.`
        ),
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
        'merge',
        lang
      );
      setSyncMessage({
        type: 'ok',
        text: bi(
          `已從私有 Gist 下載並合併 ${res.logsCount} 筆訓練紀錄！`,
          `Pulled & merged ${res.logsCount} workout logs from private Gist!`
        ),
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

  const handleTestAppleShortcut = () => {
    const sampleLog: WorkoutLog = {
      id: 'sample',
      routineName: bi('測試課表', 'Test Program'),
      dayName: bi('GymBook 測試同步', 'GymBook Test Sync'),
      startedAt: Date.now() - 45 * 60 * 1000,
      endedAt: Date.now(),
      durationSec: 45 * 60,
      totalVolumeKg: 4200,
      totalWorkingSets: 16,
      exercises: [],
    };
    const payload = buildAppleHealthPayload(sampleLog, profile.bodyWeightKg, lang);
    syncWorkoutViaAppleShortcut(profile.appleShortcutName, payload);
    setSyncMessage({
      type: 'ok',
      text: bi(
        '已觸發 iPhone 捷徑並寫入剪貼簿。若顯示「找不到捷徑」，請先點「在『捷徑』建立」照下方 3 步驟建立一次。',
        'Triggered the Apple Shortcut (and copied payload). If iOS says shortcut not found, tap "Create in Shortcuts" and follow the 3 steps below once.'
      ),
    });
  };

  const visibleMethods = TRAINING_METHODS.filter(
    (m) => methodCat === 'all' || m.category === methodCat
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            {bi('重訓方法百科與個人設定', 'Training Methods & Preferences')}
          </h1>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            {bi(
              '系統化學習 14 種進階訓練法，並管理語言、個人年資參數、Apple Watch 捷徑與跨裝置同步',
              'Explore 14 evidence-based training methods and configure language, units, Apple Watch Shortcuts, & cross-device sync'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleLanguageChange(lang === 'en' ? 'zh-TW' : 'en')}
          className="px-3 py-1.5 rounded-xl btn-ghost text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
        >
          <Languages className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>{lang === 'en' ? '切換繁體中文' : 'Switch to English'}</span>
        </button>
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
          <span>{bi('訓練法百科 (14)', 'Training Methods (14)')}</span>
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
          <span>{bi('語言 · 參數 · Watch · 同步', 'Settings · Language · Sync')}</span>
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
              {bi(`全部方法 (${TRAINING_METHODS.length})`, `All (${TRAINING_METHODS.length})`)}
            </button>
            {METHOD_CATS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setMethodCat(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                  methodCat === k
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'btn-ghost'
                }`}
              >
                {getMethodCategoryLabel(k, lang)}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {visibleMethods.map((raw) => {
              const m = getLocalizedTrainingMethod(raw, lang);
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
                          {getMethodCategoryLabel(m.category, lang)}
                        </span>
                        {m.secondaryName && (
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {m.secondaryName}
                          </span>
                        )}
                      </div>
                      <h2 className="font-bold text-sm sm:text-base">{m.name}</h2>
                      <p className="text-xs text-[var(--text-secondary)]">{m.summary}</p>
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
                        <div className="font-semibold text-[var(--accent)]">
                          {bi('運動科學原理', 'Biomechanics & Science Mechanism')}
                        </div>
                        <p className="whitespace-pre-line text-[var(--text-primary)]">
                          {m.mechanism}
                        </p>
                      </div>

                      <div>
                        <div className="font-semibold text-[var(--text-secondary)] mb-1">
                          {bi('執行步驟', 'How to Execute')}
                        </div>
                        <ol className="list-decimal pl-5 space-y-1">
                          {m.howToSteps.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ol>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="rounded-lg bg-[var(--ok-soft)] p-3 space-y-1">
                          <div className="font-semibold text-[var(--ok)]">
                            {bi('優點', 'Pros')}
                          </div>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {m.pros.map((p, i) => (
                              <li key={i}>{p}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-lg bg-[var(--warn-soft)] p-3 space-y-1">
                          <div className="font-semibold text-[var(--warn)]">
                            {bi('注意事項／限制', 'Trade-offs & Precautions')}
                          </div>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {m.cons.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="elevated-panel p-3 space-y-1">
                        <div>
                          <span className="font-semibold text-[var(--info)]">
                            {bi('最適用對象／部位：', 'Best Applied To: ')}
                          </span>
                          {m.bestFor}
                        </div>
                        <div className="whitespace-pre-line pt-1 text-[var(--text-secondary)]">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {bi('實戰範例：', 'Practical Example: ')}
                          </span>
                          {m.example}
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

          {/* Language Selector Card */}
          <div className="surface-card p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Languages className="w-4 h-4 text-[var(--accent)]" />
                <div>
                  <h2 className="font-bold text-sm">
                    {bi('介面語言切換 / App Language', 'App Language / 介面語言')}
                  </h2>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {bi(
                      '切換全站英文版或繁體中文版（含所有動作指導、課表模板、InBody 與有氧模組，即時儲存於本機）',
                      'Switch between English and Traditional Chinese across all screens, 132 exercise guides, splits, cardio & body stats.'
                    )}
                  </p>
                </div>
              </div>
              <div className="flex rounded-xl p-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] min-w-[200px]">
                {(
                  [
                    ['zh-TW', '繁體中文'],
                    ['en', 'English'],
                  ] as const
                ).map(([code, label]) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => void handleLanguageChange(code)}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition ${
                      lang === code
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Profile Preferences */}
          <div className="surface-card p-4 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">
                {bi('個人訓練參數（驅動最佳組數引擎）', 'Training Profile (Drives Volume Engine)')}
              </h2>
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
                    <span>{bi('切換淺色模式', 'Light Theme')}</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5" />
                    <span>{bi('切換深色模式', 'Dark Theme')}</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  {bi('主要訓練目標', 'Primary Goal')}
                </label>
                <select
                  value={profile.goal}
                  onChange={(e) => updateProfile({ goal: e.target.value as TrainingGoal })}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
                >
                  <option value="hypertrophy">{bi('肌肥大雕塑 (Hypertrophy)', 'Hypertrophy')}</option>
                  <option value="powerbuilding">{bi('力量＋增肌 (Powerbuilding)', 'Powerbuilding')}</option>
                  <option value="strength">{bi('最大肌力 (Strength)', 'Max Strength')}</option>
                  <option value="cut">{bi('減脂保肌 (Fat Loss Cut)', 'Fat Loss Cut')}</option>
                </select>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  {bi('重訓年資程度', 'Experience Level')}
                </label>
                <select
                  value={profile.level}
                  onChange={(e) => updateProfile({ level: e.target.value as ExperienceLevel })}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
                >
                  <option value="beginner">{bi('新手（1 年以內）', 'Beginner (<1 year)')}</option>
                  <option value="intermediate">{bi('中階（1–3 年）', 'Intermediate (1–3 yrs)')}</option>
                  <option value="advanced">{bi('進階（3 年以上）', 'Advanced (3+ yrs)')}</option>
                </select>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  {bi('重量單位切換', 'Weight Unit')}
                </label>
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
                <label className="text-[var(--text-secondary)] block mb-1">
                  {bi('體重 (kg · 用於計算卡路里)', 'Body Weight (kg · Calorie est.)')}
                </label>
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
                  {bi('身高 (cm · 計算 InBody FFMI)', 'Height (cm · for FFMI)')}
                </label>
                <input
                  type="number"
                  step="0.5"
                  placeholder={bi('例 175', 'e.g. 175')}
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
                  {bi('複合動作預設休息秒數 (秒)', 'Compound Rest Timer (sec)')}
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
                  {bi('孤立動作預設休息秒數 (秒)', 'Isolation Rest Timer (sec)')}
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
            </div>

            <div className="p-3 rounded-xl bg-[var(--ok-soft)]/50 border border-[var(--ok)]/30 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[var(--ok)]">
                  {bi(
                    '離線優先 · 免 API Key（香港完全可用）',
                    'Offline-First · No API Key Needed (Works in HK)'
                  )}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[var(--ok-soft)] text-[var(--ok)] text-[10px] font-bold">
                  {bi('純本機運算', 'On-Device Only')}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                {bi(
                  '24/7 HowBody／InBody 多張截圖離線 OCR 辨識、逐頁原況文字整合，以及體態影片簡介時間軸擷取皆直接於裝置內執行，無須任何外部金鑰。',
                  'Multi-photo HowBody/InBody offline OCR, multi-page Live Text paste, and posture video chapter import all run locally on your device — no external API keys required.'
                )}
              </p>
              <details className="pt-1 border-t border-[var(--border-subtle)]/60">
                <summary className="cursor-pointer text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] select-none">
                  {bi(
                    '進階選填：Gemini API Key（香港地區不支援）',
                    'Optional: Gemini API Key (Not supported in Hong Kong)'
                  )}
                </summary>
                <div className="mt-2 space-y-1.5">
                  <input
                    type="password"
                    placeholder={bi('AIzaSy...（僅存本機）', 'AIzaSy... (Stored locally only)')}
                    value={profile.geminiApiKey ?? ''}
                    onChange={(e) =>
                      updateProfile({ geminiApiKey: e.target.value || undefined })
                    }
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                  />
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {bi(
                      '僅當你身處支援 Gemini Developer API 的地區時才可使用雲端掃描；在香港建議直接使用離線 OCR 或原況文字。',
                      'Cloud Gemini scan only works in supported Gemini API regions. In HK, use Offline Photo OCR or Live Text Paste instead.'
                    )}
                  </p>
                </div>
              </details>
            </div>

            <div>
              <label className="text-[var(--text-secondary)] block mb-1.5">
                {bi(
                  '你擁有的健身器材（影響課表生成與一鍵替換推薦）',
                  'Available Equipment (Used by Smart Generator & Substitutions)'
                )}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    'barbell',
                    'dumbbell',
                    'cable',
                    'machine',
                    'smith',
                    'bodyweight',
                    'kettlebell',
                    'ez_bar',
                  ] as EquipmentType[]
                ).map((eq) => {
                  const active = profile.availableEquipment.includes(eq);
                  const rawLabel = getEquipmentLabel(eq, lang);
                  const display = lang === 'en' ? rawLabel : rawLabel.split(' ')[0];
                  return (
                    <button
                      key={eq}
                      type="button"
                      onClick={() => toggleEquipment(eq)}
                      className={`px-2.5 py-1.5 rounded-lg border font-medium ${
                        active
                          ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                          : 'btn-ghost text-[var(--text-muted)]'
                      }`}
                    >
                      {display}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Apple Watch / Apple Health Shortcut Bridge */}
          <div className="surface-card p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Watch className="w-5 h-5 text-[var(--info)]" />
                <h2 className="font-bold text-sm">
                  {bi(
                    'Apple Watch / Apple Health 連動（iOS 捷徑橋接）',
                    'Apple Watch / Apple Health Sync (iOS Shortcuts Bridge)'
                  )}
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={APPLE_SHORTCUT_CREATE_URL}
                  onClick={() => {
                    const name = profile.appleShortcutName.trim() || 'GymBook Log Workout';
                    try {
                      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                        void navigator.clipboard.writeText(name).catch(() => {});
                      }
                    } catch {
                      // Ignore clipboard error so shortcuts:// link opens cleanly
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[var(--info)] text-slate-950 font-semibold no-underline"
                >
                  {bi('在「捷徑」建立', 'Create in Shortcuts')}
                </a>
                <button
                  type="button"
                  onClick={handleTestAppleShortcut}
                  className="px-3 py-1.5 rounded-lg btn-ghost text-[var(--info)] border-[var(--info)]/35 font-semibold"
                >
                  {bi('測試執行', 'Test Shortcut')}
                </button>
              </div>
            </div>

            <div className="rounded-lg bg-[var(--info-soft)] border border-[var(--info)]/30 p-3 leading-relaxed">
              {bi(
                '為何不會自動新增捷徑？因 iOS 15+ 安全限制禁止網頁直接幫手機安裝未簽署捷徑檔。你只需按右上方「在『捷徑』建立」照下方 3 步驟建好一次，之後重訓與有氧完訓按「同步至 Apple Watch」就能直接傳入資料並寫入 Apple Health / 活動圓環！',
                'Why it does not auto-install: iOS 15+ blocks web apps from installing unsigned Shortcuts automatically. Tap "Create in Shortcuts" above to set it up once in 3 quick steps—after that, 1-tap sync logs both strength and cardio directly into Apple Health & Activity rings.'
              )}
            </div>

            <div>
              <label className="text-[var(--text-secondary)] block mb-1">
                {bi(
                  'iPhone 捷徑名稱（需與 iOS「捷徑」App 中命名完全一致）',
                  'iPhone Shortcut Name (Must match exact name in iOS Shortcuts)'
                )}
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
                {bi(
                  `1 分鐘建立「${profile.appleShortcutName.trim() || 'GymBook Log Workout'}」捷徑 3 步驟：`,
                  `1-Minute Setup — 3 Steps in iOS Shortcuts:`
                )}
              </div>
              <ol className="list-decimal pl-5 space-y-1 text-[var(--text-secondary)]">
                <li>
                  {bi(
                    '點上方「在『捷徑』建立」（已自動複製名稱），將新捷徑重新命名為 ',
                    'Tap "Create in Shortcuts" above (copies the name) and rename the new shortcut to '
                  )}
                  <code className="text-[var(--accent)]">{profile.appleShortcutName.trim() || 'GymBook Log Workout'}</code>.
                </li>
                <li>
                  {bi(
                    '加入動作「從輸入取得辭典 (Get Dictionary from Input)」— 會自動接收「捷徑輸入」(Shortcut Input)，免讀剪貼簿。',
                    'Add action "Get Dictionary from Input" — it receives Shortcut Input automatically (no clipboard step needed).'
                  )}
                </li>
                <li>
                  {bi(
                    '加入動作「記錄體能訓練 (Log Workout)」：類型選 Traditional Strength Training（或有氧類型），消耗能量對應 ',
                    'Add action "Log Workout": set Type to Traditional Strength Training (or cardio), Calories = '
                  )}
                  <code className="text-[var(--text-primary)]">estimatedCaloriesKcal</code>
                  {bi('、持續時間（分鐘）對應 ', ', Duration (minutes) = ')}
                  <code className="text-[var(--text-primary)]">durationMinutes</code>
                  {bi('、距離（Distance）必填 ', ', Distance = ')}
                  <code className="text-[var(--text-primary)]">0</code>
                  {bi('（留空會報錯）、開始日期對應 ', ' (required by iOS; blank fails), Date = ')}
                  <code className="text-[var(--text-primary)]">startISO</code>
                  {bi('（或先經 Get Dates from Input）。', ' (or via Get Dates from Input).')}
                </li>
              </ol>
              <div className="pt-1 text-[var(--text-secondary)]">
                {bi(
                  '注意：測試時請按上方的「測試執行」（在捷徑 App 內直接按 ▶ 會因無輸入失敗，或可把頂部 If there’s no input 改為 Get Clipboard），並確認 iPhone「健康 → 個人檔案 → App → 捷徑」已全部開啟寫入權限。',
                  'Tip: Test via "Test Shortcut" above (tapping ▶ inside Shortcuts has empty input unless "If there\'s no input" is set to Get Clipboard), and enable Health → Profile → Apps → Shortcuts permissions.'
                )}
              </div>
            </div>
          </div>

          {/* Private GitHub Gist Cross-Device Sync & JSON/CSV */}
          <div className="surface-card p-4 space-y-3 text-xs">
            <h2 className="font-bold text-sm">
              {bi('跨裝置同步（私有 GitHub Gist）與資料備份', 'Cross-Device Sync (Private GitHub Gist) & Backups')}
            </h2>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              {bi(
                '所有資料優先離線秒存於你的手機／電腦本地瀏覽器（IndexedDB）。若想在手機與電腦之間同步紀錄、課表與個人器材筆記，貼上具備 gist 權限的個人 GitHub Token 即可一鍵私有同步。',
                'All data saves offline-first in IndexedDB. To sync workouts, splits, cardio & body stats between phone and desktop, paste a personal GitHub Token with `gist` scope.'
              )}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  {bi('GitHub Personal Access Token（僅存於本機）', 'GitHub Personal Access Token (Local only)')}
                </label>
                <input
                  type="password"
                  value={profile.githubToken ?? ''}
                  onChange={(e) => updateProfile({ githubToken: e.target.value })}
                  placeholder="ghp_... / github_pat_..."
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 font-mono-num"
                />
              </div>
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  {bi('私有 Gist ID（首次上傳會自動尋找或建立）', 'Private Gist ID (Auto-created on first push)')}
                </label>
                <input
                  type="text"
                  value={profile.gistId ?? ''}
                  onChange={(e) => updateProfile({ gistId: e.target.value })}
                  placeholder={bi('自動生成或貼上現有 Gist ID', 'Auto-generated or paste existing ID')}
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
                <span>{bi('上傳同步至私有 Gist', 'Push to Private Gist')}</span>
              </button>
              <button
                type="button"
                disabled={isSyncing}
                onClick={handleGistPull}
                className="px-3.5 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <CloudDownload className="w-4 h-4" />
                <span>{bi('從 Gist 下載並合併', 'Pull & Merge from Gist')}</span>
              </button>
              {profile.lastSyncAt && (
                <span className="self-center text-[11px] text-[var(--text-muted)]">
                  {bi('上次同步：', 'Last synced: ')}
                  {new Date(profile.lastSyncAt).toLocaleString(locale)}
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
                <span>{bi('匯出 JSON 備份', 'Export JSON Backup')}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5"
              >
                <Upload className="w-4 h-4" />
                <span>{bi('匯入 JSON 還原', 'Restore JSON')}</span>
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
                onClick={() => exportWorkoutsToCsv(workoutLogs, allExercisesMap, lang)}
                className="px-3 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>{bi('匯出訓練 CSV', 'Workouts CSV')}</span>
              </button>
              <button
                type="button"
                onClick={() => exportBodyStatsToCsv(bodyStats, lang)}
                className="px-3 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>{bi('匯出體態 CSV', 'Body Stats CSV')}</span>
              </button>
              <button
                type="button"
                onClick={() => exportCardioLogsToCsv(cardioLogs, lang)}
                className="px-3 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>{bi('匯出有氧 CSV', 'Cardio CSV')}</span>
              </button>
            </div>
          </div>

          {/* About & Version Update */}
          <div className="surface-card p-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--ok)]" />
                <h2 className="font-bold text-sm">
                  {bi('關於 GymBook 與版本更新', 'About GymBook & App Updates')}
                </h2>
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
                <span>{bi('GitHub 官方專案', 'GitHub Repository')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <p className="text-[var(--text-secondary)] leading-relaxed">
              {bi(
                '離線優先 IndexedDB 架構：所有訓練日誌、個人重量、InBody 檢測與設定資料皆完全保存在你的本機瀏覽器中，不經任何第三方伺服器。動作圖庫採用 ',
                'Offline-first IndexedDB storage: all workout logs, weights, cardio, HowBody/InBody records, and settings stay strictly inside your browser. Exercise photos powered by '
              )}
              <a
                href="https://github.com/yuhonas/free-exercise-db"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--info)] hover:underline"
              >
                free-exercise-db
              </a>
              {bi(
                '（Unlicense 授權）並透過 PWA 自動快取離線瀏覽。',
                ' (Unlicense) with automatic offline PWA caching.'
              )}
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
                <span>{bi('檢查最新版本', 'Check for Updates')}</span>
              </button>

              {pwaState.needRefresh && (
                <button
                  type="button"
                  onClick={() => void applyAppUpdate()}
                  className="px-3.5 py-2 rounded-xl btn-accent inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{bi('立即更新至最新版', 'Update to Latest')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void updateProfile({ onboardingCompleted: false })}
                className="px-3.5 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{bi('重新開啟開練快速設定', 'Re-open Quick Setup')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
