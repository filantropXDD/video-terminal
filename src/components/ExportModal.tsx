import React, { useState } from 'react';
import { Download, ExternalLink, Share2, X } from 'lucide-react';
import { ExportStatus } from '../types/terminal';
import {
  canShareExportedVideo,
  saveExportedVideo,
  shareExportedVideo,
} from '../utils/nativeExport';

interface ExportModalProps {
  isOpen: boolean;
  status: ExportStatus;
  muteAudio: boolean;
  onToggleMuteAudio: (mute: boolean) => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  status,
  muteAudio,
  onToggleMuteAudio,
  onStartExport,
  onCancelExport,
  onClose,
}) => {
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  if (!isOpen) return null;

  const canShare = canShareExportedVideo();

  const handleDownload = async (blob: Blob, url: string, fileName: string) => {
    setActionError(null);
    setSaveNotice(null);
    try {
      const res = await saveExportedVideo(blob, url, fileName);
      if (res.savedMessage) {
        setSaveNotice(res.savedMessage);
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Не удалось сохранить видеофайл.'
      );
    }
  };

  const handleShare = async (blob: Blob, fileName: string, mimeType: string) => {
    setActionError(null);
    try {
      await shareExportedVideo(blob, fileName, mimeType);
    } catch (err) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setActionError(err.message);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-xs p-0 sm:p-4">
      <div
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border p-5 space-y-4 shadow-2xl"
        style={{
          backgroundColor: 'var(--vt-surface)',
          borderColor: 'var(--vt-border)',
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2
            className="text-sm font-bold tracking-wider uppercase"
            style={{ color: 'var(--vt-accent)' }}
          >
            Экспорт видео
          </h2>
          {status.state !== 'running' && (
            <button
              type="button"
              onClick={() => {
                setSaveNotice(null);
                setActionError(null);
                onClose();
              }}
              className="p-1.5 rounded-lg border cursor-pointer"
              style={{
                borderColor: 'var(--vt-border)',
                color: 'var(--vt-text-muted)',
              }}
              aria-label="Закрыть окно экспорта"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {status.state === 'idle' && (
          <>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--vt-text-muted)' }}>
              Видео будет обработано через WebGL2 с сохранением исходного соотношения сторон и всех выбранных настроек матрицы.
            </p>

            <label
              className="flex items-center gap-3 rounded-xl border p-3.5 cursor-pointer"
              style={{
                borderColor: 'var(--vt-border)',
                backgroundColor: 'var(--vt-bg)',
              }}
            >
              <input
                type="checkbox"
                checked={muteAudio}
                onChange={(e) => onToggleMuteAudio(e.target.checked)}
                className="w-4 h-4 accent-current"
                style={{ accentColor: 'var(--vt-accent)' }}
              />
              <span className="text-xs" style={{ color: 'var(--vt-text)' }}>
                Без звука (удалить аудиодорожку)
              </span>
            </label>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer"
                style={{
                  borderColor: 'var(--vt-border)',
                  backgroundColor: 'var(--vt-bg)',
                  color: 'var(--vt-text-muted)',
                }}
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  setSaveNotice(null);
                  setActionError(null);
                  onStartExport();
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-bold border cursor-pointer"
                style={{
                  borderColor: 'var(--vt-accent)',
                  backgroundColor: 'var(--vt-accent)',
                  color: '#000000',
                }}
              >
                Начать экспорт
              </button>
            </div>
          </>
        )}

        {status.state === 'running' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span style={{ color: 'var(--vt-text)' }}>{status.phase}</span>
              <span className="font-bold tabular-nums" style={{ color: 'var(--vt-accent)' }}>
                {status.progress}%
              </span>
            </div>

            <div
              className="w-full h-2.5 rounded-full border overflow-hidden"
              style={{
                borderColor: 'var(--vt-border)',
                backgroundColor: 'var(--vt-bg)',
              }}
            >
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${status.progress}%`,
                  backgroundColor: 'var(--vt-accent)',
                }}
              />
            </div>

            <button
              type="button"
              onClick={onCancelExport}
              className="w-full py-2.5 rounded-xl text-xs font-bold border cursor-pointer"
              style={{
                borderColor: '#FF3B5C',
                color: '#FF3B5C',
                backgroundColor: 'rgba(255, 59, 92, 0.1)',
              }}
            >
              Прервать экспорт
            </button>
          </div>
        )}

        {status.state === 'completed' && (
          <div className="space-y-3">
            <div
              className="rounded-xl border overflow-hidden bg-black"
              style={{ borderColor: 'var(--vt-border)' }}
            >
              <video
                src={status.url}
                controls
                loop
                playsInline
                className="w-full max-h-56 object-contain mx-auto"
              />
            </div>

            <div className="text-xs break-all" style={{ color: 'var(--vt-text-muted)' }}>
              Готово: <span style={{ color: 'var(--vt-accent)' }}>{status.fileName}</span>
            </div>

            {saveNotice && (
              <div className="text-[11px] break-all" style={{ color: 'var(--vt-accent)' }}>
                {saveNotice}
              </div>
            )}

            {actionError && (
              <div className="text-[11px]" style={{ color: '#FF3B5C' }}>
                {actionError}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleDownload(status.blob, status.url, status.fileName)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold border cursor-pointer whitespace-nowrap"
                style={{
                  borderColor: 'var(--vt-accent)',
                  backgroundColor: 'var(--vt-accent)',
                  color: '#000000',
                }}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Скачать</span>
              </button>

              <a
                href={status.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border whitespace-nowrap"
                style={{
                  borderColor: 'var(--vt-border)',
                  backgroundColor: 'var(--vt-bg)',
                  color: 'var(--vt-text)',
                }}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Открыть</span>
              </a>

              {canShare && (
                <button
                  type="button"
                  onClick={() => handleShare(status.blob, status.fileName, status.mimeType)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer whitespace-nowrap"
                  style={{
                    borderColor: 'var(--vt-border)',
                    backgroundColor: 'var(--vt-bg)',
                    color: 'var(--vt-text)',
                  }}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Поделиться</span>
                </button>
              )}
            </div>
          </div>
        )}

        {status.state === 'failed' && (
          <div className="space-y-3">
            <p className="text-xs" style={{ color: '#FF3B5C' }}>
              Ошибка: {status.message}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 rounded-xl text-xs border cursor-pointer"
                style={{
                  borderColor: 'var(--vt-border)',
                  backgroundColor: 'var(--vt-bg)',
                  color: 'var(--vt-text-muted)',
                }}
              >
                Закрыть
              </button>
              <button
                type="button"
                onClick={onStartExport}
                className="py-2.5 rounded-xl text-xs font-bold border cursor-pointer"
                style={{
                  borderColor: 'var(--vt-accent)',
                  backgroundColor: 'var(--vt-accent)',
                  color: '#000000',
                }}
              >
                Повторить
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
