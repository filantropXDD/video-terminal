import {
  AppThemeConfig,
  AppThemeId,
  ToneZone,
  VideoEffectSettings,
  VideoPresetConfig,
  VideoPresetId,
} from '../types/terminal';

export const DEFAULT_CHAR_PALETTE = ' .,:_-=+*/\\√%#&@$';

export const UNICODE_QUICK_SYMBOLS = [
  ' ', '.', ',', ':', '_', '-', '=', '+', '*', '/', '\\', '√', '%', '#', '&', '@', '$',
  '░', '▒', '▓', '█', '▄', '▀', '•', '×', '÷', '≈', '∆', 'Ω',
];

export const VIDEO_PRESETS: Record<VideoPresetId, VideoPresetConfig> = {
  hacker: {
    id: 'hacker',
    name: 'Hacker',
    backgroundColor: '#000000',
    shadowColor: '#0B4F1A',
    highlightColor: '#22FF33',
    defaultPalette: DEFAULT_CHAR_PALETTE,
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson',
    backgroundColor: '#000000',
    shadowColor: '#590016',
    highlightColor: '#FF1A3C',
    defaultPalette: DEFAULT_CHAR_PALETTE,
  },
  sky: {
    id: 'sky',
    name: 'Sky',
    backgroundColor: '#000000',
    shadowColor: '#003870',
    highlightColor: '#38BDF8',
    defaultPalette: DEFAULT_CHAR_PALETTE,
  },
  default: {
    id: 'default',
    name: 'Default',
    backgroundColor: '#000000',
    shadowColor: '#4A4A4A',
    highlightColor: '#FFFFFF',
    defaultPalette: DEFAULT_CHAR_PALETTE,
  },
};

export const APP_THEMES: Record<AppThemeId, AppThemeConfig> = {
  hacker: {
    id: 'hacker',
    name: 'Hacker',
    background: '#000000',
    surface: '#060B07',
    surfaceAlt: '#0B140D',
    accent: '#22FF33',
    accentDim: '#0B4F1A',
    text: '#D9FFE0',
    textMuted: '#6BA876',
    border: '#174D23',
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson',
    background: '#000000',
    surface: '#0C0507',
    surfaceAlt: '#16080C',
    accent: '#FF1A3C',
    accentDim: '#590016',
    text: '#FFDCE2',
    textMuted: '#B46272',
    border: '#5A1525',
  },
  sky: {
    id: 'sky',
    name: 'Sky',
    background: '#000000',
    surface: '#050A10',
    surfaceAlt: '#09131F',
    accent: '#38BDF8',
    accentDim: '#003870',
    text: '#DDF3FF',
    textMuted: '#649AC0',
    border: '#133A5E',
  },
  default: {
    id: 'default',
    name: 'Default',
    background: '#000000',
    surface: '#0C0C0C',
    surfaceAlt: '#161616',
    accent: '#FFFFFF',
    accentDim: '#4A4A4A',
    text: '#F3F3F3',
    textMuted: '#9E9E9E',
    border: '#343434',
  },
};

export function createDefaultToneZones(): ToneZone[] {
  return [
    { id: 0, title: 'Фон / Тьма', rangeLabel: '0–10%', chars: ' .' },
    { id: 1, title: 'Глубокие тени', rangeLabel: '10–25%', chars: ',:_' },
    { id: 2, title: 'Полутени', rangeLabel: '25–45%', chars: '-=+' },
    { id: 3, title: 'Средние тона', rangeLabel: '45–65%', chars: '*/\\√' },
    { id: 4, title: 'Света', rangeLabel: '65–85%', chars: '%#&' },
    { id: 5, title: 'Блики', rangeLabel: '85–100%', chars: '@$' },
  ];
}

export function combineZonesToPalette(zones: ToneZone[]): string {
  const joined = zones.map((z) => z.chars).join('');
  return joined.length > 0 ? joined : ' ';
}

export function splitPaletteToZones(palette: string): ToneZone[] {
  const base = createDefaultToneZones();
  if (!palette) {
    return base.map((z) => ({ ...z, chars: '' }));
  }

  const chars = Array.from(palette);
  const total = chars.length;
  const count = base.length;

  return base.map((zone, idx) => {
    const start = Math.floor((idx * total) / count);
    const end = Math.floor(((idx + 1) * total) / count);
    return {
      ...zone,
      chars: start < end ? chars.slice(start, end).join('') : '',
    };
  });
}

export function createHackerDefaultSettings(): VideoEffectSettings {
  return {
    activePreset: 'hacker',
    backgroundColor: VIDEO_PRESETS.hacker.backgroundColor,
    shadowColor: VIDEO_PRESETS.hacker.shadowColor,
    highlightColor: VIDEO_PRESETS.hacker.highlightColor,
    charPalette: DEFAULT_CHAR_PALETTE,
    toneZones: createDefaultToneZones(),
    cellSize: 15,
    brightness: 0,
    contrast: 1.15,
    gamma: 1.0,
    blackCutoff: 0.08,
    invert: false,
    colorMode: 'gradient',
    glow: 0.15,
  };
}
