import React from 'react';
import { getSubMuscleName, SUB_MUSCLES } from '../data/muscles';
import { useLanguage } from '../i18n';
import { SubMuscleId } from '../types';

export type MuscleMapMode = 'filter' | 'highlight' | 'heatmap';

interface MuscleMapSvgProps {
  mode: MuscleMapMode;
  selectedMuscle?: SubMuscleId | null;
  primaryMuscles?: SubMuscleId[];
  secondaryMuscles?: SubMuscleId[];
  heatmapColors?: Partial<Record<SubMuscleId, string>>;
  heatmapLabels?: Partial<Record<SubMuscleId, string>>;
  onSelectMuscle?: (id: SubMuscleId) => void;
  compact?: boolean;
}

interface MusclePathDef {
  id: SubMuscleId;
  d: string;
}

const FRONT_PATHS: MusclePathDef[] = [
  // Upper Traps (front collar shoulders)
  {
    id: 'upper_traps',
    d: 'M86,62 L106,54 L106,66 L80,74 Z M154,62 L134,54 L134,66 L160,74 Z',
  },
  // Front Delts
  {
    id: 'front_delts',
    d: 'M72,74 Q82,66 90,78 L86,100 Q72,96 68,84 Z M168,74 Q158,66 150,78 L154,100 Q168,96 172,84 Z',
  },
  // Side Delts (outer cap front view)
  {
    id: 'side_delts',
    d: 'M62,78 Q68,70 73,77 L70,104 Q60,100 62,78 Z M178,78 Q172,70 167,77 L170,104 Q180,100 178,78 Z',
  },
  // Upper Chest
  {
    id: 'upper_chest',
    d: 'M90,76 L118,74 L118,89 L89,91 Z M150,76 L122,74 L122,89 L151,91 Z',
  },
  // Mid Chest
  {
    id: 'mid_chest',
    d: 'M89,92 L118,91 L118,108 L88,107 Z M151,92 L122,91 L122,108 L152,107 Z',
  },
  // Lower Chest
  {
    id: 'lower_chest',
    d: 'M88,109 L118,110 L116,120 Q98,121 89,115 Z M152,109 L122,110 L124,120 Q142,121 151,115 Z',
  },
  // Biceps Long Head (outer)
  {
    id: 'biceps_long',
    d: 'M60,106 L69,106 L67,140 L57,138 Z M180,106 L171,106 L173,140 L183,138 Z',
  },
  // Biceps Short Head (inner)
  {
    id: 'biceps_short',
    d: 'M70,106 L79,106 L76,140 L68,140 Z M170,106 L161,106 L164,140 L172,140 Z',
  },
  // Brachialis (lower outer arm pinch)
  {
    id: 'brachialis',
    d: 'M56,141 L66,141 L64,154 L54,152 Z M184,141 L174,141 L176,154 L186,152 Z',
  },
  // Forearms
  {
    id: 'forearms',
    d: 'M53,155 L69,155 L61,196 L46,193 Z M187,155 L171,155 L179,196 L194,193 Z',
  },
  // Abs (Rectus Abdominis)
  {
    id: 'abs',
    d: 'M105,123 L135,123 L133,192 L107,192 Z',
  },
  // Obliques
  {
    id: 'obliques',
    d: 'M89,122 L103,125 L104,186 L91,178 Z M151,122 L137,125 L136,186 L149,178 Z',
  },
  // Transverse Core (deep belt band highlight across lower core)
  {
    id: 'transverse_core',
    d: 'M98,194 L142,194 L139,207 L101,207 Z',
  },
  // Hip / Glutes Med (outer upper hip front-side visible)
  {
    id: 'glutes_med',
    d: 'M82,198 Q90,192 94,206 L87,225 Q79,215 82,198 Z M158,198 Q150,192 146,206 L153,225 Q161,215 158,198 Z',
  },
  // Adductors (inner thigh)
  {
    id: 'adductors',
    d: 'M101,214 L117,218 L113,278 L103,275 Z M139,214 L123,218 L127,278 L137,275 Z',
  },
  // Quads
  {
    id: 'quads',
    d: 'M84,225 L101,214 L102,292 L85,294 Q80,260 84,225 Z M156,225 L139,214 L138,292 L155,294 Q160,260 156,225 Z',
  },
  // Calves (Gastroc visible front inner/outer)
  {
    id: 'calves_gastroc',
    d: 'M85,314 L103,314 L98,370 L86,368 Z M155,314 L137,314 L142,370 L154,368 Z',
  },
];

const BACK_PATHS: MusclePathDef[] = [
  // Upper Traps
  {
    id: 'upper_traps',
    d: 'M105,52 L135,52 L144,74 L120,82 L96,74 Z',
  },
  // Rear Delts
  {
    id: 'rear_delts',
    d: 'M69,75 Q80,68 92,76 L88,100 Q72,98 67,85 Z M171,75 Q160,68 148,76 L152,100 Q168,98 173,85 Z',
  },
  // Rotator Cuff (deep shoulder blade region)
  {
    id: 'rotator_cuff',
    d: 'M86,86 L98,84 L95,104 L84,101 Z M154,86 L142,84 L145,104 L156,101 Z',
  },
  // Upper Back (Mid/Low Traps & Rhomboids)
  {
    id: 'upper_back',
    d: 'M98,82 L120,84 L142,82 L136,125 L120,136 L104,125 Z',
  },
  // Lats
  {
    id: 'lats',
    d: 'M83,104 L103,115 L106,158 L89,148 Q80,126 83,104 Z M157,104 L137,115 L134,158 L151,148 Q160,126 157,104 Z',
  },
  // Lower Back (Erectors)
  {
    id: 'lower_back',
    d: 'M105,138 L135,138 L134,192 L106,192 Z',
  },
  // Triceps Long Head
  {
    id: 'triceps_long',
    d: 'M68,105 L78,106 L76,144 L67,144 Z M172,105 L162,106 L164,144 L173,144 Z',
  },
  // Triceps Lateral & Medial
  {
    id: 'triceps_lateral_medial',
    d: 'M57,108 L67,105 L66,146 L56,144 Z M183,108 L173,105 L174,146 L184,144 Z',
  },
  // Forearms
  {
    id: 'forearms',
    d: 'M53,152 L70,152 L61,196 L46,193 Z M187,152 L170,152 L179,196 L194,193 Z',
  },
  // Glutes Med (upper outer shelf)
  {
    id: 'glutes_med',
    d: 'M86,194 Q102,188 115,196 L96,210 L82,206 Z M154,194 Q138,188 125,196 L144,210 L158,206 Z',
  },
  // Glutes Max
  {
    id: 'glutes_max',
    d: 'M83,207 L118,204 L118,238 Q92,240 83,225 Z M157,207 L122,204 L122,238 Q148,240 157,225 Z',
  },
  // Hamstrings
  {
    id: 'hamstrings',
    d: 'M84,240 L116,240 L112,298 L87,298 Z M156,240 L124,240 L128,298 L153,298 Z',
  },
  // Calves Gastroc
  {
    id: 'calves_gastroc',
    d: 'M86,310 L107,310 L104,348 L88,346 Z M154,310 L133,310 L136,348 L152,346 Z',
  },
  // Calves Soleus
  {
    id: 'calves_soleus',
    d: 'M88,348 L104,349 L99,378 L89,376 Z M152,348 L136,349 L141,378 L151,376 Z',
  },
];

export const MuscleMapSvg: React.FC<MuscleMapSvgProps> = ({
  mode,
  selectedMuscle,
  primaryMuscles = [],
  secondaryMuscles = [],
  heatmapColors = {},
  heatmapLabels = {},
  onSelectMuscle,
  compact = false,
}) => {
  const { lang, bi } = useLanguage();
  const [hovered, setHovered] = React.useState<SubMuscleId | null>(null);

  const getFill = (id: SubMuscleId): { fill: string; opacity: number; stroke: string } => {
    const isHover = hovered === id;

    if (mode === 'filter') {
      if (selectedMuscle === id) {
        return { fill: '#F59E0B', opacity: 0.95, stroke: '#FBBF24' };
      }
      if (isHover) {
        return { fill: '#F59E0B', opacity: 0.55, stroke: '#F59E0B' };
      }
      return { fill: 'var(--svg-body-base)', opacity: 1, stroke: 'var(--svg-body-stroke)' };
    }

    if (mode === 'highlight') {
      if (primaryMuscles.includes(id)) {
        return { fill: '#F59E0B', opacity: 0.95, stroke: '#FCD34D' };
      }
      if (secondaryMuscles.includes(id)) {
        return { fill: '#38BDF8', opacity: 0.58, stroke: '#7DD3FC' };
      }
      return { fill: 'var(--svg-body-base)', opacity: 0.72, stroke: 'var(--svg-body-stroke)' };
    }

    // heatmap
    const customColor = heatmapColors[id];
    if (customColor) {
      return {
        fill: customColor,
        opacity: isHover || selectedMuscle === id ? 1 : 0.85,
        stroke: selectedMuscle === id ? '#F4F6F8' : 'var(--svg-body-stroke)',
      };
    }
    return {
      fill: 'var(--svg-body-base)',
      opacity: isHover ? 0.9 : 0.7,
      stroke: 'var(--svg-body-stroke)',
    };
  };

  const renderBodySilhouette = (isBack: boolean) => (
    <g opacity={0.35} fill="var(--bg-elevated)" stroke="var(--svg-body-stroke)" strokeWidth="1.2">
      {/* Head & neck */}
      <ellipse cx="120" cy="27" rx="16" ry="20" />
      <rect x="111" y="45" width="18" height="14" rx="4" />
      {/* Torso frame */}
      <path d="M84,65 L156,65 L152,195 L88,195 Z" />
      {/* Arms */}
      <path d="M62,74 L76,74 L68,155 L50,196 L42,192 L54,148 Z" />
      <path d="M178,74 L164,74 L172,155 L190,196 L198,192 L186,148 Z" />
      {/* Legs */}
      <path d="M86,196 L118,196 L112,306 L104,386 L86,386 L86,306 Z" />
      <path d="M154,196 L122,196 L128,306 L136,386 L154,386 L154,306 Z" />
      {isBack && (
        <line x1="120" y1="62" x2="120" y2="195" stroke="var(--svg-body-stroke)" strokeDasharray="3 3" />
      )}
    </g>
  );

  const renderPaths = (paths: MusclePathDef[]) =>
    paths.map((item) => {
      const style = getFill(item.id);
      const interactive = Boolean(onSelectMuscle);
      return (
        <path
          key={item.id}
          d={item.d}
          fill={style.fill}
          fillOpacity={style.opacity}
          stroke={style.stroke}
          strokeWidth={selectedMuscle === item.id ? 1.8 : 1}
          strokeLinejoin="round"
          className={interactive ? 'cursor-pointer transition-all duration-150' : 'transition-all duration-150'}
          onMouseEnter={() => setHovered(item.id)}
          onMouseLeave={() => setHovered((prev) => (prev === item.id ? null : prev))}
          onClick={() => onSelectMuscle?.(item.id)}
        >
          <title>{getSubMuscleName(item.id, lang)}</title>
        </path>
      );
    });

  const activeInfoId = hovered || selectedMuscle || null;

  return (
    <div className="w-full">
      <div className={`grid grid-cols-2 gap-2 ${compact ? 'max-w-md mx-auto' : 'max-w-xl mx-auto'}`}>
        <div className="elevated-panel p-2 flex flex-col items-center">
          <span className="text-[11px] font-medium text-[var(--text-secondary)] mb-1">
            {bi('正面 Front', 'Front View')}
          </span>
          <svg
            viewBox="35 0 170 400"
            className={`w-full ${compact ? 'max-h-56' : 'max-h-72'} select-none`}
            aria-label={bi('正面解剖肌群圖', 'Anterior muscle map')}
          >
            {renderBodySilhouette(false)}
            {renderPaths(FRONT_PATHS)}
          </svg>
        </div>

        <div className="elevated-panel p-2 flex flex-col items-center">
          <span className="text-[11px] font-medium text-[var(--text-secondary)] mb-1">
            {bi('背面 Back', 'Back View')}
          </span>
          <svg
            viewBox="35 0 170 400"
            className={`w-full ${compact ? 'max-h-56' : 'max-h-72'} select-none`}
            aria-label={bi('背面解剖肌群圖', 'Posterior muscle map')}
          >
            {renderBodySilhouette(true)}
            {renderPaths(BACK_PATHS)}
          </svg>
        </div>
      </div>

      {/* Interactive status / legend strip */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs px-1">
        {mode === 'highlight' ? (
          <div className="flex items-center gap-3 text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B] inline-block" />
              {bi('主攻肌群', 'Primary')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#38BDF8]/70 inline-block" />
              {bi('協同參與', 'Secondary')}
            </span>
          </div>
        ) : (
          <div className="text-[var(--text-secondary)]">
            {activeInfoId ? (
              <span className="text-[var(--text-primary)] font-medium">
                {getSubMuscleName(activeInfoId, lang)}
                {lang !== 'en' && (
                  <span className="text-[var(--text-muted)] ml-1.5 font-normal">
                    {SUB_MUSCLES[activeInfoId].nameEn}
                  </span>
                )}
                {heatmapLabels[activeInfoId] && (
                  <span className="ml-2 text-[var(--accent)] font-mono-num">
                    {heatmapLabels[activeInfoId]}
                  </span>
                )}
              </span>
            ) : (
              <span>
                {bi(
                  '點擊解剖圖上的任何部位即可快速檢視或篩選動作',
                  'Tap any muscle region on the map to filter or inspect'
                )}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
