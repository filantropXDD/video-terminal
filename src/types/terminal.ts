export type VideoPresetId = 'hacker' | 'crimson' | 'sky' | 'default';

export type AppThemeId = 'hacker' | 'crimson' | 'sky' | 'default';

export type ColorMode = 'gradient' | 'monochrome';

export type SettingsTabId = 'colors' | 'characters' | 'frame' | 'theme';

export interface ToneZone {
  id: number;
  title: string;
  rangeLabel: string;
  chars: string;
}

export interface VideoEffectSettings {
  activePreset: VideoPresetId | null;
  backgroundColor: string;
  shadowColor: string;
  highlightColor: string;
  charPalette: string;
  toneZones: ToneZone[];
  cellSize: number;
  brightness: number;
  contrast: number;
  gamma: number;
  blackCutoff: number;
  invert: boolean;
  colorMode: ColorMode;
  glow: number;
}

export interface VideoPresetConfig {
  id: VideoPresetId;
  name: string;
  backgroundColor: string;
  shadowColor: string;
  highlightColor: string;
  defaultPalette: string;
}

export interface AppThemeConfig {
  id: AppThemeId;
  name: string;
  background: string;
  surface: string;
  surfaceAlt: string;
  accent: string;
  accentDim: string;
  text: string;
  textMuted: string;
  border: string;
}

export interface VideoDimensions {
  width: number;
  height: number;
}

export type ExportStatus =
  | { state: 'idle' }
  | { state: 'running'; progress: number; phase: string }
  | { state: 'completed'; url: string; blob: Blob; fileName: string; mimeType: string }
  | { state: 'failed'; message: string };
