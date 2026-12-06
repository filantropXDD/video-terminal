import { AsciiWebGLRenderer } from '../gl/AsciiWebGLRenderer';
import { ExportStatus, VideoEffectSettings } from '../types/terminal';
import { ProceduralDemoSource } from './ProceduralDemoSource';

interface ExportAudioRoute {
  ctx: AudioContext;
  gain: GainNode;
  dest: MediaStreamAudioDestinationNode;
}

const videoAudioRoutes = new WeakMap<HTMLVideoElement, ExportAudioRoute>();

export function ensureVideoAudioRoute(video: HTMLVideoElement): ExportAudioRoute {
  const existing = videoAudioRoutes.get(video);
  if (existing) return existing;

  const ctx = new AudioContext();
  const source = ctx.createMediaElementSource(video);
  const gain = ctx.createGain();
  const dest = ctx.createMediaStreamDestination();

  source.connect(gain);
  gain.connect(ctx.destination);
  source.connect(dest);

  const route: ExportAudioRoute = { ctx, gain, dest };
  videoAudioRoutes.set(video, route);
  return route;
}

export function setVideoRouteMuted(video: HTMLVideoElement, muted: boolean): void {
  const existing = videoAudioRoutes.get(video);
  if (existing) {
    existing.gain.gain.value = muted ? 0 : 1;
  } else {
    video.muted = muted;
  }
}

function pickSupportedRecorderMime(): { mimeType: string; ext: 'mp4' | 'webm' } {
  const candidates: Array<{ mime: string; ext: 'mp4' | 'webm' }> = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];

  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mime)) {
      return { mimeType: c.mime, ext: c.ext };
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export class VideoExporterController {
  private cancelled = false;
  private activeRecorder: MediaRecorder | null = null;
  private rafId = 0;

  public async exportVideo(params: {
    sourceMode: 'demo' | 'file';
    videoElement: HTMLVideoElement | null;
    demoSource?: ProceduralDemoSource | null;
    settings: VideoEffectSettings;
    muteAudio: boolean;
    sourceWidth: number;
    sourceHeight: number;
    onStatus: (status: ExportStatus) => void;
  }): Promise<void> {
    this.cancelled = false;
    const {
      sourceMode,
      videoElement,
      demoSource,
      settings,
      muteAudio,
      sourceWidth,
      sourceHeight,
      onStatus,
    } = params;

    const exportCanvas = document.createElement('canvas');
    // Limit longest edge to 1280px for reliable browser WebGL + MediaRecorder throughput while keeping exact aspect ratio
    const maxEdge = 1280;
    const scale = Math.min(1, maxEdge / Math.max(sourceWidth, sourceHeight));
    const exportW = Math.max(2, Math.round((sourceWidth * scale) / 2) * 2);
    const exportH = Math.max(2, Math.round((sourceHeight * scale) / 2) * 2);
    exportCanvas.width = exportW;
    exportCanvas.height = exportH;

    let renderer: AsciiWebGLRenderer | null = null;

    try {
      renderer = new AsciiWebGLRenderer(exportCanvas);
      const canvasStream = exportCanvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

      let previousMutedState = false;
      let previousLoopState = true;

      if (sourceMode === 'file' && videoElement) {
        previousMutedState = videoElement.muted;
        previousLoopState = videoElement.loop;

        if (!muteAudio) {
          try {
            const route = ensureVideoAudioRoute(videoElement);
            if (route.ctx.state === 'suspended') {
              await route.ctx.resume();
            }
            // Keep preview silent during export capture while preserving full audio in the stream destination
            route.gain.gain.value = 0;
            const audioTracks = route.dest.stream.getAudioTracks();
            tracks.push(...audioTracks);
          } catch {
            // Fallback gracefully if audio route cannot be captured
          }
        }
      }

      const combinedStream = new MediaStream(tracks);
      const { mimeType, ext } = pickSupportedRecorderMime();
      const recorderOptions: MediaRecorderOptions = {
        videoBitsPerSecond: 6_000_000,
      };
      if (mimeType) {
        recorderOptions.mimeType = mimeType;
      }

      const recorder = new MediaRecorder(combinedStream, recorderOptions);
      this.activeRecorder = recorder;

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunks.push(ev.data);
        }
      };

      const recordingFinished = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => {
          const finalMime = recorder.mimeType || mimeType || `video/${ext}`;
          resolve(new Blob(chunks, { type: finalMime }));
        };
        recorder.onerror = () => {
          reject(new Error('Ошибка кодирования видеопотока MediaRecorder.'));
        };
      });

      const snapshotSettings = { ...settings };
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const fileName = `VideoTerminal_${timestamp}.${ext}`;

      if (sourceMode === 'demo' && demoSource) {
        onStatus({ state: 'running', progress: 0, phase: 'Рендеринг демо-последовательности...' });
        recorder.start(200);

        const totalMs = demoSource.durationSec * 1000;
        const startTs = performance.now();

        await new Promise<void>((resolve) => {
          const step = () => {
            if (this.cancelled) {
              resolve();
              return;
            }
            const elapsed = performance.now() - startTs;
            const progress = Math.min(99, Math.round((elapsed / totalMs) * 100));
            demoSource.renderAtTime(elapsed / 1000);
            renderer?.render(demoSource.canvas, exportW, exportH, snapshotSettings);
            onStatus({
              state: 'running',
              progress,
              phase: `Рендеринг GPU кадров (${progress}%)`,
            });

            if (elapsed >= totalMs) {
              resolve();
            } else {
              this.rafId = requestAnimationFrame(step);
            }
          };
          this.rafId = requestAnimationFrame(step);
        });
      } else if (videoElement) {
        onStatus({ state: 'running', progress: 0, phase: 'Подготовка видеодорожки...' });
        videoElement.pause();
        videoElement.loop = false;
        videoElement.currentTime = 0;

        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            videoElement.removeEventListener('seeked', onSeeked);
            resolve();
          };
          videoElement.addEventListener('seeked', onSeeked);
        });

        if (this.cancelled) {
          throw new Error('Экспорт отменён пользователем.');
        }

        recorder.start(200);
        await videoElement.play();

        const duration = Math.max(0.1, videoElement.duration || 1);

        await new Promise<void>((resolve) => {
          const onEnded = () => {
            videoElement.removeEventListener('ended', onEnded);
            resolve();
          };
          videoElement.addEventListener('ended', onEnded);

          const step = () => {
            if (this.cancelled || videoElement.ended) {
              videoElement.removeEventListener('ended', onEnded);
              resolve();
              return;
            }
            renderer?.render(videoElement, exportW, exportH, snapshotSettings);
            const pct = Math.min(99, Math.round((videoElement.currentTime / duration) * 100));
            onStatus({
              state: 'running',
              progress: pct,
              phase: `Кодирование видео (${pct}%)`,
            });
            this.rafId = requestAnimationFrame(step);
          };
          this.rafId = requestAnimationFrame(step);
        });

        videoElement.pause();
        videoElement.loop = previousLoopState;
        setVideoRouteMuted(videoElement, previousMutedState);
      }

      if (this.cancelled) {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        onStatus({ state: 'idle' });
        return;
      }

      onStatus({ state: 'running', progress: 99, phase: 'Сборка контейнера файла...' });
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }

      const blob = await recordingFinished;
      const url = URL.createObjectURL(blob);

      onStatus({
        state: 'completed',
        url,
        blob,
        fileName,
        mimeType: blob.type || `video/${ext}`,
      });
    } catch (err) {
      if (!this.cancelled) {
        onStatus({
          state: 'failed',
          message: err instanceof Error ? err.message : 'Неизвестная ошибка при экспорте видео.',
        });
      }
    } finally {
      cancelAnimationFrame(this.rafId);
      this.activeRecorder = null;
      renderer?.dispose();
    }
  }

  public cancel(): void {
    this.cancelled = true;
    cancelAnimationFrame(this.rafId);
    if (this.activeRecorder && this.activeRecorder.state !== 'inactive') {
      this.activeRecorder.stop();
    }
  }
}
