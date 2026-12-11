import React, { useEffect, useRef, useState, useCallback, useSyncExternalStore } from 'react';
import type { AxisConfig, SamplingMode, Series2D, VizTheme, Camera3D, NumericArray } from '../../../lib/viz/index.ts';
import {
  readVizTheme,
  subscribeVizTheme,
  renderPlot2D,
  renderTrajectory3D,
  exportCanvasPNG,
  downloadCSV,
  downloadJSON,
  getSyncState,
  setSyncState,
  subscribeSyncGroup,
  formatScientific,
} from '../../../lib/viz/index.ts';
import type { ProvenanceMetadata } from '../../../lib/datasets/index.ts';
import { VizFrame } from './VizFrame.tsx';
import { MathLabel } from './MathLabel.tsx';

export interface TrajectoryPlayerProps {
  title?: string;
  subtitle?: string;
  mode?: '2d' | '3d';
  x: NumericArray;
  y: NumericArray;
  z?: NumericArray;
  t?: NumericArray;
  observables?: Array<{ id: string; label: string; mathLabel?: string; data: NumericArray }>;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
  axisLabels3D?: [string, string, string];
  height?: number;
  syncGroup?: string;
  sampling?: SamplingMode;
  metadata?: ProvenanceMetadata;
  color?: string;
  trailLength?: number;
  className?: string;
}

export const TrajectoryPlayer: React.FC<TrajectoryPlayerProps> = ({
  title,
  subtitle,
  mode = '2d',
  x,
  y,
  z,
  t,
  observables,
  xAxis = {},
  yAxis = {},
  height = 350,
  syncGroup,
  sampling,
  metadata,
  color = '#3b82f6',
  trailLength = 100,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(600);
  const [theme, setTheme] = useState<VizTheme>(readVizTheme());
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedObsId, setSelectedObsId] = useState<string>(observables?.[0]?.id ?? '');

  const [camera, setCamera] = useState<Camera3D>({
    azimuth: 0.5,
    elevation: 0.4,
    distance: 2.5,
    target: [0, 0, 0],
  });

  const prefersReducedMotion = useRef(
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false
  );

  const syncState = useSyncExternalStore(
    useCallback((cb) => (syncGroup ? subscribeSyncGroup(syncGroup, cb) : () => {}), [syncGroup]),
    useCallback(() => (syncGroup ? getSyncState(syncGroup) : {}), [syncGroup]),
    useCallback(() => ({}, [syncGroup]))
  );

  const totalLen = Math.min(x.length, y.length, z ? z.length : Infinity);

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

  // Sync index from syncGroup
  useEffect(() => {
    if (syncState.timeIndex !== undefined && typeof syncState.timeIndex === 'number') {
      if (syncState.timeIndex >= 0 && syncState.timeIndex < totalLen) {
        setCurrentIndex(syncState.timeIndex);
      }
    }
  }, [syncState.timeIndex, totalLen]);

  // Animation loop
  useEffect(() => {
    if (!isPlaying || prefersReducedMotion.current || totalLen === 0) return;
    let animationFrameId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const delta = now - lastTime;
      if (delta > 50 / speed) {
        setCurrentIndex((prev) => {
          const next = prev + 1;
          if (next >= totalLen) {
            setIsPlaying(false);
            return totalLen - 1;
          }
          if (syncGroup) setSyncState(syncGroup, { timeIndex: next, highlightX: t ? Number(t[next]) : next });
          return next;
        });
        lastTime = now;
      }
      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, speed, totalLen, syncGroup, t]);

  // Render canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = containerWidth;
    canvas.height = height;

    const activeDataX = observables && selectedObsId ? observables.find((o) => o.id === selectedObsId)?.data ?? x : x;
    const activeDataY = y;

    if (mode === '3d' && z) {
      renderTrajectory3D(canvas, activeDataX, activeDataY, z, camera, currentIndex + 1, color, theme);
    } else {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const startIdx = Math.max(0, currentIndex - trailLength);
      const trailX = Array.from({ length: currentIndex - startIdx + 1 }, (_, i) => Number(activeDataX[startIdx + i]));
      const trailY = Array.from({ length: currentIndex - startIdx + 1 }, (_, i) => Number(activeDataY[startIdx + i]));

      const series: Series2D[] = [
        {
          id: 'trail',
          label: 'Trajectory Trail',
          x: trailX,
          y: trailY,
          color,
          lineWidth: 2,
        },
      ];

      const curX = Number(activeDataX[currentIndex] ?? 0);
      const curY = Number(activeDataY[currentIndex] ?? 0);

      renderPlot2D(ctx, containerWidth, height, series, xAxis, yAxis, theme, undefined, undefined, {
        x: curX,
        y: curY,
        color: theme.accent,
      });
    }
  }, [containerWidth, height, mode, x, y, z, observables, selectedObsId, currentIndex, trailLength, color, theme, xAxis, yAxis, camera]);

  const handleScrubberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const idx = parseInt(e.target.value, 10);
    setCurrentIndex(idx);
    if (syncGroup) {
      setSyncState(syncGroup, { timeIndex: idx, highlightX: t ? Number(t[idx]) : idx });
    }
  };

  const handleExportPNG = () => {
    if (canvasRef.current) exportCanvasPNG(canvasRef.current, `${title || 'trajectory'}.png`);
  };

  const currentTimeVal = t && t[currentIndex] !== undefined ? Number(t[currentIndex]) : currentIndex;

  return (
    <VizFrame
      title={title}
      subtitle={subtitle}
      sampling={sampling}
      metadata={metadata}
      onExportPNG={handleExportPNG}
      toolbarExtra={
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            disabled={prefersReducedMotion.current && !isPlaying}
            className="px-2 py-1 text-xs rounded border border-themeBorder hover:border-accent transition-colors bg-accent/10 text-accent font-semibold"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          <button
            onClick={() => {
              setIsPlaying(false);
              setCurrentIndex(0);
              if (syncGroup) setSyncState(syncGroup, { timeIndex: 0 });
            }}
            className="px-2 py-1 text-xs rounded border border-themeBorder hover:border-accent transition-colors"
            aria-label="Reset Player"
          >
            Reset
          </button>
          <select
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="text-xs bg-surface border border-themeBorder rounded px-1 py-1"
            aria-label="Playback speed"
          >
            <option value={0.25}>0.25x</option>
            <option value={0.5}>0.5x</option>
            <option value={1}>1x</option>
            <option value={2}>2x</option>
            <option value={4}>4x</option>
          </select>
        </div>
      }
      className={className}
    >
      <div ref={containerRef} className="w-full space-y-2">
        {observables && observables.length > 0 && (
          <div className="flex gap-2 flex-wrap mb-2">
            {observables.map((obs) => (
              <button
                key={obs.id}
                onClick={() => setSelectedObsId(obs.id)}
                className={`px-2 py-1 text-xs rounded border ${
                  selectedObsId === obs.id ? 'border-accent bg-accent/10 text-accent' : 'border-themeBorder'
                }`}
                aria-label={`Select observable ${obs.label}`}
              >
                <MathLabel math={obs.mathLabel ?? obs.label} fallback={obs.label} />
              </button>
            ))}
          </div>
        )}

        <canvas
          ref={canvasRef}
          className="w-full rounded border border-themeBorder"
          aria-label={title ? `Trajectory player: ${title}` : 'Trajectory player'}
        />

        <div className="flex items-center gap-3 pt-1">
          <input
            type="range"
            min={0}
            max={Math.max(0, totalLen - 1)}
            value={currentIndex}
            onChange={handleScrubberChange}
            className="w-full accent-accent"
            aria-label="Time scrubber"
          />
          <span className="text-xs font-mono whitespace-nowrap">
            t = {formatScientific(currentTimeVal)} ({currentIndex}/{totalLen})
          </span>
        </div>
      </div>
    </VizFrame>
  );
};
