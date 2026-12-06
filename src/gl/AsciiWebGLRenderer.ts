import { VideoEffectSettings } from '../types/terminal';

const ATLAS_COLS = 16;
const GLYPH_CELL_W = 64;
const GLYPH_CELL_H = 96;

const VERTEX_SHADER_SOURCE = `#version 300 es
in vec2 aPosition;
in vec2 aTexCoord;
out vec2 vTexCoord;

void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
  vTexCoord = aTexCoord;
}
`;

const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision highp float;

uniform sampler2D uTexSampler;
uniform sampler2D uAtlasSampler;

uniform vec2 uResolution;
uniform float uCellSize;
uniform float uBrightness;
uniform float uContrast;
uniform float uGamma;
uniform float uBlackCutoff;
uniform float uGlow;

uniform int uInvert;
uniform int uColorMode; // 0 = gradient, 1 = monochrome
uniform int uCharCount;
uniform int uAtlasRows;

uniform vec3 uShadowColor;
uniform vec3 uHighlightColor;
uniform vec3 uBackgroundColor;

in vec2 vTexCoord;
out vec4 fragColor;

float sampleCellLuma(vec2 cellCenterUV, vec2 cellDims) {
  vec2 stepUV = (cellDims * 0.25) / uResolution;
  vec3 c0 = texture(uTexSampler, clamp(cellCenterUV + vec2(-stepUV.x, -stepUV.y), 0.0, 1.0)).rgb;
  vec3 c1 = texture(uTexSampler, clamp(cellCenterUV + vec2( stepUV.x, -stepUV.y), 0.0, 1.0)).rgb;
  vec3 c2 = texture(uTexSampler, clamp(cellCenterUV + vec2(-stepUV.x,  stepUV.y), 0.0, 1.0)).rgb;
  vec3 c3 = texture(uTexSampler, clamp(cellCenterUV + vec2( stepUV.x,  stepUV.y), 0.0, 1.0)).rgb;
  vec3 avgRgb = (c0 + c1 + c2 + c3) * 0.25;
  return dot(avgRgb, vec3(0.2126, 0.7152, 0.0722));
}

float adjustLuma(float rawLuma) {
  float l = (rawLuma - 0.5) * uContrast + 0.5 + uBrightness;
  l = clamp(l, 0.0, 1.0);
  l = pow(l, 1.0 / max(uGamma, 0.1));
  if (uInvert == 1) {
    l = 1.0 - l;
  }
  return l;
}

float sampleGlyphMask(int charIdx, vec2 cellUV) {
  int safeCount = max(uCharCount, 1);
  int clampedIdx = clamp(charIdx, 0, safeCount - 1);
  int col = clampedIdx % 16;
  int row = clampedIdx / 16;

  // Atlas is uploaded with UNPACK_FLIP_Y_WEBGL = false (row 0 at v=0 = top of glyph),
  // while screen cellUV.y = 1.0 is top of the cell.
  vec2 insetUV = vec2(
    clamp(cellUV.x, 0.04, 0.96),
    clamp(1.0 - cellUV.y, 0.04, 0.96)
  );
  vec2 atlasUV = vec2(
    (float(col) + insetUV.x) / 16.0,
    (float(row) + insetUV.y) / float(max(uAtlasRows, 1))
  );
  return texture(uAtlasSampler, atlasUV).r;
}

float sampleGlyphGlow(int charIdx, vec2 cellUV) {
  int safeCount = max(uCharCount, 1);
  int clampedIdx = clamp(charIdx, 0, safeCount - 1);
  int col = clampedIdx % 16;
  int row = clampedIdx / 16;

  float atlasW = 16.0 * 64.0;
  float atlasH = float(max(uAtlasRows, 1)) * 96.0;
  vec2 blurOffset = vec2(2.5 / atlasW, 2.5 / atlasH);

  vec2 baseUV = vec2(
    (float(col) + clamp(cellUV.x, 0.04, 0.96)) / 16.0,
    (float(row) + clamp(1.0 - cellUV.y, 0.04, 0.96)) / float(max(uAtlasRows, 1))
  );

  float g = 0.0;
  g += texture(uAtlasSampler, baseUV + vec2(-blurOffset.x, -blurOffset.y)).r;
  g += texture(uAtlasSampler, baseUV + vec2( blurOffset.x, -blurOffset.y)).r;
  g += texture(uAtlasSampler, baseUV + vec2(-blurOffset.x,  blurOffset.y)).r;
  g += texture(uAtlasSampler, baseUV + vec2( blurOffset.x,  blurOffset.y)).r;
  return g * 0.25;
}

void main() {
  vec2 cellDims = vec2(max(4.0, uCellSize * 0.6), max(6.0, uCellSize));
  vec2 pixelPos = vTexCoord * uResolution;
  vec2 cellIndex = floor(pixelPos / cellDims);
  vec2 cellUV = fract(pixelPos / cellDims);
  vec2 cellCenterUV = clamp((cellIndex + 0.5) * cellDims / uResolution, 0.0, 1.0);

  float rawLuma = sampleCellLuma(cellCenterUV, cellDims);
  float luma = adjustLuma(rawLuma);

  if (luma <= uBlackCutoff) {
    fragColor = vec4(uBackgroundColor, 1.0);
    return;
  }

  float normLuma = clamp((luma - uBlackCutoff) / max(1.0 - uBlackCutoff, 0.001), 0.0, 1.0);
  int charIdx = int(floor(normLuma * float(max(uCharCount - 1, 1)) + 0.5));

  float glyphMask = sampleGlyphMask(charIdx, cellUV);
  vec3 glyphColor = (uColorMode == 1)
    ? uHighlightColor
    : mix(uShadowColor, uHighlightColor, normLuma);

  vec3 outColor = mix(uBackgroundColor, glyphColor, glyphMask);

  if (uGlow > 0.001) {
    float halo = sampleGlyphGlow(charIdx, cellUV);
    outColor += glyphColor * halo * uGlow * 0.65;
  }

  fragColor = vec4(clamp(outColor, 0.0, 1.0), 1.0);
}
`;

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [0, 0, 0];
  }
  const intVal = parseInt(clean, 16);
  return [
    ((intVal >> 16) & 255) / 255,
    ((intVal >> 8) & 255) / 255,
    (intVal & 255) / 255,
  ];
}

export class AsciiWebGLRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private vbo: WebGLBuffer;
  private videoTexture: WebGLTexture;
  private atlasTexture: WebGLTexture;

  private cachedPalette: string | null = null;
  private cachedCharCount = 1;
  private cachedAtlasRows = 1;

  private uniforms: {
    uTexSampler: WebGLUniformLocation | null;
    uAtlasSampler: WebGLUniformLocation | null;
    uResolution: WebGLUniformLocation | null;
    uCellSize: WebGLUniformLocation | null;
    uBrightness: WebGLUniformLocation | null;
    uContrast: WebGLUniformLocation | null;
    uGamma: WebGLUniformLocation | null;
    uBlackCutoff: WebGLUniformLocation | null;
    uGlow: WebGLUniformLocation | null;
    uInvert: WebGLUniformLocation | null;
    uColorMode: WebGLUniformLocation | null;
    uCharCount: WebGLUniformLocation | null;
    uAtlasRows: WebGLUniformLocation | null;
    uShadowColor: WebGLUniformLocation | null;
    uHighlightColor: WebGLUniformLocation | null;
    uBackgroundColor: WebGLUniformLocation | null;
  };

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
    });

    if (!gl) {
      throw new Error('WebGL2 не поддерживается в данном браузере.');
    }

    this.gl = gl;
    this.program = this.createProgram(VERTEX_SHADER_SOURCE, FRAGMENT_SHADER_SOURCE);

    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    const videoTexture = gl.createTexture();
    const atlasTexture = gl.createTexture();

    if (!vao || !vbo || !videoTexture || !atlasTexture) {
      throw new Error('Не удалось инициализировать буферы и текстуры WebGL2.');
    }

    this.vao = vao;
    this.vbo = vbo;
    this.videoTexture = videoTexture;
    this.atlasTexture = atlasTexture;

    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);

    // Interleaved: pos.x, pos.y, uv.x, uv.y
    const quadData = new Float32Array([
      -1, -1, 0, 0,
       1, -1, 1, 0,
      -1,  1, 0, 1,
       1,  1, 1, 1,
    ]);
    gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(this.program, 'aPosition');
    const texLoc = gl.getAttribLocation(this.program, 'aTexCoord');

    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);

    gl.enableVertexAttribArray(texLoc);
    gl.vertexAttribPointer(texLoc, 2, gl.FLOAT, false, 16, 8);

    gl.bindVertexArray(null);

    this.configureTexture(this.videoTexture, gl.LINEAR);
    this.configureTexture(this.atlasTexture, gl.LINEAR);

    this.uniforms = {
      uTexSampler: gl.getUniformLocation(this.program, 'uTexSampler'),
      uAtlasSampler: gl.getUniformLocation(this.program, 'uAtlasSampler'),
      uResolution: gl.getUniformLocation(this.program, 'uResolution'),
      uCellSize: gl.getUniformLocation(this.program, 'uCellSize'),
      uBrightness: gl.getUniformLocation(this.program, 'uBrightness'),
      uContrast: gl.getUniformLocation(this.program, 'uContrast'),
      uGamma: gl.getUniformLocation(this.program, 'uGamma'),
      uBlackCutoff: gl.getUniformLocation(this.program, 'uBlackCutoff'),
      uGlow: gl.getUniformLocation(this.program, 'uGlow'),
      uInvert: gl.getUniformLocation(this.program, 'uInvert'),
      uColorMode: gl.getUniformLocation(this.program, 'uColorMode'),
      uCharCount: gl.getUniformLocation(this.program, 'uCharCount'),
      uAtlasRows: gl.getUniformLocation(this.program, 'uAtlasRows'),
      uShadowColor: gl.getUniformLocation(this.program, 'uShadowColor'),
      uHighlightColor: gl.getUniformLocation(this.program, 'uHighlightColor'),
      uBackgroundColor: gl.getUniformLocation(this.program, 'uBackgroundColor'),
    };
  }

  public render(
    source: HTMLVideoElement | HTMLCanvasElement,
    width: number,
    height: number,
    settings: VideoEffectSettings
  ): void {
    const gl = this.gl;
    const safeW = Math.max(1, Math.round(width));
    const safeH = Math.max(1, Math.round(height));

    if (this.canvas.width !== safeW || this.canvas.height !== safeH) {
      this.canvas.width = safeW;
      this.canvas.height = safeH;
    }

    if (source instanceof HTMLVideoElement && source.readyState < 2) {
      return;
    }

    this.ensureAtlasUpToDate(settings.charPalette);

    gl.viewport(0, 0, safeW, safeH);
    gl.useProgram(this.program);

    // Upload video/canvas frame (flip Y so uv (0,0) = bottom-left)
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.videoTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

    // Bind glyph atlas
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTexture);

    gl.uniform1i(this.uniforms.uTexSampler, 0);
    gl.uniform1i(this.uniforms.uAtlasSampler, 1);
    gl.uniform2f(this.uniforms.uResolution, safeW, safeH);
    gl.uniform1f(this.uniforms.uCellSize, settings.cellSize);
    gl.uniform1f(this.uniforms.uBrightness, settings.brightness);
    gl.uniform1f(this.uniforms.uContrast, settings.contrast);
    gl.uniform1f(this.uniforms.uGamma, settings.gamma);
    gl.uniform1f(this.uniforms.uBlackCutoff, settings.blackCutoff);
    gl.uniform1f(this.uniforms.uGlow, settings.glow);

    gl.uniform1i(this.uniforms.uInvert, settings.invert ? 1 : 0);
    gl.uniform1i(this.uniforms.uColorMode, settings.colorMode === 'monochrome' ? 1 : 0);
    gl.uniform1i(this.uniforms.uCharCount, this.cachedCharCount);
    gl.uniform1i(this.uniforms.uAtlasRows, this.cachedAtlasRows);

    const [sr, sg, sb] = hexToRgbTuple(settings.shadowColor);
    const [hr, hg, hb] = hexToRgbTuple(settings.highlightColor);
    const [br, bg, bb] = hexToRgbTuple(settings.backgroundColor);

    gl.uniform3f(this.uniforms.uShadowColor, sr, sg, sb);
    gl.uniform3f(this.uniforms.uHighlightColor, hr, hg, hb);
    gl.uniform3f(this.uniforms.uBackgroundColor, br, bg, bb);

    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }

  public dispose(): void {
    const gl = this.gl;
    gl.deleteTexture(this.videoTexture);
    gl.deleteTexture(this.atlasTexture);
    gl.deleteBuffer(this.vbo);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }

  private ensureAtlasUpToDate(palette: string): void {
    const safePalette = palette.length > 0 ? palette : ' ';
    if (safePalette === this.cachedPalette) return;

    const glyphs = Array.from(safePalette);
    const count = glyphs.length;
    const rows = Math.max(1, Math.ceil(count / ATLAS_COLS));

    const atlasCanvas = document.createElement('canvas');
    atlasCanvas.width = ATLAS_COLS * GLYPH_CELL_W;
    atlasCanvas.height = rows * GLYPH_CELL_H;

    const ctx = atlasCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, atlasCanvas.width, atlasCanvas.height);

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontSize = Math.round(GLYPH_CELL_H * 0.78);
    ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;

    glyphs.forEach((symbol, index) => {
      if (symbol.trim() === '') return;
      const col = index % ATLAS_COLS;
      const row = Math.floor(index / ATLAS_COLS);
      const cx = col * GLYPH_CELL_W + GLYPH_CELL_W / 2;
      const cy = row * GLYPH_CELL_H + GLYPH_CELL_H / 2 + 2;

      const measuredW = ctx.measureText(symbol).width;
      const maxAllowed = GLYPH_CELL_W * 0.88;
      if (measuredW > maxAllowed && measuredW > 0) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(maxAllowed / measuredW, 1);
        ctx.fillText(symbol, 0, 0);
        ctx.restore();
      } else {
        ctx.fillText(symbol, cx, cy);
      }
    });

    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.atlasTexture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas);

    this.cachedPalette = safePalette;
    this.cachedCharCount = count;
    this.cachedAtlasRows = rows;
  }

  private configureTexture(tex: WebGLTexture, filter: number): void {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);
  }

  private createProgram(vsSource: string, fsSource: string): WebGLProgram {
    const gl = this.gl;
    const vs = this.compileShader(gl.VERTEX_SHADER, vsSource);
    const fs = this.compileShader(gl.FRAGMENT_SHADER, fsSource);

    const program = gl.createProgram();
    if (!program) {
      throw new Error('Не удалось создать шейдерную программу WebGL2.');
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program) || 'Unknown link error';
      gl.deleteProgram(program);
      throw new Error(`Ошибка линковки GLSL: ${log}`);
    }

    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return program;
  }

  private compileShader(type: number, source: string): WebGLShader {
    const gl = this.gl;
    const shader = gl.createShader(type);
    if (!shader) {
      throw new Error('Не удалось создать шейдер.');
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader) || 'Unknown compile error';
      gl.deleteShader(shader);
      throw new Error(`Ошибка компиляции GLSL: ${log}`);
    }
    return shader;
  }
}
