import { sampleColormap } from './colormaps.ts';
import { createScale } from './scales.ts';
import type { AxisConfig, ColormapName, NumericArray, Padding, Viewport2D } from './types.ts';
import type { VizTheme } from './theme.ts';

export interface ScatterRenderOptions {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dpr?: number;
  x: NumericArray;
  y: NumericArray;
  values?: NumericArray;
  colormap?: ColormapName;
  color?: string;
  pointSize?: number;
  opacity?: number;
  viewport: Viewport2D;
  theme: VizTheme;
  padding?: Padding;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
}

export class WebGLScatterRenderer {
  private glCanvas: HTMLCanvasElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private positionBuffer: WebGLBuffer | null = null;
  private colorBuffer: WebGLBuffer | null = null;
  public readonly isWebGL2: boolean = false;

  constructor() {
    if (typeof document === 'undefined') return;
    try {
      this.glCanvas = document.createElement('canvas');
      this.gl = this.glCanvas.getContext('webgl2', { antialias: true, alpha: true });
      if (this.gl) {
        this.isWebGL2 = true;
        this.initShaders();
      }
    } catch {
      this.isWebGL2 = false;
    }
  }

  private initShaders(): void {
    if (!this.gl) return;
    const gl = this.gl;

    const vsSource = `#version 300 es
      in vec2 a_position;
      in vec4 a_color;
      uniform vec2 u_resolution;
      uniform vec2 u_viewportMin;
      uniform vec2 u_viewportMax;
      uniform float u_pointSize;
      out vec4 v_color;

      void main() {
        // Map data to NDC [-1, 1]
        vec2 normalized = (a_position - u_viewportMin) / (u_viewportMax - u_viewportMin);
        vec2 clipSpace = normalized * 2.0 - vec2(1.0, 1.0);
        gl_Position = vec4(clipSpace, 0.0, 1.0);
        gl_PointSize = u_pointSize;
        v_color = a_color;
      }
    `;

    const fsSource = `#version 300 es
      precision highp float;
      in vec4 v_color;
      uniform float u_opacity;
      out vec4 fragColor;

      void main() {
        // Make points circular with anti-aliased edge
        vec2 coord = gl_PointCoord - vec2(0.5);
        float dist = length(coord);
        if (dist > 0.5) {
          discard;
        }
        float alpha = smoothstep(0.5, 0.4, dist) * u_opacity;
        fragColor = vec4(v_color.rgb, alpha);
      }
    `;

    const vs = gl.createShader(gl.VERTEX_SHADER);
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    if (!vs || !fs) return;

    gl.shaderSource(vs, vsSource);
    gl.compileShader(vs);

    gl.shaderSource(fs, fsSource);
    gl.compileShader(fs);

    const prog = gl.createProgram();
    if (!prog) return;

    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);

    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      this.program = prog;
    }
  }

  public render(opts: ScatterRenderOptions): void {
    const {
      canvas,
      width,
      height,
      dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
      x,
      y,
      values,
      colormap = 'viridis',
      color = opts.theme.accent,
      pointSize = 4,
      opacity = 0.8,
      viewport,
      theme,
      padding = { top: 30, right: 30, bottom: 40, left: 60 },
      xAxis,
      yAxis,
    } = opts;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = theme.surface;
    ctx.fillRect(0, 0, width, height);

    const plotRect = {
      x: padding.left,
      y: padding.top,
      width: Math.max(10, width - padding.left - padding.right),
      height: Math.max(10, height - padding.top - padding.bottom),
    };

    const xScale = createScale(xAxis?.scale ?? 'linear', [viewport.xMin, viewport.xMax], [plotRect.x, plotRect.x + plotRect.width]);
    const yScale = createScale(yAxis?.scale ?? 'linear', [viewport.yMin, viewport.yMax], [plotRect.y + plotRect.height, plotRect.y]);

    // Gridlines
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    const xTicks = xScale.ticks(xAxis?.tickCount ?? 6);
    for (const t of xTicks) {
      ctx.beginPath();
      ctx.moveTo(t.position, plotRect.y);
      ctx.lineTo(t.position, plotRect.y + plotRect.height);
      ctx.stroke();
    }
    const yTicks = yScale.ticks(yAxis?.tickCount ?? 6);
    for (const t of yTicks) {
      ctx.beginPath();
      ctx.moveTo(plotRect.x, t.position);
      ctx.lineTo(plotRect.x + plotRect.width, t.position);
      ctx.stroke();
    }

    // Render WebGL point cloud inside plot area if WebGL2 is available
    if (this.isWebGL2 && this.gl && this.program && this.glCanvas) {
      const gl = this.gl;
      const glCanvas = this.glCanvas;

      glCanvas.width = Math.round(plotRect.width * dpr);
      glCanvas.height = Math.round(plotRect.height * dpr);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(this.program);

      const len = Math.min(x.length, y.length);
      const posArr = new Float32Array(len * 2);
      const colArr = new Float32Array(len * 4);

      // Parse fallback color
      let baseR = 0, baseG = 114, baseB = 178;
      if (color.startsWith('#') && color.length === 7) {
        baseR = parseInt(color.slice(1, 3), 16);
        baseG = parseInt(color.slice(3, 5), 16);
        baseB = parseInt(color.slice(5, 7), 16);
      }

      let vMin = Infinity;
      let vMax = -Infinity;
      if (values) {
        for (let i = 0; i < len; i++) {
          const vv = Number(values[i]);
          if (Number.isFinite(vv)) {
            if (vv < vMin) vMin = vv;
            if (vv > vMax) vMax = vv;
          }
        }
      }
      const vSpan = vMax - vMin || 1;

      for (let i = 0; i < len; i++) {
        posArr[i * 2] = Number(x[i]);
        posArr[i * 2 + 1] = Number(y[i]);

        if (values && i < values.length) {
          const vv = Number(values[i]);
          const t = Math.max(0, Math.min(1, (vv - vMin) / vSpan));
          const [r, g, b] = sampleColormap(colormap, t);
          colArr[i * 4] = r / 255;
          colArr[i * 4 + 1] = g / 255;
          colArr[i * 4 + 2] = b / 255;
          colArr[i * 4 + 3] = 1.0;
        } else {
          colArr[i * 4] = baseR / 255;
          colArr[i * 4 + 1] = baseG / 255;
          colArr[i * 4 + 2] = baseB / 255;
          colArr[i * 4 + 3] = 1.0;
        }
      }

      // Uniforms
      const uResLoc = gl.getUniformLocation(this.program, 'u_resolution');
      const uVMinLoc = gl.getUniformLocation(this.program, 'u_viewportMin');
      const uVMaxLoc = gl.getUniformLocation(this.program, 'u_viewportMax');
      const uPtSizeLoc = gl.getUniformLocation(this.program, 'u_pointSize');
      const uOpacityLoc = gl.getUniformLocation(this.program, 'u_opacity');

      gl.uniform2f(uResLoc, plotRect.width, plotRect.height);
      gl.uniform2f(uVMinLoc, viewport.xMin, viewport.yMin);
      gl.uniform2f(uVMaxLoc, viewport.xMax, viewport.yMax);
      gl.uniform1f(uPtSizeLoc, pointSize * dpr);
      gl.uniform1f(uOpacityLoc, opacity);

      // Attributes
      const aPosLoc = gl.getAttribLocation(this.program, 'a_position');
      const aColLoc = gl.getAttribLocation(this.program, 'a_color');

      if (!this.positionBuffer) this.positionBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.positionBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, posArr, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aPosLoc);
      gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

      if (!this.colorBuffer) this.colorBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, colArr, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aColLoc);
      gl.vertexAttribPointer(aColLoc, 4, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, len);

      // Composite onto main 2D canvas
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.width, plotRect.height);
      ctx.clip();
      ctx.drawImage(glCanvas, plotRect.x, plotRect.y, plotRect.width, plotRect.height);
      ctx.restore();
    } else {
      // Canvas 2D fallback for scatter
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotRect.x, plotRect.y, plotRect.width, plotRect.height);
      ctx.clip();

      ctx.fillStyle = color;
      ctx.globalAlpha = opacity;
      const len = Math.min(x.length, y.length);
      for (let i = 0; i < len; i++) {
        const xv = Number(x[i]);
        const yv = Number(y[i]);
        if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue;
        const px = xScale.forward(xv);
        const py = yScale.forward(yv);
        ctx.beginPath();
        ctx.arc(px, py, pointSize / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Border & Axes
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(plotRect.x, plotRect.y, plotRect.width, plotRect.height);

    ctx.fillStyle = theme.text;
    ctx.font = `11px ${theme.fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const t of xTicks) {
      ctx.beginPath();
      ctx.moveTo(t.position, plotRect.y + plotRect.height);
      ctx.lineTo(t.position, plotRect.y + plotRect.height + 5);
      ctx.stroke();
      ctx.fillText(t.label, t.position, plotRect.y + plotRect.height + 7);
    }

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const t of yTicks) {
      ctx.beginPath();
      ctx.moveTo(plotRect.x, t.position);
      ctx.lineTo(plotRect.x - 5, t.position);
      ctx.stroke();
      ctx.fillText(t.label, plotRect.x - 8, t.position);
    }

    ctx.restore();
  }

  public dispose(): void {
    if (this.gl) {
      if (this.positionBuffer) this.gl.deleteBuffer(this.positionBuffer);
      if (this.colorBuffer) this.gl.deleteBuffer(this.colorBuffer);
      if (this.program) this.gl.deleteProgram(this.program);
    }
  }
}
