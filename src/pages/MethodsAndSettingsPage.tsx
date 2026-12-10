import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clipboard,
  CloudDownload,
  CloudUpload,
  Copy,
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
  APPLE_HEALTH_IMPORT_TEMPLATE_QUERY,
  APPLE_SHORTCUT_CREATE_URL,
  buildAppleHealthPayload,
  exportBodyStatsToCsv,
  exportCardioLogsToCsv,
  exportWorkoutsToCsv,
  parseAppleHealthImport,
  saveAppleHealthImport,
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
  const [subTab, setSubTab] = useState<'methods' | 'settings'>('settings');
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
  const [templateCopied, setTemplateCopied] = useState(false);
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

  const importTemplateUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}${APPLE_HEALTH_IMPORT_TEMPLATE_QUERY}`
      : APPLE_HEALTH_IMPORT_TEMPLATE_QUERY;

  const handleCopyImportTemplate = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(importTemplateUrl);
      }
      setTemplateCopied(true);
      setTimeout(() => setTemplateCopied(false), 2000);
      setSyncMessage({
        type: 'ok',
        text: bi(
          '已複製 Apple Watch 匯入網址範本，請貼到 iPhone「捷徑」的 URL 動作並填入變數！',
          'Copied Apple Watch import URL template — paste into your iPhone Shortcut URL action!'
        ),
      });
    } catch {
      setSyncMessage({
        type: 'err',
        text: bi(
          '無法自動複製，請長按下方網址欄手動全選複製。',
          'Clipboard copy unavailable — select and copy the template URL below.'
        ),
      });
    }
  };

  const handleImportFromClipboard = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        setSyncMessage({
          type: 'err',
          text: bi(
            '目前瀏覽器不支援讀取剪貼簿；請在捷徑結尾使用「打開 URL」直接開 GymBook 自動匯入！',
            'Clipboard read is unavailable here. Use "Open URLs" in your Shortcut to auto-import directly.'
          ),
        });
        return;
      }
      const clipText = await navigator.clipboard.readText();
      const parsed = parseAppleHealthImport(clipText);
      if (!parsed) {
        setSyncMessage({
          type: 'err',
          text: bi(
            '剪貼簿未偵測到 Apple Watch / 健康數據。請先在 iPhone 執行你的「匯入到 GymBook」捷徑複製資料。',
            'No Apple Watch / Health payload found in clipboard. Run your Watch import Shortcut first.'
          ),
        });
        return;
      }
      const res = await saveAppleHealthImport(parsed, profile);
      setSyncMessage({
        type: 'ok',
        text: lang === 'en' ? res.summaryEn : res.summaryZh,
      });
    } catch {
      setSyncMessage({
        type: 'err',
        text: bi(
          '無法讀取剪貼簿（請允許貼上權限），或於捷徑改用「打開 URL」自動匯入。',
          'Could not read clipboard (allow paste permission) or use "Open URLs" in your Shortcut.'
        ),
      });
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
        '已觸發 iPhone 捷徑並寫入剪貼簿（反向寫入 Apple Health）。',
        'Triggered the reverse GymBook -> Apple Health Shortcut.'
      ),
    });
  };

  const visibleMethods = TRAINING_METHODS.filter(
    (m) => methodCat === 'all' || m.category === methodCat
  );

  return (
    <div className="space-y-4">
      <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
        {bi('設定與訓練法', 'Settings')}
      </h1>

      {/* Sub-tab Switcher */}
      <div className="flex gap-1.5 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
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
          <span>{bi('設定', 'Settings')}</span>
        </button>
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
          <span>{bi('訓練法 (14)', 'Methods (14)')}</span>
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
        <div className="space-y-3">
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

          {/* Card 1: Preferences (Language, Theme, Unit) */}
          <div className="surface-card p-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <div className="text-[var(--text-secondary)] mb-1.5 inline-flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>{bi('語言 / Language', 'Language')}</span>
                </div>
                <div className="flex rounded-lg p-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  {(
                    [
                      ['zh-TW', '中文'],
                      ['en', 'EN'],
                    ] as const
                  ).map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => void handleLanguageChange(code)}
                      className={`flex-1 py-1.5 rounded text-xs font-bold transition ${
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

              <div>
                <div className="text-[var(--text-secondary)] mb-1.5">
                  {bi('主題', 'Theme')}
                </div>
                <div className="flex rounded-lg p-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => updateProfile({ theme: 'dark' })}
                    className={`flex-1 py-1.5 rounded text-xs font-bold inline-flex items-center justify-center gap-1 transition ${
                      profile.theme === 'dark'
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Moon className="w-3 h-3" />
                    <span>{bi('深色', 'Dark')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateProfile({ theme: 'light' })}
                    className={`flex-1 py-1.5 rounded text-xs font-bold inline-flex items-center justify-center gap-1 transition ${
                      profile.theme === 'light'
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Sun className="w-3 h-3" />
                    <span>{bi('淺色', 'Light')}</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="text-[var(--text-secondary)] mb-1.5">
                  {bi('單位', 'Unit')}
                </div>
                <div className="flex rounded-lg p-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                  {(['kg', 'lb'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => updateProfile({ weightUnit: u })}
                      className={`flex-1 py-1.5 rounded text-xs font-bold transition ${
                        profile.weightUnit === u
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {u.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Profile Metrics */}
          <div className="surface-card p-4 space-y-3 text-xs">
            <h2 className="font-bold text-sm">{bi('個人參數', 'Profile')}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  {bi('訓練目標', 'Goal')}
                </label>
                <select
                  value={profile.goal}
                  onChange={(e) => updateProfile({ goal: e.target.value as TrainingGoal })}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
                >
                  <option value="hypertrophy">{bi('肌肥大', 'Hypertrophy')}</option>
                  <option value="powerbuilding">{bi('力量增肌', 'Powerbuilding')}</option>
                  <option value="strength">{bi('最大肌力', 'Strength')}</option>
                  <option value="cut">{bi('減脂保肌', 'Fat Loss')}</option>
                </select>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  {bi('經驗年資', 'Level')}
                </label>
                <select
                  value={profile.level}
                  onChange={(e) => updateProfile({ level: e.target.value as ExperienceLevel })}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2"
                >
                  <option value="beginner">{bi('新手 (<1年)', 'Beginner')}</option>
                  <option value="intermediate">{bi('中階 (1-3年)', 'Intermediate')}</option>
                  <option value="advanced">{bi('進階 (3+年)', 'Advanced')}</option>
                </select>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  {bi('體重 (kg)', 'Weight (kg)')}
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

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  {bi('身高 (cm)', 'Height (cm)')}
                </label>
                <input
                  type="number"
                  step="0.5"
                  placeholder="175"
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
                  {bi('複合休息 (s)', 'Compound Rest (s)')}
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
                  {bi('孤立休息 (s)', 'Isolation Rest (s)')}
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
          </div>

          {/* Disclosure Row 1: Equipment */}
          <details className="surface-card settings-disclosure text-xs">
            <summary className="px-4 py-3.5 flex items-center justify-between gap-2 font-bold text-sm">
              <span>{bi('可用器材', 'Equipment')}</span>
              <span className="inline-flex items-center gap-2 text-xs font-normal text-[var(--text-secondary)]">
                <span>
                  {bi(
                    `已選 ${profile.availableEquipment.length} 項`,
                    `${profile.availableEquipment.length} selected`
                  )}
                </span>
                <ChevronDown className="w-4 h-4 disclosure-chevron transition-transform text-[var(--text-muted)]" />
              </span>
            </summary>
            <div className="px-4 pb-4 pt-1 border-t border-[var(--border-subtle)] flex flex-wrap gap-1.5">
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
          </details>

          {/* Disclosure Row 2: Apple Watch / Health Auto-Import */}
          <details className="surface-card settings-disclosure text-xs">
            <summary className="px-4 py-3.5 flex items-center justify-between gap-2 font-bold text-sm">
              <span className="inline-flex items-center gap-2">
                <Watch className="w-4 h-4 text-[var(--info)]" />
                <span>{bi('Apple Watch / Health', 'Apple Watch / Health')}</span>
              </span>
              <span className="inline-flex items-center gap-2 text-xs font-normal text-[var(--text-secondary)]">
                <span>{bi('捷徑自動匯入', 'Import via Shortcuts')}</span>
                <ChevronDown className="w-4 h-4 disclosure-chevron transition-transform text-[var(--text-muted)]" />
              </span>
            </summary>
            <div className="px-4 pb-4 pt-3 border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyImportTemplate()}
                  className="px-3 py-1.5 rounded-lg btn-accent inline-flex items-center gap-1 font-semibold"
                >
                  {templateCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>{bi('已複製範本', 'Copied URL')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{bi('複製匯入網址', 'Copy URL')}</span>
                    </>
                  )}
                </button>
                <a
                  href="https://sindresorhus.com/actions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg btn-ghost text-[var(--text-primary)] inline-flex items-center gap-1 font-semibold no-underline"
                >
                  <span>{bi('免費 Actions App', 'Get Actions')}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={APPLE_SHORTCUT_CREATE_URL}
                  className="px-2.5 py-1.5 rounded-lg btn-ghost text-[var(--info)] font-semibold no-underline"
                >
                  {bi('打開捷徑', 'Shortcuts')}
                </a>
                <button
                  type="button"
                  onClick={() => void handleImportFromClipboard()}
                  className="px-2.5 py-1.5 rounded-lg btn-ghost text-[var(--ok)] font-semibold inline-flex items-center gap-1"
                >
                  <Clipboard className="w-3.5 h-3.5" />
                  <span>{bi('剪貼簿匯入', 'Paste Import')}</span>
                </button>
              </div>

              <input
                type="text"
                readOnly
                value={importTemplateUrl}
                onFocus={(e) => e.currentTarget.select()}
                aria-label={bi('匯入網址範本', 'Import URL Template')}
                className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 font-mono-num text-[11px]"
              />

              <ol className="list-decimal pl-5 space-y-1 text-[var(--text-secondary)]">
                <li>
                  {bi(
                    '安裝免費的 Actions App 並打開一次，讓 iOS 註冊「尋找體能訓練」動作。',
                    'Install the free Actions app and open it once to register "Find Workout".'
                  )}
                </li>
                <li>
                  {bi(
                    '在 Shortcuts 新增「Find Workout」（Latest First, Limit 1；可選配 Find Health Samples 取體重與體脂）。',
                    'In Shortcuts add "Find Workout" (Latest First, Limit 1; optional: Find Health Samples for weight & body fat).'
                  )}
                </li>
                <li>
                  {bi(
                    '貼上上方網址範本到 URL 動作，把對應變數填入各 = 後方。',
                    'Paste the URL template above into a URL action and fill the variables after each =.'
                  )}
                </li>
                <li>
                  {bi(
                    'Safari 用「打開 URL」自動儲存；主畫面 PWA 用「拷貝至剪貼簿」，再回 App 按「Watch / 剪貼簿匯入」。',
                    'Safari: end with "Open URLs" to auto-save. Home Screen PWA: end with "Copy to Clipboard", then tap Watch Import.'
                  )}
                </li>
              </ol>

              <details className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-2.5">
                <summary className="cursor-pointer font-semibold text-[var(--text-secondary)]">
                  {bi(
                    '反向寫入 Apple Health（可選）',
                    'Optional: Push GymBook → Apple Health'
                  )}
                </summary>
                <div className="pt-2.5 space-y-2 text-[var(--text-secondary)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={profile.appleShortcutName}
                      onChange={(e) => updateProfile({ appleShortcutName: e.target.value })}
                      placeholder="GymBook Log Workout"
                      className="flex-1 min-w-[160px] rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num text-[var(--text-primary)]"
                    />
                    <button
                      type="button"
                      onClick={handleTestAppleShortcut}
                      className="px-3 py-1.5 rounded-lg btn-ghost text-[var(--info)] font-semibold"
                    >
                      {bi('測試推回', 'Test Push')}
                    </button>
                  </div>
                </div>
              </details>
            </div>
          </details>

          {/* Disclosure Row 3: Sync & Backup */}
          <details className="surface-card settings-disclosure text-xs">
            <summary className="px-4 py-3.5 flex items-center justify-between gap-2 font-bold text-sm">
              <span>{bi('備份與同步', 'Sync & Backup')}</span>
              <span className="inline-flex items-center gap-2 text-xs font-normal text-[var(--text-secondary)]">
                <span>Gist · JSON · CSV</span>
                <ChevronDown className="w-4 h-4 disclosure-chevron transition-transform text-[var(--text-muted)]" />
              </span>
            </summary>
            <div className="px-4 pb-4 pt-3 border-t border-[var(--border-subtle)] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">
                    {bi('GitHub Token (gist)', 'GitHub Token (gist)')}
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
                    {bi('Gist ID（留空自動建立）', 'Gist ID (Auto if blank)')}
                  </label>
                  <input
                    type="text"
                    value={profile.gistId ?? ''}
                    onChange={(e) => updateProfile({ gistId: e.target.value })}
                    placeholder={bi('自動生成或貼上 ID', 'Auto or paste ID')}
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
                  <span>{bi('上傳 Gist', 'Push')}</span>
                </button>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handleGistPull}
                  className="px-3.5 py-2 rounded-xl btn-ghost inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <CloudDownload className="w-4 h-4" />
                  <span>{bi('下載合併', 'Pull')}</span>
                </button>
                {profile.lastSyncAt && (
                  <span className="self-center text-[11px] text-[var(--text-muted)]">
                    {new Date(profile.lastSyncAt).toLocaleString(locale)}
                  </span>
                )}
              </div>

              <div className="pt-2.5 border-t border-[var(--border-subtle)] flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="px-3 py-1.5 rounded-lg btn-ghost inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg btn-ghost inline-flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{bi('還原', 'Restore')}</span>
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
                  className="px-3 py-1.5 rounded-lg btn-ghost inline-flex items-center gap-1.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{bi('訓練 CSV', 'Workouts CSV')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportBodyStatsToCsv(bodyStats, lang)}
                  className="px-3 py-1.5 rounded-lg btn-ghost inline-flex items-center gap-1.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{bi('體態 CSV', 'Body CSV')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => exportCardioLogsToCsv(cardioLogs, lang)}
                  className="px-3 py-1.5 rounded-lg btn-ghost inline-flex items-center gap-1.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{bi('有氧 CSV', 'Cardio CSV')}</span>
                </button>
              </div>
            </div>
          </details>

          {/* Disclosure Row 4: App & Advanced (Updates, HK Offline Status / Gemini Key, Setup) */}
          <details className="surface-card settings-disclosure text-xs">
            <summary className="px-4 py-3.5 flex items-center justify-between gap-2 font-bold text-sm">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--ok)]" />
                <span>{bi('關於與進階', 'App & Updates')}</span>
              </span>
              <span className="inline-flex items-center gap-2 text-xs font-normal text-[var(--text-secondary)]">
                <span className="font-mono-num">v{APP_VERSION}</span>
                <ChevronDown className="w-4 h-4 disclosure-chevron transition-transform text-[var(--text-muted)]" />
              </span>
            </summary>
            <div className="px-4 pb-4 pt-3 border-t border-[var(--border-subtle)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--ok-soft)]/50 border border-[var(--ok)]/25 px-3 py-2">
                <span className="font-semibold text-[var(--ok)]">
                  {bi(
                    '離線優先 · 香港免 API Key 可用',
                    'Offline-First · Works in HK (No API Key)'
                  )}
                </span>
                <a
                  href="https://github.com/kelvin990629/gym-book"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--info)] hover:underline"
                >
                  <span>GitHub</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  {bi(
                    '選填：Gemini API Key（香港不支援，僅離線 OCR 以外使用）',
                    'Optional: Gemini API Key (Not supported in HK)'
                  )}
                </label>
                <input
                  type="password"
                  placeholder={bi('AIzaSy...（僅存本機）', 'AIzaSy... (Local only)')}
                  value={profile.geminiApiKey ?? ''}
                  onChange={(e) =>
                    updateProfile({ geminiApiKey: e.target.value || undefined })
                  }
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-2 font-mono-num"
                />
              </div>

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
                  className="px-3 py-1.5 rounded-lg btn-ghost inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`}
                  />
                  <span>{bi('檢查更新', 'Check Updates')}</span>
                </button>

                {pwaState.needRefresh && (
                  <button
                    type="button"
                    onClick={() => void applyAppUpdate()}
                    className="px-3 py-1.5 rounded-lg btn-accent inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{bi('立即更新', 'Update Now')}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void updateProfile({ onboardingCompleted: false })}
                  className="px-3 py-1.5 rounded-lg btn-ghost inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{bi('重開設定精靈', 'Quick Setup')}</span>
                </button>
              </div>
            </div>
          </details>
        </div>
      )}
    </div>
  );
};
