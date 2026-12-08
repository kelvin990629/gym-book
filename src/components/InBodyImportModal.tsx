import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Plus,
  ScanText,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import {
  extractInBodyFromImagesWithGemini,
  generateInBodyCsvTemplate,
  parseInBodyCsv,
  parseInBodyRawText,
} from '../engine/inbody';
import {
  extractInBodyFromImagesOffline,
  OcrLangMode,
  OcrProgressUpdate,
} from '../engine/offlineOcr';
import { useLanguage } from '../i18n';
import { BodyStatEntry, UserProfile } from '../types';
import { triggerDownloadFile } from '../utils/backup';

interface InBodyImportModalProps {
  profile: UserProfile;
  onClose: () => void;
}

type ImportMode = 'photo' | 'text' | 'csv' | 'manual';

interface InBodyDraft {
  date: string;
  gymLocation: string;
  heightCm: string;
  weightKg: string;
  skeletalMuscleMassKg: string;
  bodyFatMassKg: string;
  bodyFatPct: string;
  bmi: string;
  inbodyScore: string;
  visceralFatLevel: string;
  bmrKcal: string;
  whr: string;
  totalBodyWaterKg: string;
  proteinKg: string;
  mineralsKg: string;
  ecwRatio: string;
  segLeanLeftArmKg: string;
  segLeanRightArmKg: string;
  segLeanTrunkKg: string;
  segLeanLeftLegKg: string;
  segLeanRightLegKg: string;
  chestCm: string;
  armCm: string;
  waistCm: string;
  thighCm: string;
  note: string;
}

const TRACKED_SUMMARY_FIELDS: Array<[keyof InBodyDraft, string, string, string]> = [
  ['weightKg', '體重', 'Weight', 'kg'],
  ['skeletalMuscleMassKg', '骨骼肌', 'SMM', 'kg'],
  ['bodyFatMassKg', '脂肪量', 'Body Fat', 'kg'],
  ['bodyFatPct', '體脂率', 'PBF', '%'],
  ['inbodyScore', '評分', 'Score', ''],
  ['visceralFatLevel', '內臟脂肪', 'Visceral Fat', ''],
  ['bmrKcal', 'BMR', 'BMR', 'kcal'],
  ['bmi', 'BMI', 'BMI', ''],
  ['whr', 'WHR', 'WHR', ''],
  ['ecwRatio', 'ECW', 'ECW', ''],
  ['totalBodyWaterKg', 'TBW', 'TBW', 'kg'],
  ['segLeanLeftArmKg', '左上肢', 'L. Arm', 'kg'],
  ['segLeanRightArmKg', '右上肢', 'R. Arm', 'kg'],
  ['segLeanTrunkKg', '軀幹', 'Trunk', 'kg'],
  ['segLeanLeftLegKg', '左下肢', 'L. Leg', 'kg'],
  ['segLeanRightLegKg', '右下肢', 'R. Leg', 'kg'],
  ['chestCm', '胸圍', 'Chest', 'cm'],
  ['waistCm', '腰圍', 'Waist', 'cm'],
  ['armCm', '臂圍', 'Arm', 'cm'],
  ['thighCm', '腿圍', 'Thigh', 'cm'],
];

function makeInitialDraft(profile: UserProfile): InBodyDraft {
  return {
    date: new Date().toISOString().slice(0, 10),
    gymLocation: '24/7 Fitness',
    heightCm: profile.heightCm ? String(profile.heightCm) : '',
    weightKg: '',
    skeletalMuscleMassKg: '',
    bodyFatMassKg: '',
    bodyFatPct: '',
    bmi: '',
    inbodyScore: '',
    visceralFatLevel: '',
    bmrKcal: '',
    whr: '',
    totalBodyWaterKg: '',
    proteinKg: '',
    mineralsKg: '',
    ecwRatio: '',
    segLeanLeftArmKg: '',
    segLeanRightArmKg: '',
    segLeanTrunkKg: '',
    segLeanLeftLegKg: '',
    segLeanRightLegKg: '',
    chestCm: '',
    armCm: '',
    waistCm: '',
    thighCm: '',
    note: '',
  };
}

function applyParsedToDraft(
  prev: InBodyDraft,
  parsed: Partial<BodyStatEntry>
): InBodyDraft {
  const s = (v?: number) => (v !== undefined ? String(v) : '');
  return {
    ...prev,
    date: parsed.date || prev.date,
    gymLocation: parsed.gymLocation || prev.gymLocation,
    heightCm: s(parsed.heightCm) || prev.heightCm,
    weightKg: s(parsed.weightKg) || prev.weightKg,
    skeletalMuscleMassKg: s(parsed.skeletalMuscleMassKg) || prev.skeletalMuscleMassKg,
    bodyFatMassKg: s(parsed.bodyFatMassKg) || prev.bodyFatMassKg,
    bodyFatPct: s(parsed.bodyFatPct) || prev.bodyFatPct,
    bmi: s(parsed.bmi) || prev.bmi,
    inbodyScore: s(parsed.inbodyScore) || prev.inbodyScore,
    visceralFatLevel: s(parsed.visceralFatLevel) || prev.visceralFatLevel,
    bmrKcal: s(parsed.bmrKcal) || prev.bmrKcal,
    whr: s(parsed.whr) || prev.whr,
    totalBodyWaterKg: s(parsed.totalBodyWaterKg) || prev.totalBodyWaterKg,
    proteinKg: s(parsed.proteinKg) || prev.proteinKg,
    mineralsKg: s(parsed.mineralsKg) || prev.mineralsKg,
    ecwRatio: s(parsed.ecwRatio) || prev.ecwRatio,
    segLeanLeftArmKg: s(parsed.segLeanLeftArmKg) || prev.segLeanLeftArmKg,
    segLeanRightArmKg: s(parsed.segLeanRightArmKg) || prev.segLeanRightArmKg,
    segLeanTrunkKg: s(parsed.segLeanTrunkKg) || prev.segLeanTrunkKg,
    segLeanLeftLegKg: s(parsed.segLeanLeftLegKg) || prev.segLeanLeftLegKg,
    segLeanRightLegKg: s(parsed.segLeanRightLegKg) || prev.segLeanRightLegKg,
    chestCm: s(parsed.chestCm) || prev.chestCm,
    armCm: s(parsed.armCm) || prev.armCm,
    waistCm: s(parsed.waistCm) || prev.waistCm,
    thighCm: s(parsed.thighCm) || prev.thighCm,
  };
}

export const InBodyImportModal: React.FC<InBodyImportModalProps> = ({
  profile,
  onClose,
}) => {
  const { lang, bi } = useLanguage();
  const [mode, setMode] = useState<ImportMode>('photo');
  const [draft, setDraft] = useState<InBodyDraft>(() => makeInitialDraft(profile));
  const [rawText, setRawText] = useState('');
  const [pastePageCount, setPastePageCount] = useState(0);
  const [ocrLangMode, setOcrLangMode] = useState<OcrLangMode>('zh_en');
  const [ocrProgress, setOcrProgress] = useState<OcrProgressUpdate | null>(null);
  const [lastOcrText, setLastOcrText] = useState('');
  const [apiKeyDraft, setApiKeyDraft] = useState(profile.geminiApiKey ?? '');
  const [selectedPhotos, setSelectedPhotos] = useState<Array<{ file: File; url: string }>>(
    []
  );
  const [csvEntries, setCsvEntries] = useState<BodyStatEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'warn' | 'err';
    text: string;
  } | null>(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const updateField = (k: keyof InBodyDraft, val: string) => {
    setDraft((prev) => ({ ...prev, [k]: val }));
  };

  const capturedMetrics = useMemo(
    () =>
      TRACKED_SUMMARY_FIELDS.filter(([k]) => draft[k].trim().length > 0).map(
        ([k, labelZh, labelEn, unit]) =>
          `${lang === 'en' ? labelEn : labelZh} ${draft[k]}${unit}`
      ),
    [draft, lang]
  );

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    const nextItems = files.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setSelectedPhotos((prev) => [...prev, ...nextItems]);
    setFeedback(null);
    e.target.value = '';
  };

  const removePhotoAt = (idx: number) => {
    setSelectedPhotos((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const clearAllPhotos = () => {
    setSelectedPhotos((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.url));
      return [];
    });
    setLastOcrText('');
    setOcrProgress(null);
  };

  const handleRunOfflineOcr = async () => {
    if (selectedPhotos.length === 0) {
      setFeedback({
        type: 'err',
        text: bi(
          '請先選取至少一張 HowBody 或 InBody 截圖／照片',
          'Please select at least 1 HowBody or InBody screenshot/photo first.'
        ),
      });
      return;
    }
    setLoading(true);
    setFeedback(null);
    setLastOcrText('');
    setOcrProgress({
      phase: 'loading',
      imageIndex: 1,
      totalImages: selectedPhotos.length,
      progress: 0.05,
    });
    try {
      const result = await extractInBodyFromImagesOffline(
        selectedPhotos.map((p) => p.file),
        ocrLangMode,
        lang,
        (u) => setOcrProgress(u)
      );
      setLastOcrText(result.combinedText);
      const count = Object.entries(result.parsed).filter(
        ([k, v]) => k !== 'source' && k !== 'gymLocation' && v !== undefined
      ).length;
      setDraft((prev) => applyParsedToDraft(prev, result.parsed));

      if (count > 0) {
        setMode('manual');
        setFeedback({
          type: 'ok',
          text: bi(
            `離線 OCR 已本機合併辨識 ${selectedPhotos.length} 張截圖，共填入 ${count} 項數據！請核對下方欄位後點「儲存體組成紀錄」。`,
            `Offline OCR scanned ${selectedPhotos.length} screenshot(s) locally and filled ${count} metric(s)! Review below and click Save Body Composition Entry.`
          ),
        });
      } else {
        setFeedback({
          type: 'warn',
          text: bi(
            '已完成離線文字辨識，但未自動配對出具體數值。你可點下方「送至文字貼上分頁檢視／微調」或使用 iPhone 相簿「原況文字」貼上！',
            'Offline OCR finished reading the image(s), but could not automatically match known metrics. Send the raw OCR text to the Live Text Paste tab to tweak or copy clean text from Photos.'
          ),
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setLoading(false);
      setOcrProgress(null);
    }
  };

  const handleRunVision = async () => {
    if (selectedPhotos.length === 0) {
      setFeedback({
        type: 'err',
        text: bi(
          '請先選取至少一張 HowBody 或 InBody 截圖／照片',
          'Please select at least 1 HowBody or InBody screenshot/photo first.'
        ),
      });
      return;
    }
    const cleanKey = apiKeyDraft.trim();
    if (!cleanKey) {
      setFeedback({
        type: 'err',
        text: bi(
          '尚未輸入 Gemini API Key。推薦直接點上方「離線 OCR 一次辨識」（免 Key · 香港可用）或使用「逐頁原況文字」！',
          'No Gemini API key entered. Use the Offline OCR Scan button above (no key needed, works in HK) or Live Text Paste!'
        ),
      });
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      if (cleanKey !== (profile.geminiApiKey ?? '')) {
        await db.profile.update('default', {
          geminiApiKey: cleanKey,
          updatedAt: Date.now(),
        });
      }
      const parsed = await extractInBodyFromImagesWithGemini(
        selectedPhotos.map((p) => p.file),
        cleanKey,
        lang
      );
      const count = Object.entries(parsed).filter(
        ([k, v]) => k !== 'source' && k !== 'gymLocation' && v !== undefined
      ).length;
      setDraft((prev) => applyParsedToDraft(prev, parsed));
      setMode('manual');
      setFeedback({
        type: 'ok',
        text: bi(
          `AI 已一次合併辨識 ${selectedPhotos.length} 張截圖，共填入 ${count} 項數據！請核對下方欄位後點「儲存體組成紀錄」。`,
          `Gemini scanned ${selectedPhotos.length} screenshot(s) and filled ${count} metric(s)! Review below and save.`
        ),
      });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleParseText = (continueAdding: boolean) => {
    if (!rawText.trim()) {
      setFeedback({
        type: 'err',
        text: bi(
          '請先貼上從 iPhone 相簿原況文字或 24/7 HowBody App 頁面複製的文字',
          'Please paste text copied via Live Text or the 24/7 HowBody app first.'
        ),
      });
      return;
    }
    const parsed = parseInBodyRawText(rawText);
    const hitCount = Object.entries(parsed).filter(
      ([k, v]) => k !== 'source' && k !== 'gymLocation' && v !== undefined
    ).length;

    if (hitCount === 0) {
      setFeedback({
        type: 'err',
        text: bi(
          '這頁文字未偵測到可辨識數值，建議選取包含「體重／肌肉量／體脂率／身體得分／胸腰圍」等欄位文字再貼上。',
          'No recognized metrics found in this snippet. Make sure labels like Weight, SMM, Body Fat %, Body Score, or Chest/Waist are included.'
        ),
      });
      return;
    }

    const nextDraft = applyParsedToDraft(draft, parsed);
    setDraft(nextDraft);
    setRawText('');
    const nextPage = pastePageCount + 1;
    setPastePageCount(nextPage);

    if (continueAdding) {
      setFeedback({
        type: 'ok',
        text: bi(
          `第 ${nextPage} 張截圖已累計辨識 ${hitCount} 項！請繼續貼上 HowBody 下一頁文字，或點「解析並前往核對儲存」。`,
          `Page ${nextPage} added ${hitCount} metric(s)! Paste the next HowBody screenshot or click "Parse & Review to Save".`
        ),
      });
    } else {
      const totalCaptured = TRACKED_SUMMARY_FIELDS.filter(
        ([k]) => nextDraft[k].trim().length > 0
      ).length;
      setMode('manual');
      setFeedback({
        type: 'ok',
        text: bi(
          `已累計合併 ${totalCaptured} 項指標！請核對以下表單後按下儲存。`,
          `Merged ${totalCaptured} metrics total! Verify the fields below and save.`
        ),
      });
    }
  };

  const handleCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseInBodyCsv(text);
    if (parsed.length === 0) {
      setFeedback({
        type: 'err',
        text: bi(
          'CSV 解析不到有效列，請確認至少有「日期」與「體重」欄位（可先下載範本格式）。',
          'No valid rows found in CSV. Ensure at least Date and Weight columns exist (download the template for reference).'
        ),
      });
      setCsvEntries([]);
    } else {
      setCsvEntries(parsed);
      setFeedback({
        type: 'ok',
        text: bi(
          `已讀取 ${parsed.length} 筆身體測量紀錄，確認預覽後按下「批量匯入」即可！`,
          `Loaded ${parsed.length} body composition rows. Preview below and click Batch Import!`
        ),
      });
    }
    e.target.value = '';
  };

  const handleImportCsvEntries = async () => {
    if (csvEntries.length === 0) return;
    await db.bodyStats.bulkPut(csvEntries);
    const latest = csvEntries[csvEntries.length - 1];
    await db.profile.update('default', {
      bodyWeightKg: latest.weightKg,
      heightCm: latest.heightCm ?? profile.heightCm,
      updatedAt: Date.now(),
    });
    onClose();
  };

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const weight = Number(draft.weightKg);
    if (!weight || weight <= 0) {
      setFeedback({
        type: 'err',
        text: bi('請至少填寫有效的「體重 (kg)」', 'Please enter a valid Weight (kg).'),
      });
      return;
    }
    const n = (v: string): number | undefined => {
      const trimmed = v.trim();
      if (!trimmed) return undefined;
      const num = Number(trimmed);
      return Number.isFinite(num) ? num : undefined;
    };

    const heightCm = n(draft.heightCm);
    const entry: BodyStatEntry = {
      id: `inbody_${Date.now()}`,
      date: draft.date || new Date().toISOString().slice(0, 10),
      source: 'inbody',
      gymLocation: draft.gymLocation.trim() || '24/7 Fitness',
      heightCm,
      weightKg: weight,
      skeletalMuscleMassKg: n(draft.skeletalMuscleMassKg),
      bodyFatMassKg: n(draft.bodyFatMassKg),
      bodyFatPct: n(draft.bodyFatPct),
      bmi: n(draft.bmi),
      inbodyScore: n(draft.inbodyScore),
      visceralFatLevel: n(draft.visceralFatLevel),
      bmrKcal: n(draft.bmrKcal),
      whr: n(draft.whr),
      totalBodyWaterKg: n(draft.totalBodyWaterKg),
      proteinKg: n(draft.proteinKg),
      mineralsKg: n(draft.mineralsKg),
      ecwRatio: n(draft.ecwRatio),
      segLeanLeftArmKg: n(draft.segLeanLeftArmKg),
      segLeanRightArmKg: n(draft.segLeanRightArmKg),
      segLeanTrunkKg: n(draft.segLeanTrunkKg),
      segLeanLeftLegKg: n(draft.segLeanLeftLegKg),
      segLeanRightLegKg: n(draft.segLeanRightLegKg),
      chestCm: n(draft.chestCm),
      armCm: n(draft.armCm),
      waistCm: n(draft.waistCm),
      thighCm: n(draft.thighCm),
      note: draft.note.trim() || undefined,
      createdAt: Date.now(),
    };

    await db.bodyStats.put(entry);
    await db.profile.update('default', {
      bodyWeightKg: weight,
      heightCm: heightCm ?? profile.heightCm,
      updatedAt: Date.now(),
    });
    onClose();
  };

  const progressPct = ocrProgress ? Math.round(ocrProgress.progress * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="surface-card w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <h2 className="font-bold text-base">
              {bi('匯入 24/7 HowBody / InBody 報告', 'Import 24/7 HowBody / InBody Report')}
            </h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {bi(
                '免 API Key · 香港可用：多張截圖本機離線 OCR，或逐頁複製文字累計整合',
                'No API Key · Works in HK: Offline multi-screenshot OCR or cumulative Live Text paste'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={bi('關閉視窗', 'Close modal')}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-4 pt-3 pb-2 border-b border-[var(--border-subtle)] flex gap-1.5 overflow-x-auto">
          {(
            [
              ['photo', bi('多張截圖離線辨識 (免Key)', 'Offline Photo Scan (No Key)'), Camera],
              ['text', bi('逐頁原況文字 (免Key·最快)', 'Live Text Paste (No Key·Fast)'), ClipboardPaste],
              ['csv', bi('CSV 批次匯入', 'CSV Batch Import'), FileSpreadsheet],
              ['manual', bi('報告單核對／填寫', 'Review & Save'), Check],
            ] as const
          ).map(([k, label, Icon]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setMode(k);
                setFeedback(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition ${
                mode === k
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'btn-ghost'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3.5 text-xs flex-1">
          {feedback && (
            <div
              className={`p-3 rounded-xl border ${
                feedback.type === 'ok'
                  ? 'bg-[var(--ok-soft)] border-[var(--ok)]/40 text-[var(--ok)]'
                  : feedback.type === 'warn'
                  ? 'bg-[var(--warn-soft)] border-[var(--warn)]/40 text-[var(--warn)]'
                  : 'bg-[var(--danger-soft)] border-[var(--danger)]/40 text-[var(--danger)]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Accumulated draft pill summary during multi-page workflows */}
          {mode !== 'manual' && mode !== 'csv' && capturedMetrics.length > 0 && (
            <div className="elevated-panel p-3 space-y-2 border-[var(--ok)]/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[var(--ok)]">
                  {bi(
                    `目前已累計收集 ${capturedMetrics.length} 項數據：`,
                    `Captured ${capturedMetrics.length} metric(s) so far:`
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setMode('manual')}
                  className="text-[11px] font-bold text-[var(--accent)] underline"
                >
                  {bi('前往核對表單並儲存 →', 'Go to Review & Save →')}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {capturedMetrics.map((badge) => (
                  <span
                    key={badge}
                    className="px-2 py-0.5 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px] font-mono-num"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Mode 1: Offline On-Device Multi-Photo OCR (No API Key) */}
          {mode === 'photo' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-[var(--ok-soft)]/45 border border-[var(--ok)]/30 text-[11px] text-[var(--text-secondary)] leading-relaxed flex gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[var(--ok)] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-[var(--ok)]">
                    {bi(
                      '純本機離線 OCR（香港免 VPN／免 API Key）：',
                      '100% On-Device OCR (Works in HK · Zero API Key): '
                    )}
                  </strong>
                  {bi(
                    '一次選取 2–5 張 HowBody 或 InBody 截圖，照片完全留在你的裝置內處理不外傳，並自動反轉深色背景提高數字辨識率（首次掃描會自動快取離線語言包；在 iPhone 也可改用「逐頁原況文字」更快）。',
                    'Select 2–5 HowBody or InBody screenshots together. Photos stay strictly on your device, with automatic dark-mode inversion for sharper digits (first run caches the OCR language pack offline; iOS Live Text paste is also instant).'
                  )}
                </div>
              </div>

              {/* OCR Language Selection */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--text-secondary)] font-semibold">
                  {bi('截圖文字語言：', 'Screenshot Language:')}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setOcrLangMode('zh_en')}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                      ocrLangMode === 'zh_en'
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                        : 'btn-ghost text-[var(--text-secondary)]'
                    }`}
                  >
                    {bi('繁中 + English (HowBody / 24/7)', 'Chinese + English (HowBody / 24/7)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOcrLangMode('en')}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                      ocrLangMode === 'en'
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                        : 'btn-ghost text-[var(--text-secondary)]'
                    }`}
                  >
                    {bi('僅英文 (較快)', 'English Only (Faster)')}
                  </button>
                </div>
              </div>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoSelect}
                className="hidden"
              />

              {selectedPhotos.length === 0 ? (
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="w-full py-6 rounded-xl border-2 border-dashed border-[var(--border-strong)] hover:border-[var(--accent)] flex flex-col items-center justify-center gap-2 bg-[var(--bg-elevated)]/50"
                >
                  <Camera className="w-6 h-6 text-[var(--accent)]" />
                  <span className="font-semibold text-center px-3">
                    {bi(
                      '點此一次多選 HowBody / InBody 截圖（支援 2–5 張合併）',
                      'Tap to select HowBody / InBody screenshots (merge 2–5 photos)'
                    )}
                  </span>
                  <span className="text-[10px] text-[var(--text-secondary)]">
                    {bi(
                      '選完第一批後也可再補加其他頁面截圖',
                      'You can add more pages after your initial selection'
                    )}
                  </span>
                </button>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {bi(
                        `已選取 ${selectedPhotos.length} 張截圖`,
                        `${selectedPhotos.length} screenshot(s) selected`
                      )}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg btn-ghost text-[11px] inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{bi('加入更多截圖', 'Add More')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={clearAllPhotos}
                        className="px-2.5 py-1 rounded-lg btn-ghost text-[11px] text-[var(--danger)]"
                      >
                        {bi('全部清空', 'Clear All')}
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {selectedPhotos.map((item, idx) => (
                      <div
                        key={`${item.file.name}-${idx}`}
                        className="relative shrink-0 w-24 h-32 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] overflow-hidden"
                      >
                        <img
                          src={item.url}
                          alt={bi(`HowBody 截圖 ${idx + 1}`, `HowBody screenshot ${idx + 1}`)}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removePhotoAt(idx)}
                          aria-label={bi(`移除第 ${idx + 1} 張截圖`, `Remove screenshot ${idx + 1}`)}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-[var(--danger)]"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <div className="absolute bottom-0 inset-x-0 bg-black/65 text-white text-[10px] text-center py-0.5 font-mono-num">
                          {bi(`第 ${idx + 1} 張`, `Page ${idx + 1}`)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {loading && ocrProgress && (
                <div className="elevated-panel p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[var(--accent)]">
                      {ocrProgress.phase === 'loading'
                        ? bi('正在載入本機 OCR 引擎與語言模型...', 'Loading offline OCR engine & language pack...')
                        : bi(
                            `正在辨識第 ${ocrProgress.imageIndex} / ${ocrProgress.totalImages} 張截圖...`,
                            `Scanning photo ${ocrProgress.imageIndex} / ${ocrProgress.totalImages}...`
                          )}
                    </span>
                    <span className="font-mono-num font-bold">{progressPct}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--accent)] transition-all duration-200"
                      style={{ width: `${Math.max(5, progressPct)}%` }}
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={loading || selectedPhotos.length === 0}
                onClick={handleRunOfflineOcr}
                className="w-full py-2.5 rounded-xl btn-accent text-xs font-bold disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                <ScanText className="w-4 h-4" />
                <span>
                  {loading
                    ? bi(
                        `本機離線辨識中 (${selectedPhotos.length} 張)...`,
                        `Scanning ${selectedPhotos.length} photo(s) locally...`
                      )
                    : selectedPhotos.length > 0
                    ? bi(
                        `離線 OCR 一次辨識這 ${selectedPhotos.length} 張截圖 (免Key)`,
                        `Scan ${selectedPhotos.length} Photo(s) Offline (No Key)`
                      )
                    : bi('請先選取截圖', 'Select Screenshots First')}
                </span>
              </button>

              {lastOcrText && (
                <div className="elevated-panel p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[var(--text-primary)]">
                      {bi('離線 OCR 擷取文字結果', 'Raw Offline OCR Text')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRawText(lastOcrText);
                        setMode('text');
                      }}
                      className="text-[11px] font-bold text-[var(--accent)] underline"
                    >
                      {bi('送至「文字貼上」分頁微調 →', 'Send raw OCR text to Text Paste tab →')}
                    </button>
                  </div>
                  <details>
                    <summary className="cursor-pointer text-[11px] text-[var(--text-secondary)]">
                      {bi('展開查看辨識原始文字', 'View recognized raw text')}
                    </summary>
                    <pre className="mt-2 p-2 rounded-lg bg-[var(--bg-surface)] text-[10px] font-mono-num whitespace-pre-wrap max-h-36 overflow-y-auto text-[var(--text-secondary)]">
                      {lastOcrText}
                    </pre>
                  </details>
                </div>
              )}

              {/* Optional Collapsed Cloud Gemini Fallback (Not supported in HK) */}
              <details className="elevated-panel p-3">
                <summary className="cursor-pointer text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] select-none">
                  {bi(
                    '進階選填：使用 Gemini 雲端辨識（香港地區不支援）',
                    'Optional: Cloud Gemini Vision (Not supported in HK)'
                  )}
                </summary>
                <div className="mt-3 space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
                  <p className="text-[11px] text-[var(--warn)] leading-relaxed">
                    {bi(
                      '注意：Google Gemini Developer API 目前不支援香港地區（需支援地區或自備代理才可使用）。在香港請優先使用上方的「離線 OCR」或「逐頁原況文字」。',
                      'Note: Google Gemini Developer API is blocked in Hong Kong unless you are in a supported region. Use Offline OCR or Live Text Paste in HK.'
                    )}
                  </p>
                  <div>
                    <label className="text-[var(--text-secondary)] block mb-1">
                      {bi('Gemini API Key（僅存於本機）', 'Gemini API Key (Stored locally only)')}
                    </label>
                    <input
                      type="password"
                      value={apiKeyDraft}
                      onChange={(e) => setApiKeyDraft(e.target.value)}
                      placeholder="AIzaSy..."
                      className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 font-mono-num"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={loading || selectedPhotos.length === 0}
                    onClick={handleRunVision}
                    className="w-full py-2 rounded-xl btn-ghost text-xs font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>
                      {bi('改用 Gemini 雲端辨識', 'Scan via Cloud Gemini Instead')}
                    </span>
                  </button>
                </div>
              </details>
            </div>
          )}

          {/* Mode 2: Cumulative Multi-Page Raw Text Paste (No API Key) */}
          {mode === 'text' && (
            <div className="space-y-3">
              <div className="elevated-panel p-3 text-[11px] text-[var(--text-secondary)] leading-relaxed">
                <strong>
                  {bi('免 API Key 分頁累計法（最快最準）：', 'No-Key Multi-Page Paste (Fastest & Cleanest): ')}
                </strong>
                {bi(
                  '打開 iPhone 相簿裡的 24/7 HowBody 截圖，長按圖片文字「全選拷貝」後貼到下方 → 點「累計解析並繼續貼下一張」。系統會保留前幾頁的數據不覆蓋，全部貼完後按「解析並前往核對儲存」即可！',
                  'Long-press any screenshot in Photos -> Copy All Text -> paste below -> click "Parse & Keep Adding". Previous pages are preserved without overwriting, then click "Parse & Review to Save".'
                )}
              </div>
              <textarea
                rows={7}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={
                  lang === 'en'
                    ? `Sample Page 1 (Summary):\n2026-12-08\nBody Score 85\nWeight 74.2 kg\nSkeletal Muscle Mass 34.8 kg\nBody Fat Mass 12.0 kg\nPercent Body Fat 16.2%\nVisceral Fat Level 5\n\nSample Page 2 (3D Measurements):\nChest 101 cm  Waist 77 cm  Arm 36.5 cm  Thigh 56 cm`
                    : `範例第 1 頁（總覽）：\n2026.12.07\n身體得分 84\n體重 74.2 kg\n肌肉量 34.6 kg (29.5 - 36.1)\n脂肪量 12.2 kg\n體脂率 16.4 %\n內臟脂肪指數 5\n\n第 2 頁可再貼：\n胸圍 101 cm  腰圍 77 cm  臂圍 36.5 cm  腿圍 56 cm`
                }
                className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 font-mono-num text-xs focus:outline-none focus:border-[var(--accent)]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleParseText(true)}
                  className="py-2.5 px-3 rounded-xl btn-ghost text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4 text-[var(--accent)]" />
                  <span>{bi('累計解析並繼續貼下一張', 'Parse & Keep Adding')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleParseText(false)}
                  className="py-2.5 px-3 rounded-xl btn-accent text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{bi('解析並前往核對儲存', 'Parse & Review to Save')}</span>
                </button>
              </div>
            </div>
          )}

          {/* Mode 3: CSV Batch Import */}
          {mode === 'csv' && (
            <div className="space-y-3">
              <div className="elevated-panel p-3 text-[11px] text-[var(--text-secondary)] leading-relaxed flex flex-wrap items-center justify-between gap-2">
                <span>
                  {bi(
                    '想一次補進過去好幾個月在 24/7 測過的報告？可下載範本 CSV 填入後整批匯入。',
                    'Need to backfill months of 24/7 scan reports? Download the CSV template, fill it out, and batch import.'
                  )}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    triggerDownloadFile(
                      '247-inbody-template.csv',
                      generateInBodyCsvTemplate(lang),
                      'text/csv;charset=utf-8'
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg btn-ghost inline-flex items-center gap-1 font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{bi('下載 CSV 範本', 'Download CSV Template')}</span>
                </button>
              </div>

              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,.tsv,text/csv"
                onChange={handleCsvFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="w-full py-5 rounded-xl border-2 border-dashed border-[var(--border-strong)] hover:border-[var(--accent)] flex items-center justify-center gap-2 bg-[var(--bg-elevated)]/50 font-semibold"
              >
                <Upload className="w-4 h-4 text-[var(--accent)]" />
                <span>{bi('選擇 InBody / HowBody CSV / TSV 檔案', 'Choose InBody / HowBody CSV / TSV File')}</span>
              </button>

              {csvEntries.length > 0 && (
                <div className="space-y-2">
                  <div className="max-h-44 overflow-y-auto space-y-1.5">
                    {csvEntries.map((item, idx) => (
                      <div
                        key={idx}
                        className="elevated-panel p-2.5 flex flex-wrap items-center justify-between gap-2 font-mono-num"
                      >
                        <span>{item.date}</span>
                        <span>
                          {bi('重', 'Wt')} {item.weightKg}kg
                        </span>
                        {item.skeletalMuscleMassKg && (
                          <span className="text-[var(--ok)]">
                            {bi('骨骼肌', 'SMM')} {item.skeletalMuscleMassKg}kg
                          </span>
                        )}
                        {item.bodyFatPct && (
                          <span className="text-[var(--warn)]">
                            {bi('體脂', 'PBF')} {item.bodyFatPct}%
                          </span>
                        )}
                        {item.inbodyScore && (
                          <span>
                            {bi('分數', 'Score')} {item.inbodyScore}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleImportCsvEntries}
                    className="w-full py-2.5 rounded-xl btn-accent font-bold"
                  >
                    {bi(
                      `確認批量匯入 ${csvEntries.length} 筆體組成紀錄`,
                      `Import ${csvEntries.length} Body Composition Records`
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Mode 4: Structured Review & Manual Form */}
          {mode === 'manual' && (
            <form id="inbody-manual-form" onSubmit={handleSaveManual} className="space-y-4">
              {/* Basic */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">
                    {bi('測量日期 *', 'Scan Date *')}
                  </label>
                  <input
                    type="date"
                    required
                    value={draft.date}
                    onChange={(e) => updateField('date', e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">
                    {bi('地點／分店', 'Location / Branch')}
                  </label>
                  <input
                    type="text"
                    value={draft.gymLocation}
                    onChange={(e) => updateField('gymLocation', e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">
                    {bi('身高 (cm)', 'Height (cm)')}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder={bi('算 FFMI 用', 'For FFMI')}
                    value={draft.heightCm}
                    onChange={(e) => updateField('heightCm', e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
                  />
                </div>
              </div>

              {/* Core Muscle-Fat Analysis */}
              <div className="elevated-panel p-3 space-y-2">
                <div className="font-semibold text-[var(--accent)]">
                  {bi(
                    '核心肌肉－脂肪分析（對照 24/7 HowBody／InBody 報告）',
                    'Core Muscle-Fat Analysis (24/7 HowBody / InBody)'
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(
                    [
                      ['weightKg', bi('體重 Weight (kg) *', 'Weight (kg) *'), true],
                      ['skeletalMuscleMassKg', bi('骨骼肌／肌肉量 (kg)', 'Skeletal Muscle (kg)'), false],
                      ['bodyFatMassKg', bi('體脂肪重／脂肪量 (kg)', 'Body Fat Mass (kg)'), false],
                      ['bodyFatPct', bi('體脂率 PBF (%)', 'Body Fat % (PBF)'), false],
                      ['inbodyScore', bi('身體得分／InBody分數', 'Body / InBody Score'), false],
                      ['visceralFatLevel', bi('內臟脂肪等級／指數', 'Visceral Fat Level'), false],
                      ['bmrKcal', bi('基礎代謝 BMR (kcal)', 'BMR (kcal)'), false],
                      ['bmi', 'BMI', false],
                      ['whr', bi('腰臀比 WHR', 'Waist-Hip Ratio (WHR)'), false],
                      ['ecwRatio', bi('ECW/TBW 水分比', 'ECW/TBW Ratio'), false],
                      ['totalBodyWaterKg', bi('身體總水分 TBW (kg)', 'Total Body Water (kg)'), false],
                      ['proteinKg', bi('蛋白質 (kg)', 'Protein (kg)'), false],
                    ] as Array<[keyof InBodyDraft, string, boolean]>
                  ).map(([key, label, req]) => (
                    <div key={String(key)}>
                      <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                        {label}
                      </label>
                      <input
                        type="number"
                        step="0.001"
                        required={req}
                        value={draft[key]}
                        onChange={(e) => updateField(key, e.target.value)}
                        className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Segmental Lean */}
              <div className="elevated-panel p-3 space-y-2">
                <div className="font-semibold text-[var(--info)]">
                  {bi(
                    '部位別肌肉分析 Segmental Lean (kg · 選填，自動算左右對稱)',
                    'Segmental Lean Analysis (kg · optional, auto-checks symmetry)'
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(
                    [
                      ['segLeanLeftArmKg', bi('左上肢／左臂 (kg)', 'Left Arm (kg)')],
                      ['segLeanRightArmKg', bi('右上肢／右臂 (kg)', 'Right Arm (kg)')],
                      ['segLeanTrunkKg', bi('軀幹 (kg)', 'Trunk (kg)')],
                      ['segLeanLeftLegKg', bi('左下肢／左腿 (kg)', 'Left Leg (kg)')],
                      ['segLeanRightLegKg', bi('右下肢／右腿 (kg)', 'Right Leg (kg)')],
                    ] as Array<[keyof InBodyDraft, string]>
                  ).map(([key, label]) => (
                    <div key={String(key)}>
                      <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                        {label}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={draft[key]}
                        onChange={(e) => updateField(key, e.target.value)}
                        className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1.5 font-mono-num"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* HowBody 3D Circumferences */}
              <div className="elevated-panel p-3 space-y-2">
                <div className="font-semibold text-[var(--ok)]">
                  {bi('HowBody 3D 身體圍度測量 (cm · 選填)', 'HowBody 3D Circumferences (cm · optional)')}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      ['chestCm', bi('胸圍 (cm)', 'Chest (cm)')],
                      ['waistCm', bi('腰圍 (cm)', 'Waist (cm)')],
                      ['armCm', bi('臂圍 (cm)', 'Arm (cm)')],
                      ['thighCm', bi('腿圍 (cm)', 'Thigh (cm)')],
                    ] as Array<[keyof InBodyDraft, string]>
                  ).map(([key, label]) => (
                    <div key={String(key)}>
                      <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                        {label}
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={draft[key]}
                        onChange={(e) => updateField(key, e.target.value)}
                        className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1.5 font-mono-num"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  {bi('備註（例：空腹晨測、24/7 分店、HowBody 掃描）', 'Notes (e.g. fasted morning scan, 24/7 branch)')}
                </label>
                <input
                  type="text"
                  value={draft.note}
                  onChange={(e) => updateField('note', e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-1.5"
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer when in manual mode */}
        {mode === 'manual' && (
          <div className="p-4 border-t border-[var(--border-subtle)] flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl btn-ghost text-xs">
              {bi('取消', 'Cancel')}
            </button>
            <button
              type="submit"
              form="inbody-manual-form"
              className="px-5 py-2 rounded-xl btn-accent text-xs font-bold"
            >
              {bi('儲存體組成紀錄', 'Save Body Composition Entry')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
