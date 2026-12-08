import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Pause,
  Play,
  Video,
  XCircle,
} from 'lucide-react';
import { getFreeDbImageUrls } from '../data/exercises';
import {
  getExerciseFormContent,
  getExerciseTitle,
  getExerciseYoutubeQuery,
  useLanguage,
} from '../i18n';
import { Exercise } from '../types';
import { extractYoutubeId } from '../utils/metrics';
import { ExerciseFormSvg } from './ExerciseFormSvg';

interface ExerciseDemoVisualProps {
  exercise: Exercise;
  customYoutubeUrl?: string;
  onSaveYoutubeUrl?: (url: string) => void;
  compact?: boolean;
}

export const ExerciseDemoVisual: React.FC<ExerciseDemoVisualProps> = ({
  exercise,
  customYoutubeUrl,
  onSaveYoutubeUrl,
  compact = false,
}) => {
  const { lang, bi, exercisesEn } = useLanguage();
  const title = getExerciseTitle(exercise, lang);
  const formContent = getExerciseFormContent(exercise, lang, exercisesEn);
  const photos = getFreeDbImageUrls(exercise.freeDbId);
  const [frameIdx, setFrameIdx] = useState<0 | 1>(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [imgError, setImgError] = useState(false);
  const [ytDraft, setYtDraft] = useState(customYoutubeUrl ?? '');
  const [ytSavedNotice, setYtSavedNotice] = useState(false);

  useEffect(() => {
    setImgError(false);
    setFrameIdx(0);
    setYtDraft(customYoutubeUrl ?? '');
  }, [exercise.id, customYoutubeUrl]);

  useEffect(() => {
    if (!photos || imgError || !isPlaying) return;
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev === 0 ? 1 : 0));
    }, 1150);
    return () => window.clearInterval(id);
  }, [photos, imgError, isPlaying]);

  const ytId = extractYoutubeId(customYoutubeUrl ?? '');
  const zhSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    exercise.youtubeQueryZh
  )}`;
  const enSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    getExerciseYoutubeQuery(exercise, 'en')
  )}`;

  const handleSaveYt = () => {
    if (!onSaveYoutubeUrl) return;
    onSaveYoutubeUrl(ytDraft.trim());
    setYtSavedNotice(true);
    window.setTimeout(() => setYtSavedNotice(false), 1800);
  };

  return (
    <div className="space-y-4">
      {/* Layer 1: Start / Peak photo loop (with graceful offline SVG fallback) */}
      <div className="elevated-panel p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            {bi(
              '動作起點／頂峰示範（離線自動快取）',
              'Start / Peak Position Preview (Cached Offline)'
            )}
          </span>
          {photos && !imgError && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFrameIdx(0)}
                className={`px-2 py-0.5 text-[11px] rounded font-medium ${
                  frameIdx === 0
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {bi('起點', 'Start')}
              </button>
              <button
                type="button"
                onClick={() => setFrameIdx(1)}
                className={`px-2 py-0.5 text-[11px] rounded font-medium ${
                  frameIdx === 1
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {bi('終點', 'Peak')}
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="p-1 rounded bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                aria-label={
                  isPlaying ? bi('暫停循環', 'Pause loop') : bi('播放循環', 'Play loop')
                }
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>

        <div className={`w-full overflow-hidden rounded-lg ${compact ? 'h-44' : 'h-56'} bg-[#0D1117]`}>
          {photos && !imgError ? (
            <div className="relative w-full h-full flex items-center justify-center">
              <img
                src={photos[frameIdx]}
                alt={`${title} ${bi('示範圖', 'demo')} ${frameIdx + 1}`}
                onError={() => setImgError(true)}
                className="w-full h-full object-contain bg-[#0D1117]"
                loading="lazy"
              />
              <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/75 text-white text-[11px] font-mono-num">
                {frameIdx === 0
                  ? bi('1 / 2 起始位', '1 / 2 Start')
                  : bi('2 / 2 終點位', '2 / 2 Peak')}
              </span>
            </div>
          ) : (
            <ExerciseFormSvg pattern={exercise.movementPattern} nameZh={title} />
          )}
        </div>
      </div>

      {/* Layer 2: Structured Correct Form vs Common Errors Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Correct Form */}
        <div className="rounded-xl border border-[var(--ok)]/35 bg-[var(--ok-soft)] p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-[var(--ok)] font-semibold text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{bi('正確姿勢要領與呼吸', 'Proper Form & Breathing')}</span>
          </div>

          <div className="space-y-1.5 text-xs text-[var(--text-primary)] leading-relaxed">
            <p className="font-semibold text-[var(--text-secondary)]">
              {bi('1. 起勢設定', '1. Setup')}
            </p>
            <ul className="list-disc pl-4 space-y-1">
              {formContent.setup.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>

            <p className="font-semibold text-[var(--text-secondary)] pt-1">
              {bi('2. 執行軌跡', '2. Execution')}
            </p>
            <ul className="list-disc pl-4 space-y-1">
              {formContent.execution.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>

            <div className="pt-1.5 border-t border-[var(--ok)]/20 space-y-1">
              <p>
                <span className="font-semibold text-[var(--ok)]">
                  {bi('呼吸：', 'Breathing: ')}
                </span>
                {formContent.breathing}
              </p>
              <p>
                <span className="font-semibold text-[var(--ok)]">
                  {bi('口訣：', 'Key Cue: ')}
                </span>
                {formContent.cue}
              </p>
            </div>
          </div>
        </div>

        {/* Common Errors */}
        <div className="rounded-xl border border-[var(--danger)]/35 bg-[var(--danger-soft)] p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-[var(--danger)] font-semibold text-sm">
            <XCircle className="w-4 h-4 shrink-0" />
            <span>{bi('常見錯誤與修正對策', 'Common Mistakes & Fixes')}</span>
          </div>

          <div className="space-y-2.5">
            {formContent.commonErrors.map((err, idx) => (
              <div
                key={idx}
                className="rounded-lg bg-[var(--bg-surface)]/90 border border-[var(--border-subtle)] p-2.5 text-xs space-y-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-[var(--danger)]">
                    ❌ {err.mistake}
                  </span>
                  <span
                    className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium ${
                      err.riskLevel === 'high'
                        ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                        : err.riskLevel === 'medium'
                        ? 'bg-[var(--warn-soft)] text-[var(--warn)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {err.riskLevel === 'high'
                      ? bi('高受傷風險', 'High Injury Risk')
                      : err.riskLevel === 'medium'
                      ? bi('中度注意', 'Moderate Risk')
                      : bi('效率流失', 'Efficiency Loss')}
                  </span>
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  <AlertTriangle className="w-3 h-3 inline mr-1 text-[var(--warn)]" />
                  {err.whyBad}
                </p>
                <p className="text-[var(--ok)] leading-relaxed font-medium">
                  ✅ {bi('修正：', 'Fix: ')}
                  {err.fix}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Layer 3: Real Video Tutorial / Custom YouTube Embed */}
      {!compact && (
        <div className="elevated-panel p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Video className="w-4 h-4 text-[var(--accent)]" />
              <span>
                {bi('真人姿勢教學與錯誤拆解影片', 'Video Tutorials & Form Breakdown')}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {lang === 'zh-TW' && (
                <a
                  href={zhSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium btn-ghost"
                >
                  <span>YouTube 搜中文教學</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              <a
                href={enSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium btn-ghost"
              >
                <span>{bi('英文原名精準搜', 'Search YouTube Form Tutorial')}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {ytId && (
            <div className="aspect-video w-full rounded-lg overflow-hidden border border-[var(--border-subtle)] bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${ytId}`}
                title={`${title} ${bi('教學影片', 'Form Tutorial')}`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

          {onSaveYoutubeUrl && (
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={ytDraft}
                onChange={(e) => setYtDraft(e.target.value)}
                placeholder={bi(
                  '貼上你收藏的 YouTube / Shorts 教學連結即可永久內嵌於此...',
                  'Paste a YouTube / Shorts URL to pin a custom video tutorial here...'
                )}
                className="flex-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={handleSaveYt}
                className="px-3.5 py-2 rounded-lg text-xs btn-accent shrink-0"
              >
                {ytSavedNotice
                  ? bi('已綁定影片 ✓', 'Pinned ✓')
                  : bi('綁定影片', 'Pin Video')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
