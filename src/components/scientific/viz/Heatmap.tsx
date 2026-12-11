import React, { useEffect, useRef, useState } from 'react';
import type { AxisConfig, ColormapName, HeatmapData, SamplingMode, VizTheme } from '../../../lib/viz/index.ts';
import {
  readVizTheme,
  subscribeVizTheme,
  renderHeatmap2D,
  formatScientific,
  exportCanvasPNG,
  downloadJSON,
} from '../../../lib/viz/index.ts';
import type { ProvenanceMetadata } from '../../../lib/datasets/index.ts';
import { VizFrame } from './VizFrame.tsx';

export interface HeatmapProps {
  title?: string;
  subtitle?: string;
  data: HeatmapData;
  colormap?: ColormapName;
  allowColormapSwitch?: boolean;
  xAxis?: AxisConfig;
  yAxis?: AxisConfig;
  zLabel?: string;
  height?: number;
  sampling?: SamplingMode;
  metadata?: ProvenanceMetadata;
  staticFallbackSrc?: string;
  className?: string;
}

export const Heatmap: React.FC<HeatmapProps> = ({
  title,
  subtitle,
  data,
  colormap: initialColormap = 'viridis',
  allowColormapSwitch = true,
  xAxis = {},
  yAxis = {},
  zLabel = 'z',
  height = 350,
  sampling,
  metadata,
  staticFallbackSrc,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(600);
  const [theme, setTheme] = useState<VizTheme>(readVizTheme());
  const [currentColormap, setCurrentColormap] = useState<ColormapName>(initialColormap);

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

    renderHeatmap2D(ctx, containerWidth, height, data, currentColormap, theme);
  }, [containerWidth, height, data, currentColormap, theme]);

  const handleExportPNG = () => {
    if (canvasRef.current) exportCanvasPNG(canvasRef.current, `${title || 'heatmap'}.png`);
  };

  const handleDownloadJSON = () => {
    downloadJSON({ title, xAxis, yAxis, zLabel, data }, `${title || 'heatmap'}.json`);
  };

  return (
    <VizFrame
      title={title}
      subtitle={subtitle}
      sampling={sampling}
      metadata={metadata}
      staticFallbackSrc={staticFallbackSrc}
      onExportPNG={handleExportPNG}
      onDownloadJSON={handleDownloadJSON}
      toolbarExtra={
        allowColormapSwitch ? (
          <div className="flex items-center gap-1">
            {(['viridis', 'inferno', 'cactus'] as ColormapName[]).map((cm) => (
              <button
                key={cm}
                onClick={() => setCurrentColormap(cm)}
                className={`px-2 py-0.5 text-xs rounded border ${
                  currentColormap === cm ? 'border-accent bg-accent/10 text-accent font-semibold' : 'border-themeBorder'
                }`}
                aria-label={`Switch colormap to ${cm}`}
              >
                {cm}
              </button>
            ))}
          </div>
        ) : undefined
      }
      className={className}
    >
      <div ref={containerRef} className="w-full relative">
        <canvas
          ref={canvasRef}
          className="w-full rounded border border-themeBorder"
          aria-label={title ? `Heatmap: ${title}` : 'Heatmap'}
        />
      </div>
    </VizFrame>
  );
};
