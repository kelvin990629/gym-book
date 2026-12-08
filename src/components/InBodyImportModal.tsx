import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import {
  extractInBodyFromImageWithGemini,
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
  note: string;
}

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
  };
}

export const InBodyImportModal: React.FC<InBodyImportModalProps> = ({
  profile,
  onClose,
}) => {
  const [mode, setMode] = useState<ImportMode>('text');
  const [draft, setDraft] = useState<InBodyDraft>(() => makeInitialDraft(profile));
  const [rawText, setRawText] = useState('');
  const [apiKeyDraft, setApiKeyDraft] = useState(profile.geminiApiKey ?? '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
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

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setFeedback(null);
  };

  const handleRunVision = async () => {
    if (!selectedFile) {
      setFeedback({ type: 'err', text: '請先上傳或拍照選擇 InBody 報告圖片' });
      return;
    }
    const cleanKey = apiKeyDraft.trim();
    if (!cleanKey) {
      setFeedback({
        type: 'err',
        text: '尚未輸入 Gemini API Key。若沒有 Key，也可直接切換至「原況文字貼上」免費解析！',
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
      const parsed = await extractInBodyFromImageWithGemini(selectedFile, cleanKey);
      setDraft((prev) => applyParsedToDraft(prev, parsed));
      setMode('manual');
      setFeedback({
        type: 'ok',
        text: 'AI 已成功讀取報告數據！請快速核對下方欄位後點「儲存 InBody 紀錄」。',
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

  const handleParseText = () => {
    if (!rawText.trim()) {
      setFeedback({ type: 'err', text: '請先貼上從相簿原況文字或 24/7 App 複製的文字' });
      return;
    }
    const parsed = parseInBodyRawText(rawText);
    const hitCount = Object.values(parsed).filter((v) => v !== undefined).length;
    if (hitCount <= 2) {
      setFeedback({
        type: 'err',
        text: '未能辨識出主要數值，建議貼上含「體重、骨骼肌、體脂率」等關鍵字段落，或直接手動填寫。',
      });
      return;
    }
    setDraft((prev) => applyParsedToDraft(prev, parsed));
    setMode('manual');
    setFeedback({
      type: 'ok',
      text: `已自動解析並填入 ${hitCount - 2} 項指標！請核對無誤後按下儲存。`,
    });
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
        text: `已讀取 ${parsed.length} 筆 24/7 InBody 紀錄，確認預覽後按下「批量匯入」即可！`,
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
            <h2 className="font-bold text-base">匯入 24/7 Fitness InBody 報告</h2>
            <p className="text-[11px] text-[var(--text-secondary)]">
              支援文字辨識、拍照 AI 讀表、CSV 批次匯入或對照紙本報告直接輸入
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-4 pt-3 pb-2 border-b border-[var(--border-subtle)] flex gap-1.5 overflow-x-auto">
          {(
            [
              ['text', '原況文字貼上 (免Key)', ClipboardPaste],
              ['photo', '拍照／截圖 AI 辨識', Camera],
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

          {/* Mode 1: Raw Text Paste */}
          {mode === 'text' && (
            <div className="space-y-3">
              <div className="elevated-panel p-3 text-[11px] text-[var(--text-secondary)] leading-relaxed">
                <strong>零成本最速用法：</strong>用 iPhone 相機拍下 24/7 InBody 報告或打開報告照片，長按照片上的文字「全選並拷貝」，貼到下方文字框！系統會自動過濾括號內的標準範圍 `(28.5-34.9)`，精準抽出你的實測數據。
              </div>
              <textarea
                rows={8}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={`範例貼上：\n2026.12.07  身高 175cm\n體重 74.2 kg\n骨骼肌重 34.6 kg (29.5 - 36.1)\n體脂肪重 12.2 kg\n體脂率 16.4 %\nInBody 分數 83\n內臟脂肪等級 5\n基礎代謝率 1728 kcal\nECW/TBW 0.379\n右上肢 3.35 kg  左上肢 3.31 kg  軀幹 27.0 kg  右下肢 9.24 kg  左下肢 9.18 kg`}
                className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 font-mono-num text-xs focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={handleParseText}
                className="w-full py-2.5 rounded-xl btn-accent text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                <span>智慧解析並預填表單</span>
              </button>
            </div>
          )}

          {/* Mode 2: Photo Vision */}
          {mode === 'photo' && (
            <div className="space-y-3">
              <div className="elevated-panel p-3 text-[11px] text-[var(--text-secondary)] leading-relaxed">
                上傳 24/7 InBody 紙本報告照片或 App 截圖，搭配你自己的免費 Google AI Studio Gemini API Key，直接由手機瀏覽器呼叫辨識（Key 僅存本機，絕不外傳或上傳同步）。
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
                onChange={handlePhotoSelect}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="w-full py-6 rounded-xl border-2 border-dashed border-[var(--border-strong)] hover:border-[var(--accent)] flex flex-col items-center justify-center gap-2 bg-[var(--bg-elevated)]/50"
              >
                <Camera className="w-6 h-6 text-[var(--accent)]" />
                <span className="font-semibold">
                  {selectedFile ? `已選取：${selectedFile.name}` : '點此拍照或從相簿選擇 InBody 圖片'}
                </span>
              </button>

              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="InBody 預覽"
                  className="max-h-48 mx-auto rounded-lg border border-[var(--border-subtle)] object-contain"
                />
              )}

              <button
                type="button"
                disabled={loading}
                onClick={handleRunVision}
                className="w-full py-2.5 rounded-xl btn-accent text-xs font-bold disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? 'AI 辨識中，請稍候...' : 'AI 自動辨識報告數值'}</span>
              </button>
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
                <span>選擇 InBody CSV / TSV 檔案</span>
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
                    確認批量匯入 {csvEntries.length} 筆 InBody 紀錄
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Mode 4: Structured InBody Form */}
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
                  核心肌肉－脂肪分析（對照 24/7 InBody 報告單）
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    ['weightKg', '體重 Weight (kg) *', true],
                    ['skeletalMuscleMassKg', '骨骼肌重 SMM (kg)', false],
                    ['bodyFatMassKg', '體脂肪重 BFM (kg)', false],
                    ['bodyFatPct', '體脂率 PBF (%)', false],
                    ['inbodyScore', 'InBody 評分 (/100)', false],
                    ['visceralFatLevel', '內臟脂肪等級 VFL', false],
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
                    ['segLeanLeftArmKg', '左上肢 (kg)'],
                    ['segLeanRightArmKg', '右上肢 (kg)'],
                    ['segLeanTrunkKg', '軀幹 (kg)'],
                    ['segLeanLeftLegKg', '左下肢 (kg)'],
                    ['segLeanRightLegKg', '右下肢 (kg)'],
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

              <div>
                <label className="text-[var(--text-secondary)] block mb-1">
                  備註（例：空腹晨測、24/7 分店、週期階段）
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
              儲存 InBody 紀錄
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
