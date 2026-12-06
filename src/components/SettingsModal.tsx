import React from 'react';
import {
  Check,
  Paintbrush,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Type,
  X,
} from 'lucide-react';
import { APP_THEMES } from '../constants/presets';
import {
  AppThemeId,
  ColorMode,
  VideoEffectSettings,
} from '../types/terminal';
import { CharacterMappingEditor } from './CharacterMappingEditor';
import { CreditsBlock } from './CreditsBlock';
import { TerminalColorPicker } from './TerminalColorPicker';

const GITHUB_REPO_URL = "https://github.com/filantropXDD/video-terminal";

const GitHubIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 1.5a10.5 10.5 0 0 0-3.32 20.46c.53.1.72-.23.72-.51v-1.8c-2.92.64-3.54-1.4-3.54-1.4-.48-1.22-1.17-1.54-1.17-1.54-.95-.65.07-.64.07-.64 1.06.08 1.61 1.09 1.61 1.09.94 1.61 2.46 1.14 3.06.87.09-.68.37-1.14.67-1.4-2.33-.27-4.78-1.17-4.78-5.19 0-1.15.41-2.09 1.08-2.82-.11-.27-.47-1.34.1-2.79 0 0 .88-.28 2.89 1.08a10.02 10.02 0 0 1 5.26 0c2.01-1.36 2.89-1.08 2.89-1.08.57 1.45.21 2.52.1 2.79.67.73 1.08 1.67 1.08 2.82 0 4.03-2.46 4.92-4.8 5.18.38.33.72.97.72 1.96v2.9c0 .28.19.62.73.51A10.5 10.5 0 0 0 12 1.5Z" />
  </svg>
);

export type ModalSectionId =
  | 'colors'
  | 'characters'
  | 'frame'
  | 'theme'
  | 'app-settings';

interface SettingsModalProps {
  section: ModalSectionId | null;
  settings: VideoEffectSettings;
  effectiveAppTheme: AppThemeId;
  syncThemeWithPreset: boolean;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<VideoEffectSettings>) => void;
  onPaletteChange: (palette: string) => void;
  onZoneCharsChange: (zoneId: number, chars: string) => void;
  onSelectAppTheme: (themeId: AppThemeId) => void;
  onToggleSyncTheme: (sync: boolean) => void;
  onResetAll: () => void;
}

const SECTION_META: Record<
  ModalSectionId,
  { title: string; subtitle: string; icon: React.ReactNode }
> = {
  colors: {
    title: 'Цвета матрицы',
    subtitle: 'Настройка оттенков бликов, теней и фона',
    icon: <Palette className="w-4 h-4" />,
  },
  characters: {
    title: 'Символы и тени',
    subtitle: 'Палитра и распределение символов по зонам яркости',
    icon: <Type className="w-4 h-4" />,
  },
  frame: {
    title: 'Параметры кадра',
    subtitle: 'Размер сетки, яркость, контраст, порог чёрного и свечение',
    icon: <SlidersHorizontal className="w-4 h-4" />,
  },
  theme: {
    title: 'Тема интерфейса',
    subtitle: 'Оформление панелей и акцентов приложения',
    icon: <Paintbrush className="w-4 h-4" />,
  },
  'app-settings': {
    title: 'Настройки',
    subtitle: 'Тема оформления интерфейса и сброс параметров',
    icon: <SlidersHorizontal className="w-4 h-4" />,
  },
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  section,
  settings,
  effectiveAppTheme,
  syncThemeWithPreset,
  onClose,
  onUpdateSettings,
  onPaletteChange,
  onZoneCharsChange,
  onSelectAppTheme,
  onToggleSyncTheme,
  onResetAll,
}) => {
  if (!section) return null;

  const meta = SECTION_META[section];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--vt-surface)',
          borderColor: 'var(--vt-border)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sheet Header */}
        <div
          className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b shrink-0"
          style={{
            backgroundColor: 'var(--vt-bg)',
            borderColor: 'var(--vt-border)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="p-2 rounded-lg border shrink-0"
              style={{
                borderColor: 'var(--vt-border)',
                backgroundColor: 'var(--vt-surface)',
                color: 'var(--vt-accent)',
              }}
            >
              {meta.icon}
            </span>
            <div className="min-w-0">
              <h2
                className="text-sm font-bold truncate"
                style={{ color: 'var(--vt-text)' }}
              >
                {meta.title}
              </h2>
              <p
                className="text-[11px] truncate"
                style={{ color: 'var(--vt-text-muted)' }}
              >
                {meta.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border cursor-pointer shrink-0"
            style={{
              borderColor: 'var(--vt-border)',
              backgroundColor: 'var(--vt-surface)',
              color: 'var(--vt-text-muted)',
            }}
            aria-label="Закрыть окно"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {section === 'colors' && (
            <>
              <TerminalColorPicker
                title="Яркие участки (Highlights)"
                subtitle="Плотные символы ($ @ & #)"
                color={settings.highlightColor}
                onChange={(hex) =>
                  onUpdateSettings({ activePreset: null, highlightColor: hex })
                }
              />
              <TerminalColorPicker
                title="Тени (Shadows)"
                subtitle="Тёмные символы (. : - _)"
                color={settings.shadowColor}
                onChange={(hex) =>
                  onUpdateSettings({ activePreset: null, shadowColor: hex })
                }
              />
              <TerminalColorPicker
                title="Фон (Background)"
                subtitle="Подложка за символами"
                color={settings.backgroundColor}
                onChange={(hex) =>
                  onUpdateSettings({ activePreset: null, backgroundColor: hex })
                }
              />
            </>
          )}

          {section === 'characters' && (
            <CharacterMappingEditor
              charPalette={settings.charPalette}
              toneZones={settings.toneZones}
              onPaletteChange={onPaletteChange}
              onZoneCharsChange={onZoneCharsChange}
            />
          )}

          {section === 'frame' && (
            <div className="space-y-3">
              <SliderControl
                label="Размер символов / сетка"
                valueLabel={`${Math.round(settings.cellSize)} px`}
                min={6}
                max={44}
                step={1}
                value={settings.cellSize}
                onChange={(v) => onUpdateSettings({ cellSize: v })}
              />

              <SliderControl
                label="Яркость (Brightness)"
                valueLabel={
                  (settings.brightness >= 0 ? '+' : '') + settings.brightness.toFixed(2)
                }
                min={-0.5}
                max={0.5}
                step={0.01}
                value={settings.brightness}
                onChange={(v) => onUpdateSettings({ brightness: v })}
              />

              <SliderControl
                label="Контраст (Contrast)"
                valueLabel={settings.contrast.toFixed(2)}
                min={0.5}
                max={2.5}
                step={0.05}
                value={settings.contrast}
                onChange={(v) => onUpdateSettings({ contrast: v })}
              />

              <SliderControl
                label="Гамма (Gamma)"
                valueLabel={settings.gamma.toFixed(2)}
                min={0.4}
                max={2.4}
                step={0.05}
                value={settings.gamma}
                onChange={(v) => onUpdateSettings({ gamma: v })}
              />

              <SliderControl
                label="Порог чёрного (Black Cutoff)"
                valueLabel={settings.blackCutoff.toFixed(2)}
                min={0}
                max={0.5}
                step={0.01}
                value={settings.blackCutoff}
                onChange={(v) => onUpdateSettings({ blackCutoff: v })}
              />

              <SliderControl
                label="Свечение (Terminal Glow)"
                valueLabel={`${Math.round(settings.glow * 100)}%`}
                min={0}
                max={1}
                step={0.05}
                value={settings.glow}
                onChange={(v) => onUpdateSettings({ glow: v })}
              />

              {/* Color Mode */}
              <div
                className="rounded-xl border p-3.5 space-y-2.5"
                style={{
                  borderColor: 'var(--vt-border)',
                  backgroundColor: 'var(--vt-surface-alt)',
                }}
              >
                <div className="text-xs font-semibold" style={{ color: 'var(--vt-text)' }}>
                  Режим окраски символов
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'gradient' as ColorMode, label: 'По яркости теней' },
                      { id: 'monochrome' as ColorMode, label: 'Однотонный' },
                    ]
                  ).map((mode) => {
                    const selected = settings.colorMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => onUpdateSettings({ colorMode: mode.id })}
                        className="px-3 py-2 rounded-lg text-xs font-medium border cursor-pointer transition-colors"
                        style={{
                          borderColor: selected ? 'var(--vt-accent)' : 'var(--vt-border)',
                          backgroundColor: selected ? 'var(--vt-accent-dim)' : 'var(--vt-bg)',
                          color: selected ? 'var(--vt-accent)' : 'var(--vt-text-muted)',
                        }}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Invert Toggle */}
              <button
                type="button"
                onClick={() => onUpdateSettings({ invert: !settings.invert })}
                className="w-full flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left cursor-pointer"
                style={{
                  borderColor: settings.invert ? 'var(--vt-accent)' : 'var(--vt-border)',
                  backgroundColor: 'var(--vt-surface-alt)',
                }}
              >
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--vt-text)' }}>
                    Инверсия яркости (Invert)
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--vt-text-muted)' }}>
                    Меняет местами тёмные тени и светлые блики
                  </div>
                </div>
                <span
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold border shrink-0"
                  style={{
                    borderColor: settings.invert ? 'var(--vt-accent)' : 'var(--vt-border)',
                    backgroundColor: settings.invert ? 'var(--vt-accent)' : 'var(--vt-bg)',
                    color: settings.invert ? '#000000' : 'var(--vt-text-muted)',
                  }}
                >
                  {settings.invert ? 'ВКЛ' : 'ВЫКЛ'}
                </span>
              </button>
            </div>
          )}

          {(section === 'theme' || section === 'app-settings') && (
            <div className="space-y-3.5">
              <div
                className="rounded-xl border p-3.5 space-y-2.5"
                style={{
                  borderColor: 'var(--vt-border)',
                  backgroundColor: 'var(--vt-surface-alt)',
                }}
              >
                <div className="text-xs font-semibold" style={{ color: 'var(--vt-accent)' }}>
                  Тема интерфейса
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.values(APP_THEMES).map((theme) => {
                    const isActive = effectiveAppTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => onSelectAppTheme(theme.id)}
                        className="flex items-center justify-between rounded-xl border px-3.5 py-3 cursor-pointer transition-colors"
                        style={{
                          backgroundColor: theme.background,
                          borderColor: isActive ? theme.accent : theme.border,
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full border inline-block shrink-0"
                            style={{
                              backgroundColor: theme.accent,
                              borderColor: theme.border,
                            }}
                          />
                          <span className="text-xs font-bold" style={{ color: theme.text }}>
                            {theme.name}
                          </span>
                        </div>
                        {isActive && (
                          <Check className="w-4 h-4 shrink-0" style={{ color: theme.accent }} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onToggleSyncTheme(!syncThemeWithPreset)}
                className="w-full flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left cursor-pointer"
                style={{
                  borderColor: syncThemeWithPreset ? 'var(--vt-accent)' : 'var(--vt-border)',
                  backgroundColor: 'var(--vt-surface-alt)',
                }}
              >
                <div>
                  <div className="text-xs font-semibold" style={{ color: 'var(--vt-text)' }}>
                    Синхронизировать с видео-пресетом
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--vt-text-muted)' }}>
                    Автоматически подстраивает цвета UI при смене пресета видео
                  </div>
                </div>
                <span
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold border shrink-0"
                  style={{
                    borderColor: syncThemeWithPreset ? 'var(--vt-accent)' : 'var(--vt-border)',
                    backgroundColor: syncThemeWithPreset ? 'var(--vt-accent)' : 'var(--vt-bg)',
                    color: syncThemeWithPreset ? '#000000' : 'var(--vt-text-muted)',
                  }}
                >
                  {syncThemeWithPreset ? 'ВКЛ' : 'ВЫКЛ'}
                </span>
              </button>

              {section === 'app-settings' && (
                <>
                  <button
                    type="button"
                    onClick={onResetAll}
                    className="w-full flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold cursor-pointer transition-colors"
                    style={{
                      borderColor: '#FF3B5C',
                      color: '#FF3B5C',
                      backgroundColor: 'rgba(255, 59, 92, 0.08)',
                    }}
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    <span>Сбросить все настройки по умолчанию</span>
                  </button>

                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold transition-colors hover:opacity-90"
                    style={{
                      borderColor: 'var(--vt-border)',
                      backgroundColor: 'var(--vt-surface-alt)',
                      color: 'var(--vt-text)',
                    }}
                  >
                    <span style={{ color: 'var(--vt-accent)' }}>
                      <GitHubIcon className="w-4 h-4 shrink-0" />
                    </span>
                    <span>Исходный код</span>
                  </a>

                  <CreditsBlock />
                </>
              )}
            </div>
          )}
        </div>

        {/* Sheet Footer */}
        <div
          className="px-4 sm:px-5 py-3 border-t shrink-0 flex justify-end"
          style={{
            backgroundColor: 'var(--vt-bg)',
            borderColor: 'var(--vt-border)',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--vt-accent)',
              color: '#000000',
            }}
          >
            Готово
          </button>
        </div>
      </div>
    </div>
  );
};

interface SliderControlProps {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

const SliderControl: React.FC<SliderControlProps> = ({
  label,
  valueLabel,
  min,
  max,
  step,
  value,
  onChange,
}) => {
  return (
    <div
      className="rounded-xl border p-3.5 space-y-2.5"
      style={{
        borderColor: 'var(--vt-border)',
        backgroundColor: 'var(--vt-surface-alt)',
      }}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span style={{ color: 'var(--vt-text)' }}>{label}</span>
        <span className="font-bold tabular-nums shrink-0" style={{ color: 'var(--vt-accent)' }}>
          {valueLabel}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="vt-slider w-full"
      />
    </div>
  );
};
