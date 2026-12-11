import React, { useEffect, useRef, useState, useMemo } from 'react';
import type { AxisConfig, ColormapName, NumericArray, SamplingMode, Viewport2D, VizTheme } from '../../../lib/viz/index.ts';
import {
  readVizTheme,
  subscribeVizTheme,
  computeDataBounds,
  formatScientific,
  WebGLScatterRenderer,
  exportCanvasPNG,
  downloadCSV,
  downloadJSON,
} from '../../../lib/viz/index.ts';
import type { ProvenanceMetadata } from '../../../lib/datasets/index.ts';
import { VizFrame } from './VizFrame.tsx';

export interface ScatterPlotProps {
  title?: string;
  subtitle?: string;
  x: NumericArray;
  y: NumericArray;
  values?: NumericArray;
  colormap?: ColormapName;
  color?: string;
  pointSize?: number;
  opacity?: number;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
  height?: number;
  sampling?: SamplingMode;
  metadata?: ProvenanceMetadata;
  staticFallbackSrc?: string;
  className?: string;
}

export const ScatterPlot: React.FC<ScatterPlotProps> = ({
  title,
  subtitle,
  x,
  y,
  color = '#3b82f6',
  pointSize = 3,
  xAxis = {},
  yAxis = {},
  height = 350,
  sampling,
  metadata,
  staticFallbackSrc,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<WebGLScatterRenderer | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(600);
  const [theme, setTheme] = useState<VizTheme>(readVizTheme());
  const [rendererType, setRendererType] = useState<'WebGL2' | 'Canvas2D'>('Canvas2D');
  const [viewport, setViewport] = useState<Viewport2D | null>(null);

  useEffect(() => {
    const unsub = subscribeVizTheme((newTheme) => setTheme(newTheme));
    return unsub;
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(entry.contentRect.width);
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new WebGLScatterRenderer(canvas);
    rendererRef.current = renderer;
    setRendererType(renderer.getRendererType());

    return () => {
      renderer.dispose();
    };
  }, []);

  const activeViewport = useMemo(() => {
    return viewport ?? computeDataBounds([{ x, y }]);
  }, [viewport, x, y]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = containerWidth;
    canvas.height = height;

    if (rendererRef.current) {
      rendererRef.current.render(x, y, color, pointSize, activeViewport);
    } else {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = theme.surface;
        ctx.fillRect(0, 0, containerWidth, height);
        ctx.fillStyle = color;
        const len = Math.min(x.length, y.length);
        const pad = { top: 30, right: 30, bottom: 40, left: 60 };
        const pw = Math.max(10, containerWidth - pad.left - pad.right);
        const ph = Math.max(10, height - pad.top - pad.bottom);
        const vp = activeViewport;

        for (let i = 0; i < len; i += Math.max(1, Math.floor(len / 5000))) {
          const px = Number(x[i]);
          const py = Number(y[i]);
          if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
          const sx = pad.left + ((px - vp.xMin) / (vp.xMax - vp.xMin)) * pw;
          const sy = pad.top + ph - ((py - vp.yMin) / (vp.yMax - vp.yMin)) * ph;
          ctx.fillRect(sx, sy, pointSize, pointSize);
        }
      }
    }
  }, [containerWidth, height, x, y, color, pointSize, activeViewport, theme, rendererType]);

  const resetZoom = () => {
    setViewport(computeDataBounds([{ x, y }]));
  };

  const handleExportPNG = () => {
    if (canvasRef.current) exportCanvasPNG(canvasRef.current, `${title || 'scatter'}.png`);
  };

  const handleDownloadCSV = () => {
    const headers = ['x', 'y'];
    const rows: (string | number)[][] = [];
    const len = Math.min(x.length, y.length);
    for (let i = 0; i < len; i++) {
      rows.push([Number(x[i]), Number(y[i])]);
    }
    downloadCSV({ headers, rows }, `${title || 'scatter'}.csv`);
  };

  const handleDownloadJSON = () => {
    downloadJSON({ title, xAxis, yAxis, count: x.length }, `${title || 'scatter'}.json`);
  };

  return (
    <VizFrame
      title={title}
      subtitle={subtitle}
      sampling={sampling}
      metadata={metadata}
      staticFallbackSrc={staticFallbackSrc}
      onExportPNG={handleExportPNG}
      onDownloadCSV={handleDownloadCSV}
      onDownloadJSON={handleDownloadJSON}
      toolbarExtra={
        <div className="flex items-center gap-2">
          <span className="text-[10px] px-2 py-0.5 rounded bg-surface border border-themeBorder text-accent">
            {rendererType}
          </span>
          <button
            onClick={resetZoom}
            className="px-2 py-1 text-xs rounded border border-themeBorder hover:border-accent transition-colors"
            aria-label="Reset Zoom"
          >
            Reset
          </button>
        </div>
      }
      className={className}
    >
      <div ref={containerRef} className="w-full">
        <canvas
          ref={canvasRef}
          className="w-full rounded border border-themeBorder cursor-crosshair"
          aria-label={title ? `Scatter plot: ${title}` : 'Scatter plot'}
        />
      </div>
    </VizFrame>
  );
};
