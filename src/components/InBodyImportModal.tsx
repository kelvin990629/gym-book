import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Plus,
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

const TRACKED_SUMMARY_FIELDS: Array<[keyof InBodyDraft, string, string]> = [
  ['weightKg', '體重', 'kg'],
  ['skeletalMuscleMassKg', '骨骼肌', 'kg'],
  ['bodyFatMassKg', '脂肪量', 'kg'],
  ['bodyFatPct', '體脂率', '%'],
  ['inbodyScore', '評分', '分'],
  ['visceralFatLevel', '內臟脂肪', ''],
  ['bmrKcal', 'BMR', 'kcal'],
  ['bmi', 'BMI', ''],
  ['whr', 'WHR', ''],
  ['ecwRatio', 'ECW', ''],
  ['totalBodyWaterKg', 'TBW', 'kg'],
  ['segLeanLeftArmKg', '左上肢', 'kg'],
  ['segLeanRightArmKg', '右上肢', 'kg'],
  ['segLeanTrunkKg', '軀幹', 'kg'],
  ['segLeanLeftLegKg', '左下肢', 'kg'],
  ['segLeanRightLegKg', '右下肢', 'kg'],
  ['chestCm', '胸圍', 'cm'],
  ['waistCm', '腰圍', 'cm'],
  ['armCm', '臂圍', 'cm'],
  ['thighCm', '腿圍', 'cm'],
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
  const [mode, setMode] = useState<ImportMode>('photo');
  const [draft, setDraft] = useState<InBodyDraft>(() => makeInitialDraft(profile));
  const [rawText, setRawText] = useState('');
  const [pastePageCount, setPastePageCount] = useState(0);
  const [apiKeyDraft, setApiKeyDraft] = useState(profile.geminiApiKey ?? '');
  const [selectedPhotos, setSelectedPhotos] = useState<Array<{ file: File; url: string }>>(
    []
  );
  const [csvEntries, setCsvEntries] = useState<BodyStatEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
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
        ([k, label, unit]) => `${label} ${draft[k]}${unit}`
      ),
    [draft]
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
  };

  const handleRunVision = async () => {
    if (selectedPhotos.length === 0) {
      setFeedback({ type: 'err', text: '請先選取至少一張 HowBody 或 InBody 截圖／照片' });
      return;
    }
    const cleanKey = apiKeyDraft.trim();
    if (!cleanKey) {
      setFeedback({
        type: 'err',
        text: '尚未輸入 Gemini API Key。若沒有 Key，可直接切換至「逐頁原況文字累加 (免Key)」免費多頁貼上合併！',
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
        cleanKey
      );
      const count = Object.entries(parsed).filter(
        ([k, v]) => k !== 'source' && k !== 'gymLocation' && v !== undefined
      ).length;
      setDraft((prev) => applyParsedToDraft(prev, parsed));
      setMode('manual');
      setFeedback({
        type: 'ok',
        text: `AI 已一次合併辨識 ${selectedPhotos.length} 張截圖，共填入 ${count} 項數據！請核對下方欄位後點「儲存體組成紀錄」。`,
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
        text: '請先貼上從 iPhone 相簿原況文字或 24/7 HowBody App 頁面複製的文字',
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
        text: '這頁文字未偵測到可辨識數值，建議選取包含「體重／肌肉量／體脂率／身體得分／胸腰圍」等欄位文字再貼上。',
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
        text: `第 ${nextPage} 張截圖已累計辨識 ${hitCount} 項！請繼續貼上 HowBody 下一頁文字，或點「完成解析並核對」。`,
      });
    } else {
      const totalCaptured = TRACKED_SUMMARY_FIELDS.filter(
        ([k]) => nextDraft[k].trim().length > 0
      ).length;
      setMode('manual');
      setFeedback({
        type: 'ok',
        text: `已累計合併 ${totalCaptured} 項指標！請核對以下表單後按下儲存。`,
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
        text: 'CSV 解析不到有效列，請確認至少有「日期」與「體重」欄位（可先下載範本格式）。',
      });
      setCsvEntries([]);
    } else {
      setCsvEntries(parsed);
      setFeedback({
        type: 'ok',
        text: `已讀取 ${parsed.length} 筆身體測量紀錄，確認預覽後按下「批量匯入」即可！`,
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
      setFeedback({ type: 'err', text: '請至少填寫有效的「體重 (kg)」' });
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

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="surface-card w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div>
            <h2 className="font-bold text-base">匯入 24/7 HowBody / InBody 報告</h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              專為多頁截圖設計：可一次選取多張截圖 AI 合併，或逐頁複製文字累計整合
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉視窗"
            className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-4 pt-3 pb-2 border-b border-[var(--border-subtle)] flex gap-1.5 overflow-x-auto">
          {(
            [
              ['photo', '多張截圖 AI 合併', Camera],
              ['text', '逐頁文字累加 (免Key)', ClipboardPaste],
              ['csv', 'CSV 批次匯入', FileSpreadsheet],
              ['manual', '報告單核對／填寫', Check],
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
                  目前已累計收集 {capturedMetrics.length} 項數據：
                </span>
                <button
                  type="button"
                  onClick={() => setMode('manual')}
                  className="text-[11px] font-bold text-[var(--accent)] underline"
                >
                  前往核對表單並儲存 →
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

          {/* Mode 1: Multi-Photo AI Vision */}
          {mode === 'photo' && (
            <div className="space-y-3">
              <div className="elevated-panel p-3 text-[11px] text-[var(--text-secondary)] leading-relaxed">
                <strong>24/7 HowBody 多頁截圖救星：</strong>因為 HowBody App 會把得分、體脂肌肉、部位分布與 3D 圍度拆成 2–4 頁，現在可直接<strong>一次多選全部截圖</strong>，AI 會自動跨頁整合成一筆完整紀錄！（Gemini API Key 僅存本機）
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  Gemini API Key（僅存於本機）
                </label>
                <input
                  type="password"
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 font-mono-num"
                />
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
                  <span className="font-semibold">
                    點此一次多選 HowBody / InBody 截圖（支援 2–5 張合併）
                  </span>
                  <span className="text-[10px] text-[var(--text-secondary)]">
                    選完第一批後也可再補加其他頁面截圖
                  </span>
                </button>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">
                      已選取 {selectedPhotos.length} 張截圖
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg btn-ghost text-[11px] inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>加入更多截圖</span>
                      </button>
                      <button
                        type="button"
                        onClick={clearAllPhotos}
                        className="px-2.5 py-1 rounded-lg btn-ghost text-[11px] text-[var(--danger)]"
                      >
                        全部清空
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
                          alt={`HowBody 截圖 ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removePhotoAt(idx)}
                          aria-label={`移除第 ${idx + 1} 張截圖`}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-[var(--danger)]"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        <div className="absolute bottom-0 inset-x-0 bg-black/65 text-white text-[10px] text-center py-0.5 font-mono-num">
                          第 {idx + 1} 張
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={loading || selectedPhotos.length === 0}
                onClick={handleRunVision}
                className="w-full py-2.5 rounded-xl btn-accent text-xs font-bold disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {loading
                    ? `AI 正在跨頁合併辨識 ${selectedPhotos.length} 張截圖...`
                    : selectedPhotos.length > 0
                    ? `AI 一次合併辨識這 ${selectedPhotos.length} 張截圖`
                    : '請先選取截圖'}
                </span>
              </button>
            </div>
          )}

          {/* Mode 2: Cumulative Multi-Page Raw Text Paste (No API Key) */}
          {mode === 'text' && (
            <div className="space-y-3">
              <div className="elevated-panel p-3 text-[11px] text-[var(--text-secondary)] leading-relaxed">
                <strong>免 API Key 分頁累計法：</strong>打開 iPhone 相簿裡的 24/7 HowBody 截圖，長按圖片文字「全選拷貝」後貼到下方 → 點<strong>「累計解析並繼續貼下一張」</strong>。系統會保留前幾頁的數據不覆蓋，全部貼完後按<strong>「解析並前往核對儲存」</strong>即可！
              </div>
              <textarea
                rows={7}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={`範例第 1 頁（總覽）：\n2026.12.07\n身體得分 84\n體重 74.2 kg\n肌肉量 34.6 kg (29.5 - 36.1)\n脂肪量 12.2 kg\n體脂率 16.4 %\n內臟脂肪指數 5\n\n第 2 頁可再貼：\n胸圍 101 cm  腰圍 77 cm  臂圍 36.5 cm  腿圍 56 cm`}
                className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 font-mono-num text-xs focus:outline-none focus:border-[var(--accent)]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleParseText(true)}
                  className="py-2.5 px-3 rounded-xl btn-ghost text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4 text-[var(--accent)]" />
                  <span>累計解析並繼續貼下一張</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleParseText(false)}
                  className="py-2.5 px-3 rounded-xl btn-accent text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>解析並前往核對儲存</span>
                </button>
              </div>
            </div>
          )}

          {/* Mode 3: CSV Batch Import */}
          {mode === 'csv' && (
            <div className="space-y-3">
              <div className="elevated-panel p-3 text-[11px] text-[var(--text-secondary)] leading-relaxed flex flex-wrap items-center justify-between gap-2">
                <span>
                  想一次補進過去好幾個月在 24/7 測過的報告？可下載範本 CSV 填入後整批匯入。
                </span>
                <button
                  type="button"
                  onClick={() =>
                    triggerDownloadFile(
                      '247-inbody-template.csv',
                      generateInBodyCsvTemplate(),
                      'text/csv;charset=utf-8'
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg btn-ghost inline-flex items-center gap-1 font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下載 CSV 範本</span>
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
                <span>選擇 InBody / HowBody CSV / TSV 檔案</span>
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
                        <span>重 {item.weightKg}kg</span>
                        {item.skeletalMuscleMassKg && (
                          <span className="text-[var(--ok)]">骨骼肌 {item.skeletalMuscleMassKg}kg</span>
                        )}
                        {item.bodyFatPct && (
                          <span className="text-[var(--warn)]">體脂 {item.bodyFatPct}%</span>
                        )}
                        {item.inbodyScore && <span>分數 {item.inbodyScore}</span>}
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleImportCsvEntries}
                    className="w-full py-2.5 rounded-xl btn-accent font-bold"
                  >
                    確認批量匯入 {csvEntries.length} 筆體組成紀錄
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
                  <label className="text-[var(--text-secondary)] block mb-1">測量日期 *</label>
                  <input
                    type="date"
                    required
                    value={draft.date}
                    onChange={(e) => updateField('date', e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">地點／分店</label>
                  <input
                    type="text"
                    value={draft.gymLocation}
                    onChange={(e) => updateField('gymLocation', e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="text-[var(--text-secondary)] block mb-1">身高 (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="算 FFMI 用"
                    value={draft.heightCm}
                    onChange={(e) => updateField('heightCm', e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
                  />
                </div>
              </div>

              {/* Core Muscle-Fat Analysis */}
              <div className="elevated-panel p-3 space-y-2">
                <div className="font-semibold text-[var(--accent)]">
                  核心肌肉－脂肪分析（對照 24/7 HowBody／InBody 報告）
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    ['weightKg', '體重 Weight (kg) *', true],
                    ['skeletalMuscleMassKg', '骨骼肌／肌肉量 (kg)', false],
                    ['bodyFatMassKg', '體脂肪重／脂肪量 (kg)', false],
                    ['bodyFatPct', '體脂率 PBF (%)', false],
                    ['inbodyScore', '身體得分／InBody分數', false],
                    ['visceralFatLevel', '內臟脂肪等級／指數', false],
                    ['bmrKcal', '基礎代謝 BMR (kcal)', false],
                    ['bmi', 'BMI', false],
                    ['whr', '腰臀比 WHR', false],
                    ['ecwRatio', 'ECW/TBW 水分比', false],
                    ['totalBodyWaterKg', '身體總水分 TBW (kg)', false],
                    ['proteinKg', '蛋白質 (kg)', false],
                  ].map(([key, label, req]) => (
                    <div key={String(key)}>
                      <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                        {String(label)}
                      </label>
                      <input
                        type="number"
                        step="0.001"
                        required={Boolean(req)}
                        value={draft[key as keyof InBodyDraft]}
                        onChange={(e) =>
                          updateField(key as keyof InBodyDraft, e.target.value)
                        }
                        className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 font-mono-num"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Segmental Lean */}
              <div className="elevated-panel p-3 space-y-2">
                <div className="font-semibold text-[var(--info)]">
                  部位別肌肉分析 Segmental Lean (kg · 選填，自動算左右對稱)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    ['segLeanLeftArmKg', '左上肢／左臂 (kg)'],
                    ['segLeanRightArmKg', '右上肢／右臂 (kg)'],
                    ['segLeanTrunkKg', '軀幹 (kg)'],
                    ['segLeanLeftLegKg', '左下肢／左腿 (kg)'],
                    ['segLeanRightLegKg', '右下肢／右腿 (kg)'],
                  ].map(([key, label]) => (
                    <div key={String(key)}>
                      <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                        {String(label)}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={draft[key as keyof InBodyDraft]}
                        onChange={(e) =>
                          updateField(key as keyof InBodyDraft, e.target.value)
                        }
                        className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1.5 font-mono-num"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* HowBody 3D Circumferences */}
              <div className="elevated-panel p-3 space-y-2">
                <div className="font-semibold text-[var(--ok)]">
                  HowBody 3D 身體圍度測量 (cm · 選填)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    ['chestCm', '胸圍 (cm)'],
                    ['waistCm', '腰圍 (cm)'],
                    ['armCm', '臂圍 (cm)'],
                    ['thighCm', '腿圍 (cm)'],
                  ].map(([key, label]) => (
                    <div key={String(key)}>
                      <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                        {String(label)}
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={draft[key as keyof InBodyDraft]}
                        onChange={(e) =>
                          updateField(key as keyof InBodyDraft, e.target.value)
                        }
                        className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1.5 font-mono-num"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  備註（例：空腹晨測、24/7 分店、HowBody 掃描）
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
              取消
            </button>
            <button
              type="submit"
              form="inbody-manual-form"
              className="px-5 py-2 rounded-xl btn-accent text-xs font-bold"
            >
              儲存體組成紀錄
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
