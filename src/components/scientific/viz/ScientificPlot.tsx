import React, { useEffect, useRef, useState, useMemo, useSyncExternalStore, useCallback } from 'react';
import type { AxisConfig, SamplingMode, Series2D, Viewport2D, TooltipPoint, VizTheme } from '../../../lib/viz/index.ts';
import {
  readVizTheme,
  subscribeVizTheme,
  computeDataBounds,
  formatScientific,
  renderPlot2D,
  findNearestPoint,
  exportCanvasPNG,
  exportPlotSVG,
  downloadCSV,
  downloadJSON,
  getSyncState,
  setSyncState,
  subscribeSyncGroup,
} from '../../../lib/viz/index.ts';
import type { ProvenanceMetadata } from '../../../lib/datasets/index.ts';
import { VizFrame } from './VizFrame.tsx';
import { MathLabel } from './MathLabel.tsx';

export interface ScientificPlotProps {
  title?: string;
  subtitle?: string;
  series: Series2D[];
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
  height?: number;
  sampling?: SamplingMode;
  metadata?: ProvenanceMetadata;
  syncGroup?: string;
  staticFallbackSrc?: string;
  className?: string;
}

export const ScientificPlot: React.FC<ScientificPlotProps> = ({
  title,
  subtitle,
  series: initialSeries,
  xAxis = {},
  yAxis = {},
  height = 350,
  sampling,
  metadata,
  syncGroup,
  staticFallbackSrc,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(600);
  const [theme, setTheme] = useState<VizTheme>(readVizTheme());
  const [seriesState, setSeriesState] = useState<Series2D[]>(initialSeries);
  const [viewport, setViewport] = useState<Viewport2D | null>(null);
  const [tooltip, setTooltip] = useState<TooltipPoint | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; vp: Viewport2D } | null>(null);

  // Sync external store
  const syncState = useSyncExternalStore(
    useCallback((cb) => (syncGroup ? subscribeSyncGroup(syncGroup, cb) : () => {}), [syncGroup]),
    useCallback(() => (syncGroup ? getSyncState(syncGroup) : {}), [syncGroup]),
    useCallback(() => ({}, [syncGroup]))
  );

  useEffect(() => {
    setSeriesState(initialSeries);
  }, [initialSeries]);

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

  const activeViewport = useMemo(() => {
    return viewport ?? computeDataBounds(seriesState);
  }, [viewport, seriesState]);

  // Render canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = containerWidth;
    canvas.height = height;

    const highlightX = syncState.highlightX as number | undefined;
    const newVp = renderPlot2D(
      ctx,
      containerWidth,
      height,
      seriesState,
      xAxis,
      yAxis,
      theme,
      activeViewport,
      highlightX
    );
    if (!viewport) {
      setViewport(newVp);
    }
  }, [containerWidth, height, seriesState, xAxis, yAxis, theme, activeViewport, syncState.highlightX, viewport]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      vp: { ...activeViewport },
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    if (isDragging && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      const vp = dragStartRef.current.vp;

      const xSpan = vp.xMax - vp.xMin;
      const ySpan = vp.yMax - vp.yMin;
      const plotWidth = Math.max(10, containerWidth - 90);
      const plotHeight = Math.max(10, height - 70);

      const dXVal = (dx / plotWidth) * xSpan;
      const dYVal = (dy / plotHeight) * ySpan;

      setViewport({
        xMin: vp.xMin - dXVal,
        xMax: vp.xMax - dXVal,
        yMin: vp.yMin + dYVal,
        yMax: vp.yMax + dYVal,
      });
      return;
    }

    // Tooltip & Sync cursorX
    const pt = findNearestPoint(seriesState, mouseX, mouseY, containerWidth, height, activeViewport);
    setTooltip(pt);

    if (pt && syncGroup) {
      setSyncState(syncGroup, { highlightX: pt.x });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY > 0 ? 1.1 : 0.9;
    const vp = activeViewport;
    const xMid = (vp.xMin + vp.xMax) / 2;
    const yMid = (vp.yMin + vp.yMax) / 2;
    const xSpan = (vp.xMax - vp.xMin) * zoomFactor;
    const ySpan = (vp.yMax - vp.yMin) * zoomFactor;

    setViewport({
      xMin: xMid - xSpan / 2,
      xMax: xMid + xSpan / 2,
      yMin: yMid - ySpan / 2,
      yMax: yMid + ySpan / 2,
    });
  };

  const toggleSeries = (id: string) => {
    setSeriesState(
      seriesState.map((s) => (s.id === id ? { ...s, visible: s.visible === false ? true : false } : s))
    );
  };

  const resetZoom = () => {
    setViewport(computeDataBounds(seriesState));
  };

  const handleExportPNG = () => {
    if (canvasRef.current) exportCanvasPNG(canvasRef.current, `${title || 'plot'}.png`);
  };

  const handleExportSVG = () => {
    exportPlotSVG(containerWidth, height, seriesState, xAxis, yAxis, theme, `${title || 'plot'}.svg`);
  };

  const handleDownloadCSV = () => {
    const headers = ['series', 'x', 'y'];
    const rows: (string | number)[][] = [];
    for (const s of seriesState) {
      const len = Math.min(s.x.length, s.y.length);
      for (let i = 0; i < len; i++) {
        rows.push([s.label, Number(s.x[i]), Number(s.y[i])]);
      }
    }
    downloadCSV({ headers, rows }, `${title || 'plot'}.csv`);
  };

  const handleDownloadJSON = () => {
    downloadJSON({ title, xAxis, yAxis, series: seriesState }, `${title || 'plot'}.json`);
  };

  return (
    <VizFrame
      title={title}
      subtitle={subtitle}
      sampling={sampling}
      metadata={metadata}
      staticFallbackSrc={staticFallbackSrc}
      onExportPNG={handleExportPNG}
      onExportSVG={handleExportSVG}
      onDownloadCSV={handleDownloadCSV}
      onDownloadJSON={handleDownloadJSON}
      toolbarExtra={
        <button
          onClick={resetZoom}
          className="px-2 py-1 text-xs rounded border border-themeBorder hover:border-accent transition-colors"
          aria-label="Reset Zoom"
        >
          Reset Zoom
        </button>
      }
      className={className}
    >
      <div ref={containerRef} className="relative w-full">
        {/* Axis Math Labels */}
        <div className="flex justify-between items-center text-xs text-textColor/80 mb-1 px-2">
          <div>
            <MathLabel math={yAxis.mathLabel ?? yAxis.label} fallback={yAxis.label ?? 'Y'} />
          </div>
          <div>
            <MathLabel math={xAxis.mathLabel ?? xAxis.label} fallback={xAxis.label ?? 'X'} />
          </div>
        </div>

        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
          className="cursor-crosshair w-full rounded border border-themeBorder"
          aria-label={title ? `Scientific plot: ${title}` : 'Scientific plot'}
        />

        {/* Legend Pills */}
        <div className="flex flex-wrap gap-2 mt-2">
          {seriesState.map((s) => (
            <button
              key={s.id}
              onClick={() => toggleSeries(s.id)}
              className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded border transition-all ${
                s.visible !== false ? 'border-accent bg-accent/10 text-textColor' : 'border-themeBorder opacity-50'
              }`}
              aria-label={`Toggle series ${s.label}`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: s.color ?? theme.accent }}
              />
              <span>{s.label}</span>
            </button>
          ))}
        </div>

        {/* Floating Tooltip */}
        {tooltip && (
          <div
            className="absolute z-20 bg-surface/95 border border-themeBorder p-2 rounded shadow-md text-xs pointer-events-none"
            style={{
              left: Math.min(Math.max(10, tooltip.screenX + 10), containerWidth - 140),
              top: Math.max(10, tooltip.screenY - 40),
            }}
          >
            <div className="font-semibold text-accent" style={{ color: tooltip.color }}>
              {tooltip.seriesLabel}
            </div>
            <div>x: {formatScientific(tooltip.x)}</div>
            <div>y: {formatScientific(tooltip.y)}</div>
          </div>
        )}
      </div>
    </VizFrame>
  );
};
