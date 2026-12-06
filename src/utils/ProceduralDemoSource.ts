/**
 * Процедурный 3D-демо источник (силуэт вращающегося освещённого черепа на чёрном фоне),
 * воспроизводящий визуальный стиль прикреплённых референсов сразу после запуска приложения.
 */
export class ProceduralDemoSource {
  public readonly canvas: HTMLCanvasElement;
  public readonly width = 640;
  public readonly height = 560;
  public readonly durationSec = 10;

  private ctx: CanvasRenderingContext2D;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas context unavailable');
    }
    this.ctx = ctx;
  }

  public renderAtTime(timeSec: number): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const t = (timeSec % this.durationSec) / this.durationSec;
    const angle = Math.sin(t * Math.PI * 2) * 0.42; // Поворот влево-вправо ~ +/- 24 deg
    const bob = Math.sin(t * Math.PI * 4) * 5;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2 + bob);

    const yawShift = Math.sin(angle) * 58;
    const sideScale = 1 - Math.abs(Math.sin(angle)) * 0.14;

    // 1. Свод черепа (Cranium) с объёмным верхне-фронтальным освещением
    const craniumGrad = ctx.createRadialGradient(
      yawShift * 0.55 - 24,
      -105,
      18,
      yawShift * 0.25,
      -42,
      205
    );
    craniumGrad.addColorStop(0.0, '#FFFFFF');
    craniumGrad.addColorStop(0.32, '#CFCFCF');
    craniumGrad.addColorStop(0.68, '#5E5E5E');
    craniumGrad.addColorStop(0.92, '#1A1A1A');
    craniumGrad.addColorStop(1.0, '#000000');

    ctx.fillStyle = craniumGrad;
    ctx.beginPath();
    ctx.ellipse(0, -45, 168 * sideScale, 175, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Скулы и верхняя челюсть (Zygomatic / Maxilla)
    const faceGrad = ctx.createRadialGradient(
      yawShift * 0.7 - 16,
      20,
      12,
      yawShift * 0.4,
      48,
      148
    );
    faceGrad.addColorStop(0.0, '#EAEAEA');
    faceGrad.addColorStop(0.42, '#9A9A9A');
    faceGrad.addColorStop(0.8, '#303030');
    faceGrad.addColorStop(1.0, '#000000');

    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.ellipse(yawShift * 0.3, 45, 128 * sideScale, 112, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. Нижняя челюсть / подбородок (Mandible)
    const jawGrad = ctx.createRadialGradient(
      yawShift * 0.85,
      126,
      8,
      yawShift * 0.55,
      142,
      96
    );
    jawGrad.addColorStop(0.0, '#DCDCDC');
    jawGrad.addColorStop(0.48, '#7A7A7A');
    jawGrad.addColorStop(0.88, '#1E1E1E');
    jawGrad.addColorStop(1.0, '#000000');

    ctx.fillStyle = jawGrad;
    ctx.beginPath();
    ctx.roundRect(
      yawShift * 0.55 - 78 * sideScale,
      88,
      156 * sideScale,
      118,
      [26, 26, 48, 48]
    );
    ctx.fill();

    // 4. Глубокие глазницы (Orbits)
    const drawOrbit = (ox: number, oy: number, rx: number, ry: number, tilt: number) => {
      const grad = ctx.createRadialGradient(ox, oy, 4, ox, oy, rx * 1.15);
      grad.addColorStop(0.0, '#000000');
      grad.addColorStop(0.62, '#0A0A0A');
      grad.addColorStop(0.88, '#2C2C2C');
      grad.addColorStop(1.0, 'rgba(0,0,0,0)');

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(tilt);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const orbitScaleL = 1 - Math.max(0, -Math.sin(angle)) * 0.3;
    const orbitScaleR = 1 - Math.max(0, Math.sin(angle)) * 0.3;
    drawOrbit(yawShift * 0.72 - 58 * sideScale, -8, 40 * orbitScaleL, 34, -0.14);
    drawOrbit(yawShift * 0.72 + 58 * sideScale, -8, 40 * orbitScaleR, 34, 0.14);

    // 5. Носовая полость (Nasal cavity)
    const noseGrad = ctx.createRadialGradient(
      yawShift * 0.88,
      54,
      2,
      yawShift * 0.88,
      52,
      36
    );
    noseGrad.addColorStop(0.0, '#000000');
    noseGrad.addColorStop(0.65, '#111111');
    noseGrad.addColorStop(1.0, 'rgba(0,0,0,0)');

    ctx.fillStyle = noseGrad;
    ctx.beginPath();
    ctx.moveTo(yawShift * 0.88, 22);
    ctx.lineTo(yawShift * 0.88 - 22 * sideScale, 74);
    ctx.quadraticCurveTo(yawShift * 0.88, 82, yawShift * 0.88 + 22 * sideScale, 74);
    ctx.closePath();
    ctx.fill();

    // 6. Текстура зубного ряда (Teeth shadow grid)
    ctx.fillStyle = '#0D0D0D';
    ctx.fillRect(yawShift * 0.65 - 56 * sideScale, 128, 112 * sideScale, 14);
    ctx.fillStyle = '#C8C8C8';
    const toothCount = 7;
    const teethSpan = 104 * sideScale;
    const toothW = teethSpan / toothCount;
    for (let i = 0; i < toothCount; i++) {
      const tx = yawShift * 0.65 - teethSpan / 2 + i * toothW + 2;
      ctx.fillRect(tx, 120, Math.max(4, toothW - 4), 26);
    }

    // 7. Контровой блик на лбу для выраженной игры символов $ @ & #
    const highlightGrad = ctx.createRadialGradient(
      yawShift * 0.6 - 18,
      -128,
      6,
      yawShift * 0.6 - 18,
      -128,
      86
    );
    highlightGrad.addColorStop(0.0, 'rgba(255,255,255,0.92)');
    highlightGrad.addColorStop(0.5, 'rgba(255,255,255,0.28)');
    highlightGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = highlightGrad;
    ctx.beginPath();
    ctx.arc(yawShift * 0.6 - 18, -128, 86, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
