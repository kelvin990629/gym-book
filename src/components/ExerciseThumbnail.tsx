import React, { useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { getFreeDbImageUrls } from '../data/exercises';
import { getExerciseTitle, useLanguage } from '../i18n';
import { Exercise } from '../types';
import { ExerciseFormSvg } from './ExerciseFormSvg';

interface ExerciseThumbnailProps {
  exercise: Exercise;
  size?: 'card' | 'sm';
  autoAnimate?: boolean;
}

export const ExerciseThumbnail: React.FC<ExerciseThumbnailProps> = ({
  exercise,
  size = 'card',
  autoAnimate = false,
}) => {
  const { lang, bi } = useLanguage();
  const title = getExerciseTitle(exercise, lang);
  const photos = getFreeDbImageUrls(exercise.freeDbId);
  const [frameIdx, setFrameIdx] = useState<0 | 1>(0);
  const [hovered, setHovered] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
    setFrameIdx(0);
  }, [exercise.id, exercise.freeDbId]);

  useEffect(() => {
    if (size !== 'card' || !photos || imgError) return;
    if (!autoAnimate && !hovered) return;
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev === 0 ? 1 : 0));
    }, 850);
    return () => window.clearInterval(id);
  }, [size, photos, imgError, autoAnimate, hovered]);

  if (size === 'sm') {
    return (
      <div className="w-14 h-14 rounded-lg overflow-hidden border border-[var(--border-subtle)] bg-[#0D1117] shrink-0 flex items-center justify-center">
        {photos && !imgError ? (
          <img
            src={photos[0]}
            alt={title}
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center bg-[#0D1117]"
          />
        ) : (
          <ExerciseFormSvg
            pattern={exercise.movementPattern}
            nameZh={title}
            compact
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-32 sm:h-36 rounded-lg overflow-hidden border border-[var(--border-subtle)] bg-[#0D1117]"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        if (!autoAnimate) setFrameIdx(0);
      }}
    >
      {photos && !imgError ? (
        <>
          <img
            src={photos[frameIdx]}
            alt={`${title} ${bi('預覽', 'preview')} ${
              frameIdx === 0 ? bi('起點', 'Start') : bi('終點', 'Peak')
            }`}
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            className="w-full h-full object-contain bg-[#0D1117] transition-opacity duration-150"
          />
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setFrameIdx((prev) => (prev === 0 ? 1 : 0));
            }}
            className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-black/75 hover:bg-black/90 text-white text-[10px] font-medium inline-flex items-center gap-1 backdrop-blur-sm"
            title={bi('切換起點／終點姿勢', 'Toggle Start / Peak position')}
          >
            <RotateCw className="w-2.5 h-2.5" />
            <span>{frameIdx === 0 ? bi('起點', 'Start') : bi('終點', 'Peak')}</span>
          </button>
        </>
      ) : (
        <ExerciseFormSvg
          pattern={exercise.movementPattern}
          nameZh={title}
          compact
        />
      )}
    </div>
  );
};
