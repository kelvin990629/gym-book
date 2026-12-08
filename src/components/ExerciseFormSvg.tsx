import React from 'react';
import { useLanguage } from '../i18n';
import { MovementPattern } from '../types';

interface ExerciseFormSvgProps {
  pattern: MovementPattern;
  nameZh: string;
  compact?: boolean;
}

/**
 * Crisp offline vector biomechanical trajectory diagram rendered cleanly
 * whenever start/end photos are unavailable or offline.
 */
export const ExerciseFormSvg: React.FC<ExerciseFormSvgProps> = ({
  pattern,
  nameZh,
  compact = false,
}) => {
  const { bi } = useLanguage();

  const renderDiagram = () => {
    switch (pattern) {
      case 'horizontal_push':
      case 'incline_push':
      case 'decline_push': {
        const angle = pattern === 'incline_push' ? -24 : pattern === 'decline_push' ? 14 : 0;
        return (
          <g>
            {/* Bench */}
            <g transform={`rotate(${angle} 120 115)`}>
              <rect x="65" y="114" width="110" height="8" rx="3" fill="#374557" />
              {/* Torso */}
              <rect x="85" y="102" width="66" height="12" rx="5" fill="#98A3B3" />
              {/* Head */}
              <circle cx="75" cy="106" r="8" fill="#98A3B3" />
              {/* Active chest highlight */}
              <ellipse cx="110" cy="101" rx="14" ry="5" fill="#F59E0B" />
              {/* Arm + Bar path */}
              <line x1="112" y1="101" x2="112" y2="58" stroke="#F4F6F8" strokeWidth="4" strokeLinecap="round" />
              <line x1="94" y1="58" x2="130" y2="58" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
              {/* Motion Arrow */}
              <path d="M138,85 L138,56 M133,62 L138,54 L143,62" stroke="#38BDF8" strokeWidth="2.2" fill="none" strokeLinecap="round" />
            </g>
            <text x="120" y="152" textAnchor="middle" fill="#98A3B3" fontSize="11">
              {bi(
                '手肘微內收 45° · 肩胛後收沉肩穩定',
                '45° elbow tuck · Scapulae retracted & depressed'
              )}
            </text>
          </g>
        );
      }

      case 'chest_fly':
        return (
          <g>
            <rect x="75" y="114" width="90" height="8" rx="3" fill="#374557" />
            <circle cx="120" cy="96" r="9" fill="#98A3B3" />
            <ellipse cx="120" cy="108" rx="18" ry="6" fill="#F59E0B" />
            {/* Open arms dashed */}
            <path d="M62,96 Q90,114 108,108" stroke="#6C7787" strokeWidth="3" strokeDasharray="4 3" fill="none" />
            <path d="M178,96 Q150,114 132,108" stroke="#6C7787" strokeWidth="3" strokeDasharray="4 3" fill="none" />
            {/* Closed arms solid */}
            <path d="M98,64 Q95,88 106,108" stroke="#F4F6F8" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M142,64 Q145,88 134,108" stroke="#F4F6F8" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M68,84 Q80,68 95,62" stroke="#38BDF8" strokeWidth="2.2" fill="none" />
            <path d="M172,84 Q160,68 145,62" stroke="#38BDF8" strokeWidth="2.2" fill="none" />
            <text x="120" y="152" textAnchor="middle" fill="#98A3B3" fontSize="11">
              {bi(
                '固定肘部微彎 15° · 沿肌纖維弧線抱攏',
                'Soft 15° elbow bend · Hug along chest fiber arc'
              )}
            </text>
          </g>
        );

      case 'vertical_pull':
        return (
          <g>
            {/* Top bar */}
            <line x1="65" y1="30" x2="175" y2="30" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" />
            {/* Arms */}
            <line x1="88" y1="32" x2="104" y2="75" stroke="#F4F6F8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="152" y1="32" x2="136" y2="75" stroke="#F4F6F8" strokeWidth="3.5" strokeLinecap="round" />
            {/* Torso + Lats highlight */}
            <polygon points="104,75 136,75 129,122 111,122" fill="#98A3B3" />
            <polygon points="100,82 112,86 111,116 102,106" fill="#F59E0B" />
            <polygon points="140,82 128,86 129,116 138,106" fill="#F59E0B" />
            <circle cx="120" cy="62" r="8" fill="#98A3B3" />
            {/* Downward elbow cues */}
            <path d="M84,65 L94,95 M89,90 L94,97 L98,89" stroke="#38BDF8" strokeWidth="2.2" fill="none" />
            <path d="M156,65 L146,95 M142,89 L146,97 L151,90" stroke="#38BDF8" strokeWidth="2.2" fill="none" />
            <text x="120" y="152" textAnchor="middle" fill="#98A3B3" fontSize="11">
              {bi(
                '先沉肩再拉手肘進腰側 · 頂端完全伸展',
                'Depress shoulders, drive elbows down · Full top stretch'
              )}
            </text>
          </g>
        );

      case 'horizontal_pull':
        return (
          <g>
            {/* Torso hinged */}
            <circle cx="150" cy="70" r="8" fill="#98A3B3" />
            <line x1="142" y1="78" x2="96" y2="104" stroke="#98A3B3" strokeWidth="12" strokeLinecap="round" />
            <ellipse cx="122" cy="86" rx="14" ry="6" transform="rotate(-30 122 86)" fill="#F59E0B" />
            {/* Legs */}
            <line x1="96" y1="106" x2="106" y2="138" stroke="#6C7787" strokeWidth="6" strokeLinecap="round" />
            {/* Arm pulling */}
            <line x1="138" y1="84" x2="122" y2="118" stroke="#F4F6F8" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="122" cy="120" r="5" fill="#F59E0B" />
            <path d="M114,122 L95,108 M102,106 L94,107 L97,115" stroke="#38BDF8" strokeWidth="2.2" fill="none" />
            <text x="120" y="152" textAnchor="middle" fill="#98A3B3" fontSize="11">
              {bi(
                '肩胛先展開再後縮 · 手肘貼身劃弧向髖',
                'Protract then retract · Pull elbows back toward hips'
              )}
            </text>
          </g>
        );

      case 'squat':
      case 'lunge':
        return (
          <g>
            {/* Bar on back */}
            <line x1="88" y1="48" x2="132" y2="48" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
            <circle cx="110" cy="40" r="8" fill="#98A3B3" />
            {/* Spine & thigh squat depth */}
            <line x1="108" y1="50" x2="88" y2="96" stroke="#98A3B3" strokeWidth="10" strokeLinecap="round" />
            <line x1="88" y1="96" x2="134" y2="98" stroke="#F59E0B" strokeWidth="9" strokeLinecap="round" />
            <line x1="134" y1="98" x2="128" y2="136" stroke="#98A3B3" strokeWidth="7" strokeLinecap="round" />
            <line x1="120" y1="136" x2="142" y2="136" stroke="#6C7787" strokeWidth="4" strokeLinecap="round" />
            {/* Vertical bar path */}
            <line x1="114" y1="36" x2="114" y2="130" stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="4 3" />
            <text x="120" y="154" textAnchor="middle" fill="#98A3B3" fontSize="11">
              {bi(
                '重心落足底中心 · 膝順腳尖不內扣',
                'Balanced over midfoot · Knees track over toes'
              )}
            </text>
          </g>
        );

      case 'hip_hinge':
      case 'hip_thrust':
        return (
          <g>
            <circle cx="158" cy="74" r="8" fill="#98A3B3" />
            <line x1="150" y1="78" x2="92" y2="86" stroke="#98A3B3" strokeWidth="11" strokeLinecap="round" />
            <ellipse cx="96" cy="90" rx="11" ry="8" fill="#F59E0B" />
            <line x1="94" y1="90" x2="108" y2="136" stroke="#98A3B3" strokeWidth="8" strokeLinecap="round" />
            <line x1="146" y1="80" x2="138" y2="122" stroke="#F4F6F8" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="138" cy="124" r="5" fill="#F59E0B" />
            {/* Hip push back arrow */}
            <path d="M84,88 L64,88 M70,83 L63,88 L70,93" stroke="#38BDF8" strokeWidth="2.2" fill="none" />
            <text x="120" y="154" textAnchor="middle" fill="#98A3B3" fontSize="11">
              {bi(
                '脊椎中立平直 · 髖關節水平後推折疊',
                'Neutral spine · Push hips straight back cleanly'
              )}
            </text>
          </g>
        );

      default:
        return (
          <g>
            <circle cx="120" cy="48" r="9" fill="#98A3B3" />
            <rect x="108" y="60" width="24" height="48" rx="6" fill="#374557" />
            <ellipse cx="120" cy="78" rx="14" ry="12" fill="#F59E0B" fillOpacity="0.85" />
            <path d="M90,72 Q76,94 94,114" stroke="#38BDF8" strokeWidth="2.4" fill="none" strokeDasharray="4 3" />
            <path d="M150,72 Q164,94 146,114" stroke="#38BDF8" strokeWidth="2.4" fill="none" strokeDasharray="4 3" />
            <text x="120" y="148" textAnchor="middle" fill="#98A3B3" fontSize="11">
              {nameZh} · {bi('控制離心 2–3 秒 · 全行程張力', '2–3s eccentric · Full ROM tension')}
            </text>
          </g>
        );
    }
  };

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center bg-[var(--bg-canvas)] rounded-lg ${
        compact ? 'p-1 [&>svg_text]:hidden' : 'border border-[var(--border-subtle)] p-3'
      }`}
    >
      <svg
        viewBox={compact ? '25 18 190 126' : '0 0 240 165'}
        className={`w-full ${compact ? 'h-full' : 'max-w-[260px] h-auto'}`}
      >
        {renderDiagram()}
      </svg>
    </div>
  );
};
