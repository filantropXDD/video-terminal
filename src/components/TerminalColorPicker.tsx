import React, { useEffect, useState } from 'react';
import { hexToRgb, isValidHexColor, rgbToHex } from '../utils/format';

interface TerminalColorPickerProps {
  title: string;
  subtitle?: string;
  color: string;
  onChange: (hex: string) => void;
}

const QUICK_SWATCHES = [
  '#000000',
  '#22FF33',
  '#0B4F1A',
  '#FF1A3C',
  '#590016',
  '#38BDF8',
  '#003870',
  '#FFFFFF',
  '#4A4A4A',
  '#FACC15',
];

export const TerminalColorPicker: React.FC<TerminalColorPickerProps> = ({
  title,
  subtitle,
  color,
  onChange,
}) => {
  const [hexInput, setHexInput] = useState(color.toUpperCase());

  useEffect(() => {
    setHexInput(color.toUpperCase());
  }, [color]);

  const { r, g, b } = hexToRgb(color);

  const handleHexChange = (val: string) => {
    const normalized = val.toUpperCase().slice(0, 7);
    setHexInput(normalized);
    if (isValidHexColor(normalized)) {
      onChange(normalized);
    }
  };

  return (
    <div
      className="rounded-xl border p-3.5 space-y-3"
      style={{
        borderColor: 'var(--vt-border)',
        backgroundColor: 'var(--vt-surface-alt)',
      }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <label
            className="relative w-8 h-8 rounded-full border shrink-0 cursor-pointer block overflow-hidden shadow-inner"
            style={{
              backgroundColor: color,
              borderColor: 'var(--vt-border)',
            }}
            title="Нажмите для выбора цвета"
          >
            <input
              type="color"
              value={isValidHexColor(color) ? color : '#000000'}
              onChange={(e) => onChange(e.target.value.toUpperCase())}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
          </label>
          <div className="min-w-0">
            <div
              className="text-xs font-semibold truncate"
              style={{ color: 'var(--vt-text)' }}
            >
              {title}
            </div>
            {subtitle && (
              <div
                className="text-[11px] truncate"
                style={{ color: 'var(--vt-text-muted)' }}
              >
                {subtitle}
              </div>
            )}
          </div>
        </div>

        <input
          type="text"
          value={hexInput}
          onChange={(e) => handleHexChange(e.target.value)}
          spellCheck={false}
          aria-label={`${title} HEX`}
          className="w-24 px-2.5 py-1.5 rounded-lg text-xs font-terminal text-center border focus:outline-none shrink-0"
          style={{
            backgroundColor: 'var(--vt-bg)',
            borderColor: 'var(--vt-border)',
            color: 'var(--vt-accent)',
          }}
        />
      </div>

      {/* Quick Swatches */}
      <div className="grid grid-cols-10 gap-1.5">
        {QUICK_SWATCHES.map((swatch) => {
          const active = swatch.toUpperCase() === color.toUpperCase();
          return (
            <button
              key={swatch}
              type="button"
              onClick={() => onChange(swatch)}
              aria-label={`Цвет ${swatch}`}
              className="h-5 rounded-md border transition-transform active:scale-95 cursor-pointer"
              style={{
                backgroundColor: swatch,
                borderColor: active ? 'var(--vt-accent)' : 'var(--vt-border)',
                boxShadow: active ? '0 0 0 1px var(--vt-accent)' : 'none',
              }}
            />
          );
        })}
      </div>

      {/* RGB Channel Sliders */}
      <div className="space-y-1.5 pt-0.5">
        {(
          [
            { key: 'R', val: r, colorBar: '#EF4444', update: (v: number) => rgbToHex(v, g, b) },
            { key: 'G', val: g, colorBar: '#22FF33', update: (v: number) => rgbToHex(r, v, b) },
            { key: 'B', val: b, colorBar: '#38BDF8', update: (v: number) => rgbToHex(r, g, v) },
          ] as const
        ).map((ch) => (
          <div key={ch.key} className="flex items-center gap-2.5 text-[11px] font-terminal">
            <span className="w-3" style={{ color: 'var(--vt-text-muted)' }}>
              {ch.key}
            </span>
            <input
              type="range"
              min={0}
              max={255}
              value={ch.val}
              onChange={(e) => onChange(ch.update(Number(e.target.value)))}
              className="vt-slider flex-1"
              style={{ accentColor: ch.colorBar }}
            />
            <span className="w-7 text-right tabular-nums" style={{ color: 'var(--vt-text)' }}>
              {ch.val}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
