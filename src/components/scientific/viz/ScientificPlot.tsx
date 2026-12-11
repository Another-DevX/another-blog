import React, { useEffect, useRef, useState, useMemo, useSyncExternalStore, useCallback } from 'react';
import type { AxisConfig, Scale1D, Series2D, Viewport2D, TooltipPoint, VizTheme } from '../../../lib/viz/index.ts';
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
import type { ProvenanceMetadata, SamplingMode } from '../../../lib/datasets/index.ts';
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

const EMPTY_SYNC_STATE = { cursorX: null };
const NO_AXIS: AxisConfig = {};

function viewportFromScales(
  x: Scale1D, y: Scale1D, map: (pixel: number, midpoint: number, axis: 'x' | 'y') => number,
): Viewport2D {
  return {
    xMin: x.invert(map(x.range[0], (x.range[0] + x.range[1]) / 2, 'x')),
    xMax: x.invert(map(x.range[1], (x.range[0] + x.range[1]) / 2, 'x')),
    yMin: y.invert(map(y.range[0], (y.range[0] + y.range[1]) / 2, 'y')),
    yMax: y.invert(map(y.range[1], (y.range[0] + y.range[1]) / 2, 'y')),
  };
}

export const ScientificPlot: React.FC<ScientificPlotProps> = ({
  title,
  subtitle,
  series: initialSeries,
  xAxis = NO_AXIS,
  yAxis = NO_AXIS,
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
  const [theme, setTheme] = useState<VizTheme>(() => readVizTheme());
  const [seriesState, setSeriesState] = useState<Series2D[]>(initialSeries);
  const [viewport, setViewport] = useState<Viewport2D | null>(null);
  const [tooltip, setTooltip] = useState<TooltipPoint | null>(null);
  const scalesRef = useRef<ReturnType<typeof renderPlot2D> | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; xScale: Scale1D; yScale: Scale1D } | null>(null);

  // Sync external store
  const syncState = useSyncExternalStore(
    useCallback((cb) => (syncGroup ? subscribeSyncGroup(syncGroup, cb) : () => {}), [syncGroup]),
    useCallback(() => (syncGroup ? getSyncState(syncGroup) : EMPTY_SYNC_STATE), [syncGroup]),
    () => EMPTY_SYNC_STATE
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

  const initialViewport = useMemo(() => {
    const bounds = computeDataBounds(initialSeries, xAxis.scale, yAxis.scale);
    return {
      xMin: xAxis.domain?.[0] ?? bounds.xMin,
      xMax: xAxis.domain?.[1] ?? bounds.xMax,
      yMin: yAxis.domain?.[0] ?? bounds.yMin,
      yMax: yAxis.domain?.[1] ?? bounds.yMax,
    };
  }, [initialSeries, xAxis, yAxis]);
  const activeViewport = viewport ?? initialViewport;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    scalesRef.current = renderPlot2D({
      canvas, width: containerWidth, height, series: seriesState, xAxis, yAxis, theme,
      viewport: activeViewport, highlightX: syncState.cursorX,
    });
  }, [containerWidth, height, seriesState, xAxis, yAxis, theme, activeViewport, syncState.cursorX]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 || !scalesRef.current) return;
    const { xScale, yScale } = scalesRef.current;
    dragStartRef.current = { x: e.clientX, y: e.clientY, xScale, yScale };
    setTooltip(null);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const scales = scalesRef.current;
    if (!scales) return;
    const drag = dragStartRef.current;
    if (drag) {
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      setViewport(viewportFromScales(drag.xScale, drag.yScale,
        (pixel, _midpoint, axis) => pixel - (axis === 'x' ? dx : dy)));
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const point = findNearestPoint(seriesState, scales.xScale, scales.yScale,
      e.clientX - rect.left, e.clientY - rect.top);
    setTooltip(point);
    if (syncGroup) setSyncState(syncGroup, { cursorX: point?.x ?? null });
  };

  const handleMouseUp = () => {
    dragStartRef.current = null;
  };

  const zoom = (factor: number) => {
    const scales = scalesRef.current;
    if (!scales) return;
    setViewport(viewportFromScales(scales.xScale, scales.yScale,
      (pixel, midpoint) => midpoint + (pixel - midpoint) * factor));
    setTooltip(null);
  };

  const toggleSeries = (id: string) => {
    setSeriesState(
      seriesState.map((s) => (s.id === id ? { ...s, visible: s.visible === false ? true : false } : s))
    );
  };

  const resetZoom = () => {
    setViewport(null);
    setTooltip(null);
  };

  const handleExportPNG = () => {
    if (canvasRef.current) exportCanvasPNG(canvasRef.current, `${title || 'plot'}.png`);
  };

  const handleExportSVG = () => {
    exportPlotSVG({
      width: containerWidth, height, series: seriesState, viewport: activeViewport, xAxis, yAxis, theme,
    }, `${title || 'plot'}.svg`);
  };

  const handleDownloadCSV = () => {
    const columns = Object.fromEntries(seriesState.flatMap((series) => [
      [`${series.label} x`, series.x],
      [`${series.label} y`, series.y],
    ]));
    downloadCSV(columns, `${title || 'plot'}.csv`);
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
        <div className="flex gap-1">
          <button type="button" className="rounded border border-themeBorder px-2 py-1 text-xs"
            onClick={() => zoom(0.75)} aria-label="Zoom in">+</button>
          <button type="button" className="rounded border border-themeBorder px-2 py-1 text-xs"
            onClick={() => zoom(1 / 0.75)} aria-label="Zoom out">−</button>
          <button type="button" className="rounded border border-themeBorder px-2 py-1 text-xs"
            onClick={resetZoom} aria-label="Reset zoom">Reset</button>
        </div>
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
          onMouseLeave={() => {
            handleMouseUp();
            setTooltip(null);
            if (syncGroup) setSyncState(syncGroup, { cursorX: null });
          }}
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
              aria-pressed={s.visible !== false}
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
