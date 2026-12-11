import { createScale } from './scales.ts';
import type { AxisConfig, NumericArray, Padding, Series2D, Viewport2D } from './types.ts';
import type { VizTheme } from './theme.ts';

export function exportCanvasPNG(canvas: HTMLCanvasElement, filename = 'plot.png'): void {
  if (typeof document === 'undefined') return;
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}

export interface ExportSVGOptions {
  width: number;
  height: number;
  series: Series2D[];
  viewport: Viewport2D;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
  theme: VizTheme;
  padding?: Padding;
  title?: string;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function generatePlotSVG(opts: ExportSVGOptions): string {
  const {
    width,
    height,
    series,
    viewport,
    xAxis,
    yAxis,
    theme,
    padding = { top: 30, right: 30, bottom: 40, left: 60 },
    title,
  } = opts;

  const plotRect = {
    x: padding.left,
    y: padding.top,
    width: Math.max(10, width - padding.left - padding.right),
    height: Math.max(10, height - padding.top - padding.bottom),
  };

  const xScale = createScale(xAxis?.scale ?? 'linear', [viewport.xMin, viewport.xMax], [plotRect.x, plotRect.x + plotRect.width]);
  const yScale = createScale(yAxis?.scale ?? 'linear', [viewport.yMin, viewport.yMax], [plotRect.y + plotRect.height, plotRect.y]);

  const xTicks = xScale.ticks(xAxis?.tickCount ?? 6);
  const yTicks = yScale.ticks(yAxis?.tickCount ?? 6);

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="${theme.fontSans}">\n`;

  // Background
  svg += `  <rect width="${width}" height="${height}" fill="${theme.surface}" />\n`;

  // Title
  if (title) {
    svg += `  <text x="${width / 2}" y="18" text-anchor="middle" font-size="14" fill="${theme.text}" font-weight="bold">${escapeXml(title)}</text>\n`;
  }

  // Gridlines
  svg += `  <g stroke="${theme.grid}" stroke-width="1">\n`;
  for (const t of xTicks) {
    svg += `    <line x1="${t.position}" y1="${plotRect.y}" x2="${t.position}" y2="${plotRect.y + plotRect.height}" />\n`;
  }
  for (const t of yTicks) {
    svg += `    <line x1="${plotRect.x}" y1="${t.position}" x2="${plotRect.x + plotRect.width}" y2="${t.position}" />\n`;
  }
  svg += `  </g>\n`;

  // Clip path
  svg += `  <defs>\n`;
  svg += `    <clipPath id="plot-clip">\n`;
  svg += `      <rect x="${plotRect.x}" y="${plotRect.y}" width="${plotRect.width}" height="${plotRect.height}" />\n`;
  svg += `    </clipPath>\n`;
  svg += `  </defs>\n`;

  // Series lines inside clip
  svg += `  <g clip-path="url(#plot-clip)">\n`;
  series.forEach((s, sIdx) => {
    if (s.visible === false) return;
    const xArr = s.x;
    const yArr = s.y;
    const len = Math.min(xArr.length, yArr.length);
    if (len === 0) return;

    const color = s.color ?? theme.palette[sIdx % theme.palette.length];
    const lineWidth = s.lineWidth ?? 2;
    const mode = s.mode ?? 'line';

    let pointsStr = '';
    for (let i = 0; i < len; i++) {
      const xv = Number(xArr[i]);
      const yv = Number(yArr[i]);
      if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue;
      const px = xScale.forward(xv);
      const py = yScale.forward(yv);
      pointsStr += `${px.toFixed(1)},${py.toFixed(1)} `;
    }

    if (mode === 'line' || mode === 'lines+markers') {
      svg += `    <polyline fill="none" stroke="${color}" stroke-width="${lineWidth}" points="${pointsStr.trim()}" />\n`;
    }

    if (mode === 'markers' || mode === 'lines+markers') {
      for (let i = 0; i < len; i++) {
        const xv = Number(xArr[i]);
        const yv = Number(yArr[i]);
        if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue;
        const px = xScale.forward(xv);
        const py = yScale.forward(yv);
        svg += `    <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${s.markerSize ?? 3}" fill="${color}" />\n`;
      }
    }
  });
  svg += `  </g>\n`;

  // Plot border
  svg += `  <rect x="${plotRect.x}" y="${plotRect.y}" width="${plotRect.width}" height="${plotRect.height}" fill="none" stroke="${theme.border}" stroke-width="1" />\n`;

  // X Axis Ticks & Labels
  svg += `  <g font-size="11" fill="${theme.text}" text-anchor="middle">\n`;
  for (const t of xTicks) {
    svg += `    <line x1="${t.position}" y1="${plotRect.y + plotRect.height}" x2="${t.position}" y2="${plotRect.y + plotRect.height + 5}" stroke="${theme.border}" />\n`;
    svg += `    <text x="${t.position}" y="${plotRect.y + plotRect.height + 17}">${t.label}</text>\n`;
  }
  svg += `  </g>\n`;

  // Y Axis Ticks & Labels
  svg += `  <g font-size="11" fill="${theme.text}" text-anchor="end" dominant-baseline="middle">\n`;
  for (const t of yTicks) {
    svg += `    <line x1="${plotRect.x}" y1="${t.position}" x2="${plotRect.x - 5}" y2="${t.position}" stroke="${theme.border}" />\n`;
    svg += `    <text x="${plotRect.x - 8}" y="${t.position}">${t.label}</text>\n`;
  }
  svg += `  </g>\n`;

  // Axis Labels
  if (xAxis?.label) {
    svg += `  <text x="${plotRect.x + plotRect.width / 2}" y="${height - 5}" text-anchor="middle" font-size="12" fill="${theme.text}">${escapeXml(xAxis.label)}</text>\n`;
  }

  if (yAxis?.label) {
    svg += `  <text transform="translate(15, ${plotRect.y + plotRect.height / 2}) rotate(-90)" text-anchor="middle" font-size="12" fill="${theme.text}">${yAxis.label}</text>\n`;
  }

  svg += `</svg>`;
  return svg;
}

export function exportPlotSVG(opts: ExportSVGOptions, filename = 'plot.svg'): void {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
  const svgStr = generatePlotSVG(opts);
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

export function serializeCSV(columns: Record<string, NumericArray>): string {
  const keys = Object.keys(columns);
  if (keys.length === 0) return '';

  let maxLen = 0;
  for (const k of keys) {
    maxLen = Math.max(maxLen, columns[k].length);
  }

  const lines: string[] = [keys.join(',')];
  for (let i = 0; i < maxLen; i++) {
    const row = keys.map(k => {
      const val = columns[k][i];
      return val !== undefined && Number.isFinite(val) ? val.toString() : '';
    });
    lines.push(row.join(','));
  }
  return lines.join('\n');
}

export function downloadCSV(columns: Record<string, NumericArray>, filename = 'data.csv'): void {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
  const csvStr = serializeCSV(columns);
  const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

export function serializeJSON(data: unknown): string {
  return JSON.stringify(data, null, 2);
}

export function downloadJSON(data: unknown, filename = 'data.json'): void {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
  const jsonStr = serializeJSON(data);
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}
