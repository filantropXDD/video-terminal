export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return Math.max(1, x);
}

export function formatAspectRatio(width: number, height: number): string {
  if (width <= 0 || height <= 0) return '16:9';
  const d = gcd(width, height);
  const rw = width / d;
  const rh = height / d;

  let ratioLabel: string;
  if (rw <= 32 && rh <= 32) {
    ratioLabel = `${rw}:${rh}`;
  } else {
    const dec = width / height;
    if (Math.abs(dec - 16 / 9) < 0.04) ratioLabel = '16:9';
    else if (Math.abs(dec - 9 / 16) < 0.04) ratioLabel = '9:16';
    else if (Math.abs(dec - 4 / 3) < 0.04) ratioLabel = '4:3';
    else if (Math.abs(dec - 3 / 4) < 0.04) ratioLabel = '3:4';
    else if (Math.abs(dec - 1) < 0.04) ratioLabel = '1:1';
    else ratioLabel = `${dec.toFixed(2)}:1`;
  }

  return `${ratioLabel} · ${width}×${height}`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return { r: 0, g: 0, b: 0 };
  }
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function isValidHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim());
}
