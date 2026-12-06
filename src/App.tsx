import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Film,
  Paintbrush,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Type,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ExportModal } from './components/ExportModal';
import { ModalSectionId, SettingsModal } from './components/SettingsModal';
import {
  APP_THEMES,
  combineZonesToPalette,
  createHackerDefaultSettings,
  splitPaletteToZones,
  VIDEO_PRESETS,
} from './constants/presets';
import { AsciiWebGLRenderer } from './gl/AsciiWebGLRenderer';
import {
  AppThemeId,
  ExportStatus,
  VideoDimensions,
  VideoEffectSettings,
  VideoPresetId,
} from './types/terminal';
import { formatAspectRatio, formatDuration } from './utils/format';
import { setVideoRouteMuted, VideoExporterController } from './utils/VideoExporter';

export default function App() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoFileName, setVideoFileName] = useState<string>('');
  const [dimensions, setDimensions] = useState<VideoDimensions>({ width: 16, height: 9 });

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);

  const [settings, setSettings] = useState<VideoEffectSettings>(() =>
    createHackerDefaultSettings()
  );
  const [appThemeId, setAppThemeId] = useState<AppThemeId>('hacker');
  const [syncThemeWithPreset, setSyncThemeWithPreset] = useState<boolean>(false);

  const [activeModalSection, setActiveModalSection] = useState<ModalSectionId | null>(null);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);
  const [exportMuteAudio, setExportMuteAudio] = useState<boolean>(false);
  const [exportStatus, setExportStatus] = useState<ExportStatus>({ state: 'idle' });
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const rendererRef = useRef<AsciiWebGLRenderer | null>(null);
  const exporterRef = useRef<VideoExporterController | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const dimensionsRef = useRef(dimensions);
  dimensionsRef.current = dimensions;

  const effectiveThemeId: AppThemeId = useMemo(() => {
    if (syncThemeWithPreset && settings.activePreset) {
      return settings.activePreset;
    }
    return appThemeId;
  }, [syncThemeWithPreset, settings.activePreset, appThemeId]);

  const themeVars = useMemo(() => {
    const t = APP_THEMES[effectiveThemeId];
    return {
      '--vt-bg': t.background,
      '--vt-surface': t.surface,
      '--vt-surface-alt': t.surfaceAlt,
      '--vt-accent': t.accent,
      '--vt-accent-dim': t.accentDim,
      '--vt-text': t.text,
      '--vt-text-muted': t.textMuted,
      '--vt-border': t.border,
    } as React.CSSProperties;
  }, [effectiveThemeId]);

  useEffect(() => {
    const t = APP_THEMES[effectiveThemeId];
    const root = document.documentElement;
    root.style.setProperty('--vt-bg', t.background);
    root.style.setProperty('--vt-surface', t.surface);
    root.style.setProperty('--vt-surface-alt', t.surfaceAlt);
    root.style.setProperty('--vt-accent', t.accent);
    root.style.setProperty('--vt-accent-dim', t.accentDim);
    root.style.setProperty('--vt-text', t.text);
    root.style.setProperty('--vt-text-muted', t.textMuted);
    root.style.setProperty('--vt-border', t.border);
  }, [effectiveThemeId]);

  // Initialize WebGL2 renderer only when Editor screen is active
  useEffect(() => {
    if (!videoUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    setWebglError(null);
    try {
      rendererRef.current = new AsciiWebGLRenderer(canvas);
      exporterRef.current = new VideoExporterController();
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'Не удалось инициализировать WebGL2 шейдер.'
      );
      return;
    }

    let rafId = 0;
    let lastUiSync = 0;

    const tick = (now: number) => {
      const renderer = rendererRef.current;
      const video = videoRef.current;
      const dims = dimensionsRef.current;

      if (renderer && video && video.readyState >= 2) {
        renderer.render(video, dims.width, dims.height, settingsRef.current);
        if (now - lastUiSync > 80) {
          setCurrentTime(video.currentTime);
          lastUiSync = now;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      exporterRef.current?.cancel();
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, [videoUrl]);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  const loadVideoFile = useCallback((file: File) => {
    if (!file.type.startsWith('video/')) return;
    const nextUrl = URL.createObjectURL(file);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    setVideoFileName(file.name);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(true);
    setActiveModalSection(null);
  }, []);

  const handleBackToStart = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      video.pause();
    }
    exporterRef.current?.cancel();
    setExportStatus({ state: 'idle' });
    setIsExportOpen(false);
    setActiveModalSection(null);
    setIsPlaying(false);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setVideoFileName('');
  }, []);

  const handleTogglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, []);

  const handleSeek = useCallback((nextTime: number) => {
    const video = videoRef.current;
    if (!video) return;
    const clamped = Math.max(0, Math.min(video.duration || 0, nextTime));
    video.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      const video = videoRef.current;
      if (video) {
        setVideoRouteMuted(video, next);
      }
      return next;
    });
  }, []);

  const handleSelectPreset = useCallback((presetId: VideoPresetId) => {
    const preset = VIDEO_PRESETS[presetId];
    setSettings((prev) => ({
      ...prev,
      activePreset: presetId,
      backgroundColor: preset.backgroundColor,
      shadowColor: preset.shadowColor,
      highlightColor: preset.highlightColor,
    }));
  }, []);

  const handleResetVideoSettings = useCallback(() => {
    setSettings(createHackerDefaultSettings());
  }, []);

  const handleResetAll = useCallback(() => {
    setSettings(createHackerDefaultSettings());
    setAppThemeId('hacker');
    setSyncThemeWithPreset(false);
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<VideoEffectSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handlePaletteChange = useCallback((palette: string) => {
    setSettings((prev) => ({
      ...prev,
      charPalette: palette,
      toneZones: splitPaletteToZones(palette),
    }));
  }, []);

  const handleZoneCharsChange = useCallback((zoneId: number, chars: string) => {
    setSettings((prev) => {
      const nextZones = prev.toneZones.map((z) =>
        z.id === zoneId ? { ...z, chars } : z
      );
      return {
        ...prev,
        toneZones: nextZones,
        charPalette: combineZonesToPalette(nextZones),
      };
    });
  }, []);

  const handleStartExport = useCallback(() => {
    const exporter = exporterRef.current;
    const video = videoRef.current;
    if (!exporter || !video) return;

    setIsPlaying(false);
    void exporter.exportVideo({
      sourceMode: 'file',
      videoElement: video,
      settings,
      muteAudio: exportMuteAudio,
      sourceWidth: dimensions.width,
      sourceHeight: dimensions.height,
      onStatus: setExportStatus,
    });
  }, [settings, exportMuteAudio, dimensions]);

  const handleCancelExport = useCallback(() => {
    exporterRef.current?.cancel();
    setExportStatus({ state: 'idle' });
  }, []);

  const handleCloseExport = useCallback(() => {
    if (exportStatus.state === 'completed') {
      URL.revokeObjectURL(exportStatus.url);
    }
    setExportStatus({ state: 'idle' });
    setIsExportOpen(false);
  }, [exportStatus]);

  return (
    <div
      style={themeVars}
      className="min-h-screen flex flex-col overflow-x-hidden"
    >
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) loadVideoFile(file);
          e.target.value = '';
        }}
      />

      {/* Hidden Video Source */}
      {videoUrl && (
        <video
          ref={videoRef}
          src={videoUrl}
          playsInline
          loop
          muted={isMuted}
          crossOrigin="anonymous"
          className="hidden"
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            if (v.videoWidth > 0 && v.videoHeight > 0) {
              setDimensions({ width: v.videoWidth, height: v.videoHeight });
            }
            setDuration(v.duration || 0);
            setVideoRouteMuted(v, isMuted);
            void v.play().catch(() => setIsPlaying(false));
          }}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
        />
      )}

      {/* ===================================================================== */}
      {/* 1. СТАРТОВЫЙ ЭКРАН (пока видео не выбрано)                           */}
      {/* ===================================================================== */}
      {!videoUrl ? (
        <div
          className="min-h-screen flex flex-col justify-between px-5 py-8 transition-colors"
          style={{ backgroundColor: 'var(--vt-bg)' }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingFile(false);
            const file = e.dataTransfer.files?.[0];
            if (file) loadVideoFile(file);
          }}
        >
          {/* Top-right Settings Gear Button */}
          <div className="w-full flex items-center justify-end shrink-0">
            <button
              type="button"
              onClick={() => setActiveModalSection('app-settings')}
              className="w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-colors hover:opacity-90"
              style={{
                borderColor: 'var(--vt-border)',
                backgroundColor: 'var(--vt-surface)',
                color: 'var(--vt-accent)',
              }}
              aria-label="Настройки"
              title="Настройки"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>

          {/* Center Hero + Single Select Video Button */}
          <main className="w-full max-w-md mx-auto flex flex-col items-center text-center">
            <div
              className="w-full rounded-2xl border p-7 sm:p-9 space-y-6 transition-colors"
              style={{
                backgroundColor: 'var(--vt-surface)',
                borderColor: isDraggingFile ? 'var(--vt-accent)' : 'var(--vt-border)',
              }}
            >
              <div className="space-y-3">
                <h1
                  className="text-xl sm:text-2xl font-bold tracking-wider uppercase break-words"
                  style={{ color: 'var(--vt-accent)' }}
                >
                  &gt; VIDEO TERMINAL_
                </h1>
                <p
                  className="text-xs sm:text-sm leading-relaxed"
                  style={{ color: 'var(--vt-text-muted)' }}
                >
                  Преобразование любого видео в матрицу ASCII и Unicode символов в реальном времени.
                </p>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl text-sm font-bold cursor-pointer transition-transform active:scale-[0.99]"
                  style={{
                    backgroundColor: 'var(--vt-accent)',
                    color: '#000000',
                  }}
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Выбрать видео</span>
                </button>
              </div>
            </div>
          </main>

          {/* Bottom spacer for vertical balance */}
          <div className="h-10 shrink-0" />
        </div>
      ) : (
        /* =================================================================== */
        /* 2. ЭКРАН РЕДАКТОРА (после выбора видео)                             */
        /* =================================================================== */
        <div
          className="min-h-screen flex flex-col"
          style={{ backgroundColor: 'var(--vt-bg)' }}
        >
          {/* Compact Non-Clipping Header */}
          <header
            className="flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 border-b shrink-0"
            style={{
              backgroundColor: 'var(--vt-surface)',
              borderColor: 'var(--vt-border)',
            }}
          >
            <button
              type="button"
              onClick={handleBackToStart}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl border cursor-pointer shrink-0"
              style={{
                borderColor: 'var(--vt-border)',
                backgroundColor: 'var(--vt-bg)',
                color: 'var(--vt-text)',
              }}
              aria-label="Вернуться на стартовый экран"
              title="Назад на стартовый экран"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <h1
              className="text-xs sm:text-base font-bold tracking-wider uppercase whitespace-nowrap text-center flex-1 min-w-0"
              style={{ color: 'var(--vt-accent)' }}
            >
              VIDEO TERMINAL
            </h1>

            <button
              type="button"
              onClick={() => setIsExportOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 h-9 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              style={{
                backgroundColor: 'var(--vt-accent)',
                color: '#000000',
              }}
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Экспорт</span>
            </button>
          </header>

          {/* Main Centered Workspace */}
          <main className="flex-1 w-full max-w-4xl mx-auto flex flex-col justify-between gap-3 px-3 sm:px-5 py-3 sm:py-4">
            {/* Video Preview Container */}
            <div className="flex-1 flex flex-col items-center justify-center gap-2 min-h-[240px]">
              <div
                className="relative w-full flex items-center justify-center rounded-2xl border bg-black overflow-hidden p-2 sm:p-3"
                style={{
                  borderColor: 'var(--vt-border)',
                  maxHeight: '54vh',
                }}
              >
                {webglError ? (
                  <div className="p-6 text-xs text-center" style={{ color: '#FF3B5C' }}>
                    {webglError}
                  </div>
                ) : (
                  <div
                    className="relative flex items-center justify-center max-w-full"
                    style={{
                      aspectRatio: `${dimensions.width} / ${dimensions.height}`,
                      maxHeight: 'calc(54vh - 24px)',
                      width:
                        dimensions.width >= dimensions.height ? '100%' : 'auto',
                      height:
                        dimensions.height > dimensions.width
                          ? 'calc(54vh - 24px)'
                          : 'auto',
                    }}
                  >
                    <canvas
                      ref={canvasRef}
                      className="w-full h-full block object-contain rounded-lg"
                    />
                  </div>
                )}
              </div>

              {/* Clean File Info & Change Video Action */}
              <div className="w-full flex items-center justify-between gap-3 px-1 text-[11px]">
                <span
                  className="truncate font-terminal"
                  style={{ color: 'var(--vt-text-muted)' }}
                >
                  {videoFileName} · {formatAspectRatio(dimensions.width, dimensions.height)}
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 font-semibold cursor-pointer whitespace-nowrap shrink-0 hover:underline"
                  style={{ color: 'var(--vt-accent)' }}
                >
                  <Film className="w-3 h-3" />
                  <span>Другое видео</span>
                </button>
              </div>
            </div>

            {/* Compact Player Transport Bar */}
            <div
              className="rounded-xl border px-3 py-2 flex items-center gap-2.5 sm:gap-3"
              style={{
                backgroundColor: 'var(--vt-surface)',
                borderColor: 'var(--vt-border)',
              }}
            >
              <button
                type="button"
                onClick={handleTogglePlay}
                className="w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer shrink-0"
                style={{
                  borderColor: 'var(--vt-border)',
                  backgroundColor: 'var(--vt-bg)',
                  color: 'var(--vt-accent)',
                }}
                aria-label={isPlaying ? 'Пауза' : 'Воспроизвести'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <span
                className="text-[11px] sm:text-xs font-terminal tabular-nums shrink-0"
                style={{ color: 'var(--vt-text)' }}
              >
                {formatDuration(currentTime)}
              </span>

              <input
                type="range"
                min={0}
                max={Math.max(0.1, duration)}
                step={0.05}
                value={Math.min(currentTime, Math.max(0.1, duration))}
                onChange={(e) => handleSeek(Number(e.target.value))}
                aria-label="Перемотка видео"
                className="vt-slider flex-1 min-w-0"
              />

              <span
                className="text-[11px] sm:text-xs font-terminal tabular-nums shrink-0"
                style={{ color: 'var(--vt-text-muted)' }}
              >
                {formatDuration(duration)}
              </span>

              <button
                type="button"
                onClick={handleToggleMute}
                className="w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer shrink-0"
                style={{
                  borderColor: 'var(--vt-border)',
                  backgroundColor: 'var(--vt-bg)',
                  color: 'var(--vt-text)',
                }}
                aria-label={isMuted ? 'Включить звук' : 'Выключить звук'}
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* 4 Equal Preset Buttons in One Row (never clips on narrow screens) */}
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {(Object.keys(VIDEO_PRESETS) as VideoPresetId[]).map((presetId) => {
                const preset = VIDEO_PRESETS[presetId];
                const selected = settings.activePreset === presetId;
                return (
                  <button
                    key={presetId}
                    type="button"
                    onClick={() => handleSelectPreset(presetId)}
                    className="min-w-0 flex items-center justify-center gap-1.5 px-1.5 sm:px-3 py-2.5 rounded-xl border text-[11px] sm:text-xs font-semibold cursor-pointer transition-colors"
                    style={{
                      borderColor: selected ? 'var(--vt-accent)' : 'var(--vt-border)',
                      backgroundColor: selected
                        ? 'var(--vt-accent-dim)'
                        : 'var(--vt-surface)',
                      color: selected ? 'var(--vt-accent)' : 'var(--vt-text)',
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: preset.highlightColor }}
                    />
                    <span className="truncate">{preset.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Section Action Cards + Reset */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pb-1">
              <SectionCardButton
                icon={<Palette className="w-4 h-4 shrink-0" />}
                label="Цвета"
                onClick={() => setActiveModalSection('colors')}
              />
              <SectionCardButton
                icon={<Type className="w-4 h-4 shrink-0" />}
                label="Символы и тени"
                onClick={() => setActiveModalSection('characters')}
              />
              <SectionCardButton
                icon={<SlidersHorizontal className="w-4 h-4 shrink-0" />}
                label="Параметры кадра"
                onClick={() => setActiveModalSection('frame')}
              />
              <SectionCardButton
                icon={<Paintbrush className="w-4 h-4 shrink-0" />}
                label="Тема интерфейса"
                onClick={() => setActiveModalSection('theme')}
              />
              <button
                type="button"
                onClick={handleResetVideoSettings}
                className="col-span-2 sm:col-span-1 flex items-center justify-center gap-2 px-3 py-3 rounded-xl border text-xs font-bold cursor-pointer transition-colors"
                style={{
                  borderColor: 'rgba(255, 59, 92, 0.45)',
                  backgroundColor: 'rgba(255, 59, 92, 0.08)',
                  color: '#FF3B5C',
                }}
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Reset</span>
              </button>
            </div>
          </main>
        </div>
      )}

      {/* Dedicated Modal / Bottom Sheet for each settings section */}
      <SettingsModal
        section={activeModalSection}
        settings={settings}
        effectiveAppTheme={effectiveThemeId}
        syncThemeWithPreset={syncThemeWithPreset}
        onClose={() => setActiveModalSection(null)}
        onUpdateSettings={handleUpdateSettings}
        onPaletteChange={handlePaletteChange}
        onZoneCharsChange={handleZoneCharsChange}
        onSelectAppTheme={(id) => {
          setSyncThemeWithPreset(false);
          setAppThemeId(id);
        }}
        onToggleSyncTheme={setSyncThemeWithPreset}
        onResetAll={handleResetAll}
      />

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportOpen}
        status={exportStatus}
        muteAudio={exportMuteAudio}
        onToggleMuteAudio={setExportMuteAudio}
        onStartExport={handleStartExport}
        onCancelExport={handleCancelExport}
        onClose={handleCloseExport}
      />
    </div>
  );
}

interface SectionCardButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}

const SectionCardButton: React.FC<SectionCardButtonProps> = ({
  icon,
  label,
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-center gap-2 px-3 py-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors hover:opacity-90"
      style={{
        borderColor: 'var(--vt-border)',
        backgroundColor: 'var(--vt-surface)',
        color: 'var(--vt-text)',
      }}
    >
      <span style={{ color: 'var(--vt-accent)' }}>{icon}</span>
      <span className="truncate">{label}</span>
    </button>
  );
};
