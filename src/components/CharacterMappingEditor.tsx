import React, { useState } from 'react';
import { UNICODE_QUICK_SYMBOLS } from '../constants/presets';
import { ToneZone } from '../types/terminal';

interface CharacterMappingEditorProps {
  charPalette: string;
  toneZones: ToneZone[];
  onPaletteChange: (palette: string) => void;
  onZoneCharsChange: (zoneId: number, chars: string) => void;
}

export const CharacterMappingEditor: React.FC<CharacterMappingEditorProps> = ({
  charPalette,
  toneZones,
  onPaletteChange,
  onZoneCharsChange,
}) => {
  const [activeZoneId, setActiveZoneId] = useState<number>(3);
  const activeZone = toneZones.find((z) => z.id === activeZoneId) ?? toneZones[0];

  return (
    <div className="space-y-3.5">
      {/* Direct Palette String */}
      <div
        className="rounded-xl border p-3.5 space-y-2"
        style={{
          borderColor: 'var(--vt-border)',
          backgroundColor: 'var(--vt-surface-alt)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold" style={{ color: 'var(--vt-accent)' }}>
            Палитра символов (от тьмы к бликам)
          </span>
          <span className="text-[11px] font-terminal shrink-0" style={{ color: 'var(--vt-text-muted)' }}>
            {Array.from(charPalette).length} симв.
          </span>
        </div>

        <input
          type="text"
          value={charPalette}
          onChange={(e) => onPaletteChange(e.target.value)}
          spellCheck={false}
          className="w-full px-3 py-2 rounded-lg text-sm font-terminal tracking-wider border focus:outline-none"
          style={{
            backgroundColor: 'var(--vt-bg)',
            borderColor: 'var(--vt-border)',
            color: 'var(--vt-text)',
          }}
        />

        <p className="text-[11px] leading-relaxed" style={{ color: 'var(--vt-text-muted)' }}>
          Первый символ (обычно пробел) оставляет чёрные области пустыми. Поддерживаются любые Unicode-символы, включая √.
        </p>
      </div>

      {/* Quick Unicode Symbol Insertion */}
      <div
        className="rounded-xl border p-3.5 space-y-2.5"
        style={{
          borderColor: 'var(--vt-border)',
          backgroundColor: 'var(--vt-surface-alt)',
        }}
      >
        <div className="text-[11px]" style={{ color: 'var(--vt-text-muted)' }}>
          Добавить символ в зону:{' '}
          <span className="font-semibold" style={{ color: 'var(--vt-accent)' }}>
            {activeZone?.title}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {UNICODE_QUICK_SYMBOLS.map((sym, idx) => (
            <button
              key={`${sym}-${idx}`}
              type="button"
              onClick={() => {
                if (activeZone) {
                  onZoneCharsChange(activeZone.id, activeZone.chars + sym);
                }
              }}
              className="min-w-[32px] h-8 px-2 rounded-lg text-xs font-terminal font-bold border transition-colors cursor-pointer hover:opacity-90"
              style={{
                backgroundColor: 'var(--vt-bg)',
                borderColor: 'var(--vt-border)',
                color: 'var(--vt-accent)',
              }}
              title={sym === ' ' ? 'Пробел' : `Вставить ${sym}`}
            >
              {sym === ' ' ? '␣' : sym}
            </button>
          ))}
        </div>
      </div>

      {/* Visual Tone Zones */}
      <div
        className="rounded-xl border p-3.5 space-y-2.5"
        style={{
          borderColor: 'var(--vt-border)',
          backgroundColor: 'var(--vt-surface-alt)',
        }}
      >
        <div className="text-xs font-semibold" style={{ color: 'var(--vt-accent)' }}>
          Зоны яркости
        </div>

        <div className="space-y-2">
          {toneZones.map((zone) => {
            const isSelected = zone.id === activeZoneId;
            const intensity = (zone.id + 1) / toneZones.length;
            return (
              <div
                key={zone.id}
                onClick={() => setActiveZoneId(zone.id)}
                className="flex items-center gap-2.5 rounded-lg border p-2.5 cursor-pointer transition-colors"
                style={{
                  backgroundColor: 'var(--vt-bg)',
                  borderColor: isSelected ? 'var(--vt-accent)' : 'var(--vt-border)',
                }}
              >
                <div
                  className="w-2.5 h-7 rounded-sm shrink-0 border"
                  style={{
                    backgroundColor: 'var(--vt-accent)',
                    opacity: intensity,
                    borderColor: 'var(--vt-border)',
                  }}
                />

                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium truncate" style={{ color: 'var(--vt-text)' }}>
                    {zone.title}
                  </div>
                  <div className="text-[10px] font-terminal" style={{ color: 'var(--vt-text-muted)' }}>
                    {zone.rangeLabel}
                  </div>
                </div>

                <input
                  type="text"
                  value={zone.chars}
                  onFocus={() => setActiveZoneId(zone.id)}
                  onChange={(e) => onZoneCharsChange(zone.id, e.target.value)}
                  spellCheck={false}
                  aria-label={zone.title}
                  className="w-24 sm:w-28 px-2.5 py-1.5 rounded-lg text-xs font-terminal tracking-wider border focus:outline-none shrink-0"
                  style={{
                    backgroundColor: 'var(--vt-surface)',
                    borderColor: 'var(--vt-border)',
                    color: 'var(--vt-accent)',
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
