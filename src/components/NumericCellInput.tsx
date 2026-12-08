import React, { useEffect, useState } from 'react';

interface NumericCellInputProps {
  value: number | undefined;
  onCommit: (val: number | undefined) => void;
  mode: 'decimal' | 'integer';
  placeholder?: string;
  allowEmpty?: boolean;
  min?: number;
  max?: number;
  className?: string;
  ariaLabel?: string;
}

function formatInitial(value: number | undefined, allowEmpty?: boolean): string {
  if (value === undefined) return '';
  if (!allowEmpty && value === 0) return '';
  return String(value);
}

export const NumericCellInput: React.FC<NumericCellInputProps> = ({
  value,
  onCommit,
  mode,
  placeholder = '0',
  allowEmpty = false,
  min = 0,
  max,
  className = '',
  ariaLabel,
}) => {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => formatInitial(value, allowEmpty));

  useEffect(() => {
    if (!focused) {
      setDraft(formatInitial(value, allowEmpty));
    }
  }, [value, focused, allowEmpty]);

  const clamp = (n: number): number => {
    let res = Math.max(min, n);
    if (max !== undefined) res = Math.min(max, res);
    return mode === 'integer' ? Math.round(res) : Math.round(res * 100) / 100;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(',', '.');
    if (raw === '') {
      setDraft('');
      onCommit(allowEmpty ? undefined : min);
      return;
    }

    if (mode === 'integer') {
      if (!/^\d*$/.test(raw)) return;
      setDraft(raw);
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed)) {
        onCommit(clamp(parsed));
      }
      return;
    }

    // Decimal mode: preserve trailing decimal point while typing e.g. "62."
    if (!/^\d*\.?\d*$/.test(raw)) return;
    setDraft(raw);
    if (raw === '.' || raw.endsWith('.')) return;
    const parsed = Number.parseFloat(raw);
    if (Number.isFinite(parsed)) {
      onCommit(clamp(parsed));
    }
  };

  const handleBlur = () => {
    setFocused(false);
    if (draft === '' || draft === '.') {
      const next = allowEmpty ? undefined : min;
      onCommit(next);
      setDraft(formatInitial(next, allowEmpty));
      return;
    }
    const parsed = mode === 'integer' ? Number.parseInt(draft, 10) : Number.parseFloat(draft);
    if (!Number.isFinite(parsed)) {
      const next = allowEmpty ? undefined : min;
      onCommit(next);
      setDraft(formatInitial(next, allowEmpty));
      return;
    }
    const clamped = clamp(parsed);
    onCommit(clamped);
    setDraft(formatInitial(clamped, allowEmpty));
  };

  return (
    <input
      type="text"
      inputMode={mode === 'decimal' ? 'decimal' : 'numeric'}
      pattern={mode === 'decimal' ? '[0-9]*[.,]?[0-9]*' : '[0-9]*'}
      value={draft}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onFocus={(e) => {
        setFocused(true);
        e.currentTarget.select();
      }}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
    />
  );
};
