import { buildColormapLUT } from './colormaps.ts';
import { createScale } from './scales.ts';
import type { Scale1D } from './scales.ts';
import type {
  AxisConfig,
  ColormapName,
  HeatmapData,
  Padding,
  Series2D,
  TooltipPoint,
  Viewport2D,
} from './types.ts';
import type { VizTheme } from './theme.ts';

export interface Render2DOptions {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dpr?: number;
  series: Series2D[];
  viewport: Viewport2D;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
  theme: VizTheme;
  padding?: Padding;
  crosshair?: { x: number; y: number } | null;
  highlightX?: number | null;
  markerPoint?: { x: number; y: number; color?: string } | null;
}

export function renderPlot2D(opts: Render2DOptions): {
  xScale: Scale1D;
  yScale: Scale1D;
  plotRect: { x: number; y: number; width: number; height: number };
} {
  const {
    canvas,
    width,
    height,
    dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    series,
    viewport,
    xAxis,
    yAxis,
    theme,
    padding = { top: 30, right: 30, bottom: 40, left: 60 },
    crosshair,
    highlightX,
    markerPoint,
  } = opts;

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const dummyScale = createScale('linear', [viewport.xMin, viewport.xMax], [padding.left, width - padding.right]);
    return {
      xScale: dummyScale,
      yScale: dummyScale,
      plotRect: { x: padding.left, y: padding.top, width: width - padding.left - padding.right, height: height - padding.top - padding.bottom },
    };
  }

  ctx.save();
  ctx.scale(dpr, dpr);

  // Background
  ctx.fillStyle = theme.surface;
  ctx.fillRect(0, 0, width, height);

  const plotRect = {
    x: padding.left,
    y: padding.top,
    width: Math.max(10, width - padding.left - padding.right),
    height: Math.max(10, height - padding.top - padding.bottom),
  };

  const xScale = createScale(xAxis?.scale ?? 'linear', [viewport.xMin, viewport.xMax], [plotRect.x, plotRect.x + plotRect.width]);
  // Canvas y goes downwards, so yMax is at top (plotRect.y) and yMin is at bottom (plotRect.y + plotRect.height)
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

  // Clip plot area
  ctx.save();
  ctx.beginPath();
  ctx.rect(plotRect.x, plotRect.y, plotRect.width, plotRect.height);
  ctx.clip();

  // Render Series
  series.forEach((s, sIdx) => {
    if (s.visible === false) return;
    const xArr = s.x;
    const yArr = s.y;
    const len = Math.min(xArr.length, yArr.length);
    if (len === 0) return;

    const color = s.color ?? theme.palette[sIdx % theme.palette.length];
    const lineWidth = s.lineWidth ?? 2;
    const mode = s.mode ?? 'line';
    const markerSize = s.markerSize ?? 4;

    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lineWidth;
    if (s.lineDash) {
      ctx.setLineDash(s.lineDash);
    } else {
      ctx.setLineDash([]);
    }

    if (mode === 'line' || mode === 'lines+markers') {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < len; i++) {
        const xv = Number(xArr[i]);
        const yv = Number(yArr[i]);
        if (!Number.isFinite(xv) || !Number.isFinite(yv)) {
          started = false;
          continue;
        }
        const px = xScale.forward(xv);
        const py = yScale.forward(yv);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    }

    ctx.setLineDash([]);

    if (mode === 'markers' || mode === 'lines+markers') {
      for (let i = 0; i < len; i++) {
        const xv = Number(xArr[i]);
        const yv = Number(yArr[i]);
        if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue;
        const px = xScale.forward(xv);
        const py = yScale.forward(yv);
        ctx.beginPath();
        ctx.arc(px, py, markerSize, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // HighlightX cursor line
  if (highlightX !== undefined && highlightX !== null && Number.isFinite(highlightX)) {
    const hx = xScale.forward(highlightX);
    if (hx >= plotRect.x && hx <= plotRect.x + plotRect.width) {
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(hx, plotRect.y);
      ctx.lineTo(hx, plotRect.y + plotRect.height);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Crosshair
  if (crosshair) {
    ctx.strokeStyle = theme.textMuted;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    if (crosshair.x >= plotRect.x && crosshair.x <= plotRect.x + plotRect.width) {
      ctx.beginPath();
      ctx.moveTo(crosshair.x, plotRect.y);
      ctx.lineTo(crosshair.x, plotRect.y + plotRect.height);
      ctx.stroke();
    }
    if (crosshair.y >= plotRect.y && crosshair.y <= plotRect.y + plotRect.height) {
      ctx.beginPath();
      ctx.moveTo(plotRect.x, crosshair.y);
      ctx.lineTo(plotRect.x + plotRect.width, crosshair.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // Marker point ring
  if (markerPoint) {
    const mpx = xScale.forward(markerPoint.x);
    const mpy = yScale.forward(markerPoint.y);
    const mCol = markerPoint.color ?? theme.accent;
    ctx.strokeStyle = mCol;
    ctx.fillStyle = theme.surface;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mpx, mpy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore(); // unclip

  // Draw axes, ticks & labels
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(plotRect.x, plotRect.y, plotRect.width, plotRect.height);

  ctx.fillStyle = theme.text;
  ctx.font = `11px ${theme.fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  // X Axis Ticks & Labels
  for (const t of xTicks) {
    ctx.beginPath();
    ctx.moveTo(t.position, plotRect.y + plotRect.height);
    ctx.lineTo(t.position, plotRect.y + plotRect.height + 5);
    ctx.stroke();
    ctx.fillText(t.label, t.position, plotRect.y + plotRect.height + 7);
  }

  // Y Axis Ticks & Labels
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const t of yTicks) {
    ctx.beginPath();
    ctx.moveTo(plotRect.x, t.position);
    ctx.lineTo(plotRect.x - 5, t.position);
    ctx.stroke();
    ctx.fillText(t.label, plotRect.x - 8, t.position);
  }

  // Axis Labels
  if (xAxis?.label) {
    ctx.fillStyle = theme.text;
    ctx.font = `12px ${theme.fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(xAxis.label, plotRect.x + plotRect.width / 2, height - 5);
  }

  if (yAxis?.label) {
    ctx.save();
    ctx.translate(15, plotRect.y + plotRect.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = theme.text;
    ctx.font = `12px ${theme.fontSans}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(yAxis.label, 0, 0);
    ctx.restore();
  }

  ctx.restore();

  return { xScale, yScale, plotRect };
}

export function findNearestPoint(
  series: Series2D[],
  xScale: Scale1D,
  yScale: Scale1D,
  screenX: number,
  screenY: number,
  maxDistPx = 20
): TooltipPoint | null {
  let nearest: TooltipPoint | null = null;
  let minDist = maxDistPx;

  series.forEach((s, sIdx) => {
    if (s.visible === false) return;
    const xArr = s.x;
    const yArr = s.y;
    const len = Math.min(xArr.length, yArr.length);
    const color = s.color ?? '#000000';

    for (let i = 0; i < len; i++) {
      const xv = Number(xArr[i]);
      const yv = Number(yArr[i]);
      if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue;

      const px = xScale.forward(xv);
      const py = yScale.forward(yv);
      const dist = Math.hypot(px - screenX, py - screenY);

      if (dist < minDist) {
        minDist = dist;
        nearest = {
          seriesId: s.id,
          seriesLabel: s.label,
          color,
          x: xv,
          y: yv,
          screenX: px,
          screenY: py,
          index: i,
        };
      }
    }
  });

  return nearest;
}

export interface RenderHeatmapOptions {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dpr?: number;
  data: HeatmapData;
  colormap: ColormapName;
  theme: VizTheme;
  padding?: Padding;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
}

export function renderHeatmap2D(opts: RenderHeatmapOptions): {
  xScale: Scale1D;
  yScale: Scale1D;
  plotRect: { x: number; y: number; width: number; height: number };
  zMin: number;
  zMax: number;
} {
  const {
    canvas,
    width,
    height,
    dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    data,
    colormap,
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
  const dummyScale = createScale('linear', [data.xMin, data.xMax], [padding.left, width - padding.right]);
  const plotRect = {
    x: padding.left,
    y: padding.top,
    width: Math.max(10, width - padding.left - padding.right),
    height: Math.max(10, height - padding.top - padding.bottom),
  };

  if (!ctx) {
    return { xScale: dummyScale, yScale: dummyScale, plotRect, zMin: 0, zMax: 1 };
  }

  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.fillStyle = theme.surface;
  ctx.fillRect(0, 0, width, height);

  const xScale = createScale(xAxis?.scale ?? 'linear', [data.xMin, data.xMax], [plotRect.x, plotRect.x + plotRect.width]);
  const yScale = createScale(yAxis?.scale ?? 'linear', [data.yMin, data.yMax], [plotRect.y + plotRect.height, plotRect.y]);

  const hWidth = data.width;
  const hHeight = data.height;
  const values = data.values;

  let zMin = data.zMin;
  let zMax = data.zMax;
  if (zMin === undefined || zMax === undefined) {
    let min = Infinity;
    let max = -Infinity;
    const len = values.length;
    for (let i = 0; i < len; i++) {
      const v = Number(values[i]);
      if (Number.isFinite(v)) {
        if (v < min) min = v;
        if (v > max) max = v;
      }
    }
    zMin = zMin ?? (Number.isFinite(min) ? min : 0);
    zMax = zMax ?? (Number.isFinite(max) && max > (zMin ?? 0) ? max : (zMin ?? 0) + 1);
  }

  const zSpan = (zMax ?? 1) - (zMin ?? 0) || 1;
  const lut = buildColormapLUT(colormap);

  // Offscreen canvas for heatmap image
  const offCanvas = document.createElement('canvas');
  offCanvas.width = hWidth;
  offCanvas.height = hHeight;
  const offCtx = offCanvas.getContext('2d');
  if (offCtx) {
    const imgData = offCtx.createImageData(hWidth, hHeight);
    const pixels = imgData.data;

    for (let y = 0; y < hHeight; y++) {
      for (let x = 0; x < hWidth; x++) {
        const srcIdx = y * hWidth + x;
        const val = Number(values[srcIdx]);
        const norm = Math.max(0, Math.min(1, (val - (zMin ?? 0)) / zSpan));
        const lutIdx = Math.floor(norm * 255) * 4;
        const destIdx = ((hHeight - 1 - y) * hWidth + x) * 4; // flip vertically for standard cartesian

        pixels[destIdx] = lut[lutIdx];
        pixels[destIdx + 1] = lut[lutIdx + 1];
        pixels[destIdx + 2] = lut[lutIdx + 2];
        pixels[destIdx + 3] = 255;
      }
    }
    offCtx.putImageData(imgData, 0, 0);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(offCanvas, plotRect.x, plotRect.y, plotRect.width, plotRect.height);
    ctx.restore();
  }

  // Axes & ticks
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(plotRect.x, plotRect.y, plotRect.width, plotRect.height);

  ctx.fillStyle = theme.text;
  ctx.font = `11px ${theme.fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  const xTicks = xScale.ticks(xAxis?.tickCount ?? 6);
  for (const t of xTicks) {
    ctx.beginPath();
    ctx.moveTo(t.position, plotRect.y + plotRect.height);
    ctx.lineTo(t.position, plotRect.y + plotRect.height + 5);
    ctx.stroke();
    ctx.fillText(t.label, t.position, plotRect.y + plotRect.height + 7);
  }

  const yTicks = yScale.ticks(yAxis?.tickCount ?? 6);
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

  return { xScale, yScale, plotRect, zMin: zMin ?? 0, zMax: zMax ?? 1 };
}
