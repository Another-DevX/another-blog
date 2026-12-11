import React, { useState } from 'react';
import type { SamplingMode, ProvenanceMetadata } from '../../../lib/datasets/index.ts';

export interface VizFrameProps {
  title?: string;
  subtitle?: string;
  sampling?: SamplingMode;
  metadata?: ProvenanceMetadata;
  loading?: boolean;
  error?: string | null;
  staticFallbackSrc?: string;
  staticFallbackAlt?: string;
  onExportPNG?: () => void;
  onExportSVG?: () => void;
  onDownloadCSV?: () => void;
  onDownloadJSON?: () => void;
  toolbarExtra?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export const VizFrame: React.FC<VizFrameProps> = ({
  title,
  subtitle,
  sampling,
  metadata,
  loading = false,
  error = null,
  staticFallbackSrc,
  staticFallbackAlt = 'Scientific visualization static fallback',
  onExportPNG,
  onExportSVG,
  onDownloadCSV,
  onDownloadJSON,
  toolbarExtra,
  className = '',
  children,
}) => {
  const [showMetadata, setShowMetadata] = useState(false);

  const samplingBadgeClasses =
    sampling === 'precomputed'
      ? 'bg-accent/10 text-accent border-accent/20'
      : sampling === 'interpolated'
      ? 'bg-link/10 text-link border-link/20'
      : 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20';

  const samplingLabel = sampling
    ? sampling.charAt(0).toUpperCase() + sampling.slice(1)
    : null;

  return (
    <div className={`rounded-sm border border-themeBorder bg-surface p-4 text-textColor font-mono shadow-sm ${className}`}>
      {/* Header */}
      {(title || samplingLabel || toolbarExtra || onExportPNG || onExportSVG || onDownloadCSV || onDownloadJSON) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-themeBorder pb-3 mb-3">
          <div>
            {title && <h3 className="text-base font-semibold text-textColor">{title}</h3>}
            {subtitle && <p className="text-xs text-textColor/70 mt-0.5">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {samplingLabel && (
              <span className={`text-xs px-2 py-0.5 rounded-full border ${samplingBadgeClasses}`}>
                {samplingLabel}
              </span>
            )}
            {toolbarExtra}
            {onExportPNG && (
              <button
                onClick={onExportPNG}
                className="px-2 py-1 text-xs rounded border border-themeBorder hover:border-accent transition-colors"
                aria-label="Export PNG"
              >
                PNG
              </button>
            )}
            {onExportSVG && (
              <button
                onClick={onExportSVG}
                className="px-2 py-1 text-xs rounded border border-themeBorder hover:border-accent transition-colors"
                aria-label="Export SVG"
              >
                SVG
              </button>
            )}
            {onDownloadCSV && (
              <button
                onClick={onDownloadCSV}
                className="px-2 py-1 text-xs rounded border border-themeBorder hover:border-accent transition-colors"
                aria-label="Download CSV"
              >
                CSV
              </button>
            )}
            {onDownloadJSON && (
              <button
                onClick={onDownloadJSON}
                className="px-2 py-1 text-xs rounded border border-themeBorder hover:border-accent transition-colors"
                aria-label="Download JSON"
              >
                JSON
              </button>
            )}
            {metadata && (
              <button
                onClick={() => setShowMetadata(!showMetadata)}
                className="px-2 py-1 text-xs rounded border border-themeBorder hover:border-accent transition-colors text-link"
                aria-label="Toggle Metadata"
              >
                {showMetadata ? 'Hide Meta' : 'Meta'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Metadata collapsible panel */}
      {metadata && showMetadata && (
        <div className="mb-3 p-3 bg-bgColor/50 rounded border border-themeBorder text-xs space-y-1">
          <div><strong className="text-accent">Method:</strong> {metadata.numericalMethod}</div>
          {metadata.timeResolution && <div><strong className="text-accent">Time Res:</strong> {metadata.timeResolution}</div>}
          <div><strong className="text-accent">Version:</strong> {metadata.version}</div>
          <div><strong className="text-accent">Provenance:</strong> {metadata.provenance}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="relative w-full overflow-hidden">
        {loading && (
          <div className="absolute inset-0 bg-surface/80 backdrop-blur-xs flex items-center justify-center z-10">
            <div className="animate-pulse text-accent font-semibold text-sm">Computing simulation...</div>
          </div>
        )}

        {error ? (
          <div className="p-6 text-center border border-red-500/30 bg-red-500/10 rounded text-red-600 dark:text-red-400">
            <p className="font-semibold mb-2">Error: {error}</p>
            {staticFallbackSrc && (
              <img src={staticFallbackSrc} alt={staticFallbackAlt} className="mx-auto mt-2 max-h-64 rounded border border-themeBorder" />
            )}
          </div>
        ) : (
          children
        )}
      </div>

      {/* NoScript fallback */}
      {staticFallbackSrc && (
        <noscript>
          <div className="mt-4 p-4 border border-themeBorder rounded">
            <img src={staticFallbackSrc} alt={staticFallbackAlt} className="w-full h-auto rounded" />
          </div>
        </noscript>
      )}
    </div>
  );
};
