import { AppLanguage, BodyStatEntry } from '../types';
import { parseInBodyMultiPageTexts } from './inbody';

export type OcrLangMode = 'zh_en' | 'en';

export interface OcrProgressUpdate {
  phase: 'loading' | 'scanning';
  imageIndex: number;
  totalImages: number;
  progress: number;
}

export interface OfflineOcrResult {
  parsed: Partial<BodyStatEntry>;
  rawTexts: string[];
  combinedText: string;
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode image for OCR'));
    };
    img.src = url;
  });
}

/**
 * Scales screenshot/photo to an OCR-friendly resolution (1400..2000px width)
 * and normalizes dark-mode 24/7 HowBody screenshots by inverting dark backgrounds.
 */
async function preprocessImageForOcr(file: File): Promise<Blob> {
  try {
    let sourceWidth = 0;
    let sourceHeight = 0;
    let drawSource: CanvasImageSource | null = null;
    let bitmapToClose: ImageBitmap | null = null;

    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(file);
      sourceWidth = bitmap.width;
      sourceHeight = bitmap.height;
      drawSource = bitmap;
      bitmapToClose = bitmap;
    } else {
      const img = await loadHtmlImage(file);
      sourceWidth = img.naturalWidth || img.width;
      sourceHeight = img.naturalHeight || img.height;
      drawSource = img;
    }

    if (!drawSource || sourceWidth <= 0 || sourceHeight <= 0 || typeof document === 'undefined') {
      bitmapToClose?.close();
      return file;
    }

    let targetWidth = sourceWidth;
    if (targetWidth < 1400) {
      targetWidth = Math.min(1800, sourceWidth * 2);
    } else if (targetWidth > 2000) {
      targetWidth = 2000;
    }
    const scale = targetWidth / sourceWidth;
    const targetHeight = Math.max(1, Math.round(sourceHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(targetWidth);
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      bitmapToClose?.close();
      return file;
    }

    ctx.drawImage(drawSource, 0, 0, canvas.width, canvas.height);
    bitmapToClose?.close();

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Sample average luminance across every 4th pixel to detect dark mode UI
    let lumSum = 0;
    let samples = 0;
    for (let i = 0; i < data.length; i += 16) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      lumSum += lum;
      samples++;
    }
    const isDarkTheme = samples > 0 && lumSum / samples < 120;

    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const base = isDarkTheme ? 255 - gray : gray;
      // Mild contrast boost centered around midpoint
      const boosted = Math.max(0, Math.min(255, (base - 128) * 1.25 + 128));
      data[i] = boosted;
      data[i + 1] = boosted;
      data[i + 2] = boosted;
      data[i + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png')
    );
    return blob ?? file;
  } catch {
    return file;
  }
}

export async function extractInBodyFromImagesOffline(
  files: File[],
  ocrLangMode: OcrLangMode,
  lang: AppLanguage = 'zh-TW',
  onProgress?: (update: OcrProgressUpdate) => void
): Promise<OfflineOcrResult> {
  const isEn = lang === 'en';
  if (files.length === 0) {
    throw new Error(
      isEn
        ? 'Please select at least 1 screenshot or photo first.'
        : '請先選取至少 1 張截圖或照片。'
    );
  }

  const { createWorker } = await import('tesseract.js');
  const langs = ocrLangMode === 'zh_en' ? ['chi_tra', 'eng'] : ['eng'];

  let currentPhase: 'loading' | 'scanning' = 'loading';
  let currentIndex = 1;
  let lastWorkerErr = '';

  const initWorker = async () => {
    const worker = await createWorker(langs, 1, {
      logger: (msg) => {
        const pct = typeof msg.progress === 'number' ? Math.max(0, Math.min(1, msg.progress)) : 0;
        const status = (msg.status ?? '').toLowerCase();
        const phase: 'loading' | 'scanning' =
          status.includes('recognizing') ? 'scanning' : currentPhase;
        onProgress?.({
          phase,
          imageIndex: currentIndex,
          totalImages: files.length,
          progress: pct,
        });
      },
      errorHandler: (err) => {
        lastWorkerErr = err instanceof Error ? err.message : String(err ?? '');
      },
    });
    return worker;
  };

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  let worker: Awaited<ReturnType<typeof createWorker>> | null = null;

  try {
    onProgress?.({
      phase: 'loading',
      imageIndex: 1,
      totalImages: files.length,
      progress: 0.05,
    });

    worker = await Promise.race([
      initWorker(),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(
            new Error(
              isEn
                ? 'Timed out downloading offline OCR language data (60s). Please check your connection for first-time setup or use Live Text Paste (works 100% offline).'
                : '離線辨識語言包首次載入逾時（60 秒），請確認連線後重試，或改用完全免網路的「逐頁原況文字貼上」。'
            )
          );
        }, 60000);
      }),
    ]);

    if (timeoutId) clearTimeout(timeoutId);

    const rawTexts: string[] = [];
    for (let i = 0; i < files.length; i++) {
      currentPhase = 'scanning';
      currentIndex = i + 1;
      onProgress?.({
        phase: 'scanning',
        imageIndex: i + 1,
        totalImages: files.length,
        progress: 0,
      });

      const preparedBlob = await preprocessImageForOcr(files[i]);
      const result = await worker.recognize(preparedBlob);
      rawTexts.push(result.data.text ?? '');
    }

    const parsed = parseInBodyMultiPageTexts(rawTexts);
    return {
      parsed,
      rawTexts,
      combinedText: rawTexts
        .map((t, i) => `--- Page ${i + 1} ---\n${t.trim()}`)
        .join('\n\n'),
    };
  } catch (err) {
    if (err instanceof Error && (err.message.includes('逾時') || err.message.includes('Timed out'))) {
      throw err;
    }
    const detail = err instanceof Error ? err.message : lastWorkerErr || String(err);
    throw new Error(
      isEn
        ? `Offline photo OCR could not complete (${detail}). Try switching OCR language or use Live Text Paste.`
        : `離線圖片辨識失敗（${detail}）。建議切換辨識語言或改用「逐頁原況文字貼上」。`
    );
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    if (worker) {
      try {
        await worker.terminate();
      } catch {
        // Ignore terminate error
      }
    }
  }
}
