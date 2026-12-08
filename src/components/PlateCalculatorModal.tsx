import React, { useMemo, useState } from 'react';
import { Calculator, X } from 'lucide-react';
import { useLanguage } from '../i18n';
import { calculatePlatesPerSide } from '../utils/plates';

interface PlateCalculatorModalProps {
  initialWeight?: number;
  unit: 'kg' | 'lb';
  onClose: () => void;
}

const PLATE_COLORS: Record<number, string> = {
  25: 'bg-red-600 text-white',
  45: 'bg-blue-600 text-white',
  35: 'bg-yellow-500 text-black',
  20: 'bg-blue-600 text-white',
  15: 'bg-yellow-500 text-black',
  10: 'bg-emerald-600 text-white',
  5: 'bg-slate-200 text-black',
  2.5: 'bg-zinc-700 text-white',
  1.25: 'bg-zinc-500 text-white',
};

export const PlateCalculatorModal: React.FC<PlateCalculatorModalProps> = ({
  initialWeight,
  unit: defaultUnit,
  onClose,
}) => {
  const { isEn, bi } = useLanguage();
  const [unit, setUnit] = useState<'kg' | 'lb'>(defaultUnit);
  const [barWeight, setBarWeight] = useState<number>(defaultUnit === 'kg' ? 20 : 45);
  const [targetWeight, setTargetWeight] = useState<number>(
    initialWeight && initialWeight > 0
      ? Math.round(initialWeight * 2) / 2
      : defaultUnit === 'kg'
      ? 60
      : 135
  );

  const handleUnitSwitch = (nextUnit: 'kg' | 'lb') => {
    if (nextUnit === unit) return;
    setUnit(nextUnit);
    if (nextUnit === 'kg') {
      setBarWeight(20);
      setTargetWeight(Math.round((targetWeight / 2.20462) * 2) / 2);
    } else {
      setBarWeight(45);
      setTargetWeight(Math.round((targetWeight * 2.20462) / 5) * 5);
    }
  };

  const result = useMemo(
    () => calculatePlatesPerSide(targetWeight, barWeight, unit),
    [targetWeight, barWeight, unit]
  );

  const barPresets = unit === 'kg' ? [20, 15, 10] : [45, 35, 25];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="surface-card w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-base">
            <Calculator className="w-5 h-5 text-[var(--accent)]" />
            <span>{bi('槓片配重計算器', 'Plate Calculator')}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
            aria-label={bi('關閉', 'Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg p-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            {(['kg', 'lb'] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => handleUnitSwitch(u)}
                className={`px-3 py-1 rounded text-xs font-semibold transition ${
                  unit === u
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {u.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="flex-1 flex items-center justify-end gap-1.5 text-xs">
            <span className="text-[var(--text-secondary)]">{bi('空槓：', 'Bar:')}</span>
            {barPresets.map((bw) => (
              <button
                key={bw}
                type="button"
                onClick={() => setBarWeight(bw)}
                className={`px-2.5 py-1 rounded font-mono-num ${
                  barWeight === bw
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)] font-semibold'
                    : 'btn-ghost'
                }`}
              >
                {bw}
              </button>
            ))}
          </div>
        </div>

        <div className="elevated-panel p-3.5 space-y-2">
          <label className="text-xs text-[var(--text-secondary)] block">
            {bi(`目標總重量 (${unit})`, `Target Weight (${unit})`)}
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setTargetWeight((w) => Math.max(barWeight, w - (unit === 'kg' ? 2.5 : 5)))
              }
              aria-label={bi(
                `減少 ${unit === 'kg' ? '2.5' : '5'} ${unit}`,
                `Decrease by ${unit === 'kg' ? '2.5' : '5'} ${unit}`
              )}
              className="px-3 py-2 rounded-lg btn-ghost font-mono-num text-sm font-bold"
            >
              -{unit === 'kg' ? '2.5' : '5'}
            </button>
            <input
              type="number"
              step={unit === 'kg' ? 1.25 : 2.5}
              value={targetWeight}
              aria-label={bi(`目標總重量 (${unit})`, `Target weight (${unit})`)}
              onChange={(e) => setTargetWeight(Math.max(0, Number(e.target.value)))}
              className="flex-1 min-w-0 text-center font-mono-num text-2xl font-bold bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg py-1.5 text-[var(--text-primary)]"
            />
            <button
              type="button"
              onClick={() => setTargetWeight((w) => w + (unit === 'kg' ? 2.5 : 5))}
              aria-label={bi(
                `增加 ${unit === 'kg' ? '2.5' : '5'} ${unit}`,
                `Increase by ${unit === 'kg' ? '2.5' : '5'} ${unit}`
              )}
              className="px-3 py-2 rounded-lg btn-ghost font-mono-num text-sm font-bold"
            >
              +{unit === 'kg' ? '2.5' : '5'}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] gap-2">
            <span>{bi('每邊需裝槓片（Per Side）', 'Plates Per Side')}</span>
            <span className="font-mono-num text-[var(--text-primary)] font-semibold">
              {bi(
                `實際總重：${result.achievableWeight} ${unit}`,
                `Actual Total: ${result.achievableWeight} ${unit}`
              )}
            </span>
          </div>

          {result.perSide.length === 0 ? (
            <div className="elevated-panel p-4 text-center text-sm text-[var(--text-secondary)]">
              {bi(
                `僅空槓 (${barWeight} ${unit})，不需額外裝片`,
                `Empty bar only (${barWeight} ${unit}) — no plates needed`
              )}
            </div>
          ) : (
            <div className="elevated-panel p-3.5 space-y-3">
              {/* Visual Barbell half-side stack */}
              <div className="flex items-center gap-1.5 overflow-x-auto py-2">
                <div className="h-3 w-12 bg-[var(--text-muted)] rounded-l shrink-0" />
                {result.perSide.flatMap((p) =>
                  Array.from({ length: p.count }).map((_, i) => (
                    <div
                      key={`${p.weight}_${i}`}
                      className={`px-2 py-4 rounded text-xs font-mono-num font-bold shrink-0 shadow-sm ${
                        PLATE_COLORS[p.weight] ?? 'bg-zinc-600 text-white'
                      }`}
                    >
                      {p.weight}
                    </div>
                  ))
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {result.perSide.map((p) => (
                  <span
                    key={p.weight}
                    className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono-num"
                  >
                    {isEn ? (
                      <>
                        {p.weight} {unit} × <strong>{p.count}</strong> / side
                      </>
                    ) : (
                      <>
                        {p.weight} {unit} × <strong>{p.count}</strong> 片/邊
                      </>
                    )}
                  </span>
                ))}
              </div>
              {result.remainderPerSide > 0 && (
                <p className="text-[11px] text-[var(--warn)]">
                  {bi(
                    `提示：單邊尚有 ${result.remainderPerSide} ${unit} 無法以標準槓片湊齊`,
                    `Note: ${result.remainderPerSide} ${unit} per side cannot be matched with standard plates`
                  )}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
