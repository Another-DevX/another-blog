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
  const [showTools, setShowTools] = useState(false);

  const samplingLabel = sampling
    ? sampling.charAt(0).toUpperCase() + sampling.slice(1)
    : null;

  const hasTools = Boolean(
    onExportPNG || onExportSVG || onDownloadCSV || onDownloadJSON || metadata
  );

  return (
    <figure className={`not-prose my-8 border-y border-themeBorder/50 py-4 text-textColor ${className}`}>
      {/* Quiet editorial header */}
      {(title || samplingLabel || toolbarExtra || hasTools) && (
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            {title && (
              <figcaption className="text-sm font-semibold text-textColor">
                {title}
                {samplingLabel && (
                  <span className="ms-2 font-mono text-[11px] font-normal text-textColor/50">
                    ({samplingLabel})
                  </span>
                )}
              </figcaption>
            )}
            {subtitle && <p className="mt-0.5 text-xs text-textColor/60">{subtitle}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            {toolbarExtra}
            {hasTools && (
              <button
                type="button"
                onClick={() => setShowTools((prev) => !prev)}
                className="text-textColor/55 underline decoration-themeBorder underline-offset-4 transition-colors hover:text-accent"
                aria-expanded={showTools}
              >
                {showTools ? 'Hide export' : 'Export / info'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Collapsible export & provenance strip */}
      {showTools && hasTools && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-themeBorder/40 pb-2.5 font-mono text-xs text-textColor/70">
          <div className="flex flex-wrap items-center gap-3">
            {onExportPNG && (
              <button type="button" onClick={onExportPNG} className="hover:text-accent">
                PNG
              </button>
            )}
            {onExportSVG && (
              <button type="button" onClick={onExportSVG} className="hover:text-accent">
                SVG
              </button>
            )}
            {onDownloadCSV && (
              <button type="button" onClick={onDownloadCSV} className="hover:text-accent">
                CSV
              </button>
            )}
            {onDownloadJSON && (
              <button type="button" onClick={onDownloadJSON} className="hover:text-accent">
                JSON
              </button>
            )}
          </div>
          {metadata && (
            <div className="text-[11px] text-textColor/60">
              {metadata.numericalMethod}
              {metadata.timeResolution ? ` · ${metadata.timeResolution}` : ''}
              {metadata.version ? ` · v${metadata.version}` : ''}
            </div>
          )}
        </div>
      )}

      {/* Main plot canvas */}
      <div className="relative w-full overflow-hidden">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-bgColor/75">
            <span className="font-mono text-xs text-textColor/70">Loading dataset…</span>
          </div>
        )}

        {error ? (
          <div className="py-6 text-center font-mono text-xs text-red-500">
            <p>Unable to load visualization: {error}</p>
            {staticFallbackSrc && (
              <img
                src={staticFallbackSrc}
                alt={staticFallbackAlt}
                className="mx-auto mt-3 max-h-64"
              />
            )}
          </div>
        ) : (
          children
        )}
      </div>

      {staticFallbackSrc && (
        <noscript>
          <img
            src={staticFallbackSrc}
            alt={staticFallbackAlt}
            className="mt-3 h-auto w-full"
          />
        </noscript>
      )}
    </figure>
  );
};
