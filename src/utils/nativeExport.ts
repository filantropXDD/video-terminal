import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Не удалось преобразовать файл в Base64.'));
        return;
      }
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error('Ошибка чтения экспортированного файла.'));
    reader.readAsDataURL(blob);
  });
}

export async function saveExportedVideo(
  blob: Blob,
  objectUrl: string,
  fileName: string
): Promise<{ savedMessage?: string }> {
  if (Capacitor.isNativePlatform()) {
    const base64 = await blobToBase64(blob);
    try {
      await Filesystem.requestPermissions();
    } catch {
      // Ignore on Android 11+ where scoped Documents write doesn't require permission
    }

    const writeResult = await Filesystem.writeFile({
      path: `VideoTerminal/${fileName}`,
      data: base64,
      directory: Directory.Documents,
      recursive: true,
    });

    return {
      savedMessage: `Сохранено в Документы/VideoTerminal (${writeResult.uri})`,
    };
  }

  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return {};
}

export async function shareExportedVideo(
  blob: Blob,
  fileName: string,
  mimeType: string
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const base64 = await blobToBase64(blob);
    const cached = await Filesystem.writeFile({
      path: fileName,
      data: base64,
      directory: Directory.Cache,
    });
    await Share.share({
      title: 'Video Terminal',
      files: [cached.uri],
      dialogTitle: 'Поделиться видео',
    });
    return;
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const file = new File([blob], fileName, { type: mimeType });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: 'Video Terminal',
        files: [file],
      });
    }
  }
}

export function canShareExportedVideo(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}
