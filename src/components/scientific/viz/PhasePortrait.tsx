import React, { useEffect, useRef, useState, useCallback, useSyncExternalStore } from 'react';
import type { AxisConfig, SamplingMode, Series2D, VizTheme, NumericArray } from '../../../lib/viz/index.ts';
import {
  readVizTheme,
  subscribeVizTheme,
  renderPlot2D,
  exportCanvasPNG,
  downloadCSV,
  downloadJSON,
  getSyncState,
  subscribeSyncGroup,
} from '../../../lib/viz/index.ts';
import type { ProvenanceMetadata } from '../../../lib/datasets/index.ts';
import { VizFrame } from './VizFrame.tsx';
import { MathLabel } from './MathLabel.tsx';

export interface PhasePortraitProps {
  title?: string;
  subtitle?: string;
  q: NumericArray;
  p: NumericArray;
  dq?: NumericArray;
  dp?: NumericArray;
  t?: NumericArray;
  qLabel?: string;
  pLabel?: string;
  height?: number;
  syncGroup?: string;
  trailLength?: number;
  sampling?: SamplingMode;
  metadata?: ProvenanceMetadata;
  className?: string;
}

export const PhasePortrait: React.FC<PhasePortraitProps> = ({
  title,
  subtitle,
  q,
  p,
  dq,
  dp,
  t,
  qLabel = 'q',
  pLabel = 'p',
  height = 350,
  syncGroup,
  trailLength = 200,
  sampling,
  metadata,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(600);
  const [theme, setTheme] = useState<VizTheme>(readVizTheme());

  const totalLen = Math.min(q.length, p.length);

  const syncState = useSyncExternalStore(
    useCallback((cb) => (syncGroup ? subscribeSyncGroup(syncGroup, cb) : () => {}), [syncGroup]),
    useCallback(() => (syncGroup ? getSyncState(syncGroup) : {}), [syncGroup]),
    useCallback(() => ({}, [syncGroup]))
  );

  const currentIndex =
    syncState.timeIndex !== undefined && typeof syncState.timeIndex === 'number'
      ? Math.min(Math.max(0, syncState.timeIndex), totalLen - 1)
      : totalLen - 1;

  useEffect(() => {
    const unsub = subscribeVizTheme((newTheme) => setTheme(newTheme));
    return unsub;
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = containerWidth;
    canvas.height = height;

    const startIdx = Math.max(0, currentIndex - trailLength);
    const trailQ = Array.from({ length: currentIndex - startIdx + 1 }, (_, i) => Number(q[startIdx + i]));
    const trailP = Array.from({ length: currentIndex - startIdx + 1 }, (_, i) => Number(p[startIdx + i]));

    const series: Series2D[] = [
      {
        id: 'phase-trail',
        label: 'Phase Trajectory',
        x: trailQ,
        y: trailP,
        color: theme.accent,
        lineWidth: 1.5,
      },
    ];

    const curQ = Number(q[currentIndex] ?? 0);
    const curP = Number(p[currentIndex] ?? 0);

    const xAxis: AxisConfig = { mathLabel: qLabel, label: qLabel };
    const yAxis: AxisConfig = { mathLabel: pLabel, label: pLabel };

    renderPlot2D(ctx, containerWidth, height, series, xAxis, yAxis, theme, undefined, undefined, {
      x: curQ,
      y: curP,
      color: theme.link,
    });
  }, [containerWidth, height, q, p, currentIndex, trailLength, theme, qLabel, pLabel]);

  const handleExportPNG = () => {
    if (canvasRef.current) exportCanvasPNG(canvasRef.current, `${title || 'phase-portrait'}.png`);
  };

  const handleDownloadCSV = () => {
    const headers = [qLabel, pLabel];
    const rows: (string | number)[][] = [];
    for (let i = 0; i < totalLen; i++) {
      rows.push([Number(q[i]), Number(p[i])]);
    }
    downloadCSV({ headers, rows }, `${title || 'phase-portrait'}.csv`);
  };

  const handleDownloadJSON = () => {
    downloadJSON({ title, qLabel, pLabel, q, p }, `${title || 'phase-portrait'}.json`);
  };

  return (
    <VizFrame
      title={title}
      subtitle={subtitle}
      sampling={sampling}
      metadata={metadata}
      onExportPNG={handleExportPNG}
      onDownloadCSV={handleDownloadCSV}
      onDownloadJSON={handleDownloadJSON}
      className={className}
    >
      <div ref={containerRef} className="w-full">
        <canvas
          ref={canvasRef}
          className="w-full rounded border border-themeBorder"
          aria-label={title ? `Phase portrait: ${title}` : 'Phase portrait'}
        />
      </div>
    </VizFrame>
  );
};
