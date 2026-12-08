import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { POSTURE_ISSUE_LABELS } from '../data/postureGuides';
import { db } from '../db/database';
import {
  extractWorkoutFromVideoWithGemini,
  fetchYoutubeMetadata,
  formatTimestamp,
  matchBuiltInExercise,
  normalizeVideoUrl,
  parseTimestampToSeconds,
  parseVideoWorkoutText,
} from '../engine/videoExtractor';
import {
  Exercise,
  PostureIssueId,
  UserProfile,
  VideoWorkout,
  VideoWorkoutExercise,
} from '../types';
import { NumericCellInput } from './NumericCellInput';

interface VideoImportModalProps {
  initial?: VideoWorkout;
  allExercises: Exercise[];
  allExercisesMap: Record<string, Exercise>;
  profile: UserProfile;
  onSaved: (workout: VideoWorkout) => void;
  onClose: () => void;
}

const SAMPLE_CHAPTER_TEXT = `00:25 貓牛式胸椎流動 Cat-Cow Stretch 2x10下
01:15 門框胸大肌伸展 Doorway Chest Stretch 2x40秒
02:20 靠牆天使滑動 Wall Angels 3x12下
03:45 俯臥 Y-T-W 飛鳥 Prone YTW Raises 啞鈴 1kg 3x10下
05:10 仰臥臀橋 Glute Bridge 3x15下
06:40 死蟲式核心穩定 Dead Bug 3x12下`;

const ALL_POSTURE_TAGS: PostureIssueId[] = [
  'rounded_shoulders',
  'forward_head',
  'anterior_pelvic_tilt',
  'pelvic_asymmetry',
];

export const VideoImportModal: React.FC<VideoImportModalProps> = ({
  initial,
  allExercises,
  allExercisesMap,
  profile,
  onSaved,
  onClose,
}) => {
  const [videoUrl, setVideoUrl] = useState(initial?.videoUrl ?? '');
  const [youtubeId, setYoutubeId] = useState<string | null>(
    initial?.youtubeId ?? null
  );
  const [title, setTitle] = useState(initial?.title ?? '');
  const [channelName, setChannelName] = useState(initial?.channelName ?? '');
  const [postureTags, setPostureTags] = useState<PostureIssueId[]>(
    initial?.postureTags ?? ['rounded_shoulders']
  );
  const [exercises, setExercises] = useState<VideoWorkoutExercise[]>(
    initial?.exercises ?? []
  );

  const [extractMode, setExtractMode] = useState<'paste' | 'ai'>('paste');
  const [rawChapters, setRawChapters] = useState('');
  const [geminiKeyDraft, setGeminiKeyDraft] = useState(
    profile.geminiApiKey ?? ''
  );
  const [saveGeminiKey, setSaveGeminiKey] = useState(true);
  const [isLoadingMeta, setIsLoadingMeta] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [thumbError, setThumbError] = useState(false);

  // Auto-detect YouTube ID & fetch oEmbed title on URL change
  useEffect(() => {
    const trimmed = videoUrl.trim();
    if (!trimmed) {
      setYoutubeId(null);
      return;
    }
    const norm = normalizeVideoUrl(trimmed);
    setYoutubeId(norm.youtubeId);
    setThumbError(false);

    if (norm.youtubeId && (!title.trim() || !initial)) {
      let cancelled = false;
      setIsLoadingMeta(true);
      void fetchYoutubeMetadata(norm.youtubeId).then((meta) => {
        if (cancelled) return;
        setIsLoadingMeta(false);
        if (meta?.title && !title.trim()) setTitle(meta.title);
        if (meta?.authorName && !channelName.trim()) {
          setChannelName(meta.authorName);
        }
      });
      return () => {
        cancelled = true;
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoUrl]);

  const togglePostureTag = (tag: PostureIssueId) => {
    setPostureTags((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
    );
  };

  const handleParsePaste = () => {
    setFeedback(null);
    const parsed = parseVideoWorkoutText(rawChapters, allExercises);
    if (parsed.length === 0) {
      setFeedback({
        type: 'err',
        text: '未能從文字中辨識出動作，請每行輸入一個動作名稱（例如「01:15 靠牆天使 3x12下」）。',
      });
      return;
    }
    setExercises(parsed);
    const matchedCount = parsed.filter((e) => e.matchedExerciseId).length;
    setFeedback({
      type: 'ok',
      text: `成功擷取 ${parsed.length} 個動作（其中 ${matchedCount} 個已自動配對 GymBook 姿勢詳解與圖庫）！可在下方直接微調細節。`,
    });
  };

  const handleAiExtract = async () => {
    setFeedback(null);
    setIsExtracting(true);
    try {
      const res = await extractWorkoutFromVideoWithGemini(
        videoUrl,
        geminiKeyDraft,
        allExercises
      );
      if (saveGeminiKey && geminiKeyDraft.trim()) {
        await db.profile.update('default', {
          geminiApiKey: geminiKeyDraft.trim(),
          updatedAt: Date.now(),
        });
      }
      if (res.title && !title.trim()) setTitle(res.title);
      if (res.postureTags.length > 0) setPostureTags(res.postureTags);
      if (res.exercises.length === 0) {
        setFeedback({
          type: 'err',
          text: 'AI 未能在影片內偵測到明確動作清單，建議改貼影片簡介時間軸文字。',
        });
      } else {
        setExercises(res.exercises);
        setFeedback({
          type: 'ok',
          text: `AI 成功看片整理出 ${res.exercises.length} 個跟練動作與負重建議！`,
        });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsExtracting(false);
    }
  };

  const handleAddBlankExercise = () => {
    const now = Date.now();
    setExercises((prev) => [
      ...prev,
      {
        id: `vwe_manual_${now}_${Math.random().toString(36).slice(2, 5)}`,
        nameZh: '',
        trackingMode: 'reps',
        sets: 3,
        targetReps: 12,
        equipment: 'bodyweight',
        weightProgressionTipZh:
          '純徒手可標準做完後，即可加上 1–3kg 啞鈴或空槓進階。',
      },
    ]);
  };

  const handlePatchExercise = (
    id: string,
    patch: Partial<VideoWorkoutExercise>
  ) => {
    setExercises((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item, ...patch };
        if (patch.nameZh !== undefined) {
          const matched = matchBuiltInExercise(patch.nameZh, allExercises);
          next.matchedExerciseId = matched?.id;
          next.nameEn = matched?.nameEn ?? next.nameEn;
        }
        return next;
      })
    );
  };

  const handleSaveWorkout = async () => {
    setFeedback(null);
    const cleanExercises = exercises.filter((e) => e.nameZh.trim().length > 0);
    if (cleanExercises.length === 0) {
      setFeedback({
        type: 'err',
        text: '請至少擷取或手動加入 1 個訓練動作後再儲存。',
      });
      return;
    }

    const norm = normalizeVideoUrl(videoUrl);
    if (!norm.url) {
      setFeedback({
        type: 'err',
        text: '請輸入線上教學／跟練影片網址（YouTube、Shorts、B站或其他影片連結）。',
      });
      return;
    }

    const now = Date.now();
    const record: VideoWorkout = {
      id: initial?.id ?? `vw_${now}`,
      title:
        title.trim() ||
        `線上影片跟練課表（${cleanExercises.length} 個動作）`,
      channelName: channelName.trim() || undefined,
      videoUrl: norm.url,
      youtubeId: norm.youtubeId ?? undefined,
      postureTags,
      exercises: cleanExercises.map((e) => ({
        ...e,
        nameZh: e.nameZh.trim(),
      })),
      createdAt: initial?.createdAt ?? now,
      updatedAt: now,
    };

    await db.videoWorkouts.put(record);
    onSaved(record);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="surface-card w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 bg-[var(--bg-surface)]">
          <div className="flex items-center gap-2">
            <Video className="w-5 h-5 text-[var(--accent)]" />
            <h2 className="font-bold text-base sm:text-lg">
              {initial ? '編輯影片跟練課表' : '匯入線上訓練影片並擷取動作'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            aria-label="關閉"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          {/* Step 1: Video URL + Metadata */}
          <div className="elevated-panel p-3.5 space-y-3">
            <div className="font-bold text-sm flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-[var(--accent)]" />
              <span>1. 貼上跟練影片連結</span>
            </div>

            <div className="space-y-2">
              <input
                type="url"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="貼上 YouTube / Shorts / 其他健身影片連結（例：https://www.youtube.com/watch?v=...）"
                className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2.5 text-xs focus:outline-none focus:border-[var(--accent)]"
              />

              {youtubeId && !thumbError && (
                <div className="flex items-center gap-3 p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  <img
                    src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
                    alt="YouTube 縮圖預覽"
                    onError={() => setThumbError(true)}
                    className="w-24 h-14 rounded-lg object-cover bg-[#0D1117] shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-[11px] text-[var(--ok)] font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>已識別 YouTube 影片 · 跟練時可直接同步內嵌播放</span>
                    </div>
                    {isLoadingMeta ? (
                      <div className="text-[11px] text-[var(--text-muted)]">
                        正在自動抓取影片標題...
                      </div>
                    ) : (
                      channelName && (
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          頻道：{channelName}
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                    課表名稱（可自訂）
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="例：10分鐘圓肩開背居家矯正"
                    className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                    適合改善體態（可複選）
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_POSTURE_TAGS.map((tag) => {
                      const active = postureTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => togglePostureTag(tag)}
                          className={`px-2 py-1 rounded-lg border text-[11px] font-medium transition ${
                            active
                              ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {POSTURE_ISSUE_LABELS[tag]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: 2 Extraction Tracks */}
          <div className="elevated-panel p-3.5 space-y-3">
            <div className="font-bold text-sm">2. 擷取影片動作清單（免手動重打）</div>

            <div className="flex gap-1.5 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setExtractMode('paste')}
                className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                  extractMode === 'paste'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>免金鑰：貼上簡介／時間軸</span>
              </button>
              <button
                type="button"
                onClick={() => setExtractMode('ai')}
                className={`flex-1 py-2 px-2.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                  extractMode === 'ai'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI 看片自動擷取（Gemini）</span>
              </button>
            </div>

            {extractMode === 'paste' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                  <span>
                    複製 YouTube 簡介／留言區的章節時間軸或動作列表貼上（支援時間點、組數次數、秒數、啞鈴／槓鈴與重量）：
                  </span>
                  <button
                    type="button"
                    onClick={() => setRawChapters(SAMPLE_CHAPTER_TEXT)}
                    className="text-[var(--info)] hover:underline shrink-0 font-semibold"
                  >
                    填入範例格式
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={rawChapters}
                  onChange={(e) => setRawChapters(e.target.value)}
                  placeholder={SAMPLE_CHAPTER_TEXT}
                  className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 font-mono-num text-xs leading-relaxed"
                />
                <button
                  type="button"
                  onClick={handleParsePaste}
                  className="w-full py-2.5 rounded-xl btn-accent font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <ClipboardPaste className="w-4 h-4" />
                  <span>立即解析動作清單</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  貼入公開 YouTube 影片與個人 Gemini API Key，AI 會直接觀看影片整理出<strong>所有動作順序、時間點、建議秒數／組數、常見錯誤及居家啞鈴／槓鈴加負重進階法</strong>！
                </p>
                <div>
                  <label className="text-[11px] text-[var(--text-secondary)] block mb-1">
                    Gemini API Key（僅存本機瀏覽器）
                  </label>
                  <input
                    type="password"
                    value={geminiKeyDraft}
                    onChange={(e) => setGeminiKeyDraft(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 font-mono-num text-xs"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveGeminiKey}
                    onChange={(e) => setSaveGeminiKey(e.target.checked)}
                    className="rounded"
                  />
                  <span>記住金鑰於本機設定（同步供 InBody 拍照辨識使用）</span>
                </label>
                <button
                  type="button"
                  disabled={isExtracting}
                  onClick={handleAiExtract}
                  className="w-full py-2.5 rounded-xl btn-accent font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {isExtracting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>AI 正在看片整理動作清單...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>AI 自動擷取影片動作</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {feedback && (
              <div
                className={`p-2.5 rounded-xl text-xs border ${
                  feedback.type === 'ok'
                    ? 'bg-[var(--ok-soft)] border-[var(--ok)]/40 text-[var(--ok)]'
                    : 'bg-[var(--danger-soft)] border-[var(--danger)]/40 text-[var(--danger)]'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>

          {/* Step 3: Edit / Fine-tune Extracted Exercises */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm">
                3. 確認／微調跟練動作清單（{exercises.length} 項）
              </div>
              <button
                type="button"
                onClick={handleAddBlankExercise}
                className="px-2.5 py-1.5 rounded-lg btn-ghost text-xs inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>手動加動作</span>
              </button>
            </div>

            {exercises.length === 0 ? (
              <div className="elevated-panel p-5 text-center text-[var(--text-secondary)] text-xs">
                尚未產生動作清單。請在上方貼入時間軸文字點擊「立即解析」，或按右上角「手動加動作」。
              </div>
            ) : (
              <div className="space-y-2">
                {exercises.map((item, idx) => {
                  const matchedEx = item.matchedExerciseId
                    ? allExercisesMap[item.matchedExerciseId]
                    : undefined;
                  return (
                    <div
                      key={item.id}
                      className="elevated-panel p-3 space-y-2.5 border border-[var(--border-subtle)]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-[11px] text-[var(--text-muted)] shrink-0">
                          #{idx + 1}
                        </span>
                        <input
                          type="text"
                          value={item.nameZh}
                          onChange={(e) =>
                            handlePatchExercise(item.id, { nameZh: e.target.value })
                          }
                          placeholder="動作名稱（例：靠牆天使 / 仰臥臀橋）"
                          className="flex-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setExercises((prev) =>
                              prev.filter((x) => x.id !== item.id)
                            )
                          }
                          className="p-1.5 rounded-lg text-[var(--danger)] hover:bg-[var(--bg-surface)]"
                          title="刪除此動作"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {matchedEx && (
                        <div className="text-[11px] text-[var(--ok)] flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                          <span>
                            已自動連結動作百科「{matchedEx.nameZh}」（跟練時可一鍵看圖解與常見錯誤）
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
                        <div>
                          <label className="text-[10px] text-[var(--text-muted)] block mb-0.5">
                            器材階段
                          </label>
                          <select
                            value={item.equipment}
                            onChange={(e) =>
                              handlePatchExercise(item.id, {
                                equipment: e.target.value as VideoWorkoutExercise['equipment'],
                              })
                            }
                            className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1.5 text-[11px]"
                          >
                            <option value="bodyweight">徒手 Bodyweight</option>
                            <option value="dumbbell">啞鈴 Dumbbell</option>
                            <option value="barbell">槓鈴 Barbell</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] text-[var(--text-muted)] block mb-0.5">
                            計量方式
                          </label>
                          <select
                            value={item.trackingMode}
                            onChange={(e) => {
                              const mode = e.target.value as 'reps' | 'time';
                              handlePatchExercise(item.id, {
                                trackingMode: mode,
                                targetReps: mode === 'reps' ? item.targetReps ?? 12 : undefined,
                                targetDurationSec:
                                  mode === 'time' ? item.targetDurationSec ?? 45 : undefined,
                              });
                            }}
                            className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1.5 text-[11px]"
                          >
                            <option value="reps">次數 (下)</option>
                            <option value="time">計時 (秒)</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] text-[var(--text-muted)] block mb-0.5">
                            組數
                          </label>
                          <NumericCellInput
                            mode="integer"
                            value={item.sets}
                            min={1}
                            max={10}
                            onCommit={(v) =>
                              handlePatchExercise(item.id, { sets: v ?? 1 })
                            }
                            className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1.5 font-mono-num text-xs text-center"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-[var(--text-muted)] block mb-0.5">
                            {item.trackingMode === 'time' ? '目標秒數' : '目標次數'}
                          </label>
                          <NumericCellInput
                            mode="integer"
                            value={
                              item.trackingMode === 'time'
                                ? item.targetDurationSec ?? 45
                                : item.targetReps ?? 12
                            }
                            min={1}
                            max={300}
                            onCommit={(v) =>
                              handlePatchExercise(
                                item.id,
                                item.trackingMode === 'time'
                                  ? { targetDurationSec: v ?? 45 }
                                  : { targetReps: v ?? 12 }
                              )
                            }
                            className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1.5 font-mono-num text-xs text-center"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] text-[var(--text-muted)] block mb-0.5">
                            影片時間 (分:秒)
                          </label>
                          <input
                            type="text"
                            defaultValue={formatTimestamp(item.timestampSec)}
                            onBlur={(e) => {
                              const sec = parseTimestampToSeconds(e.target.value);
                              handlePatchExercise(item.id, { timestampSec: sec });
                            }}
                            placeholder="01:15"
                            className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-1.5 font-mono-num text-xs text-center"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl btn-ghost text-xs font-semibold"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSaveWorkout}
            className="flex-1 py-2.5 rounded-xl btn-accent text-sm font-bold"
          >
            儲存影片跟練課表
          </button>
        </div>
      </div>
    </div>
  );
};
