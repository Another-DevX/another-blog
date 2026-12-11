import React, { useEffect, useState, useMemo, useRef } from 'react';
import type {
  DatasetManifest,
  DatasetEntry,
  DecodedDatasetEntry,
  ParameterAxis,
  InitialConditionSpec,
  ProvenanceMetadata,
} from '../../../lib/datasets/index.ts';
import { defaultDatasetLoader } from '../../../lib/datasets/index.ts';
import { VizFrame } from './VizFrame.tsx';
import { ScientificPlot } from './ScientificPlot.tsx';
import { PhasePortrait } from './PhasePortrait.tsx';
import { TrajectoryPlayer } from './TrajectoryPlayer.tsx';

export interface ParameterExplorerProps {
  manifestUrl?: string;
  manifest?: DatasetManifest;
  title?: string;
  syncGroup?: string;
  height?: number;
  staticFallbackSrc?: string;
  className?: string;
}

export const ParameterExplorer: React.FC<ParameterExplorerProps> = ({
  manifestUrl,
  manifest: initialManifest,
  title = 'Parameter Explorer',
  syncGroup = 'explorer-sync',
  height = 350,
  staticFallbackSrc,
  className = '',
}) => {
  const [manifest, setManifest] = useState<DatasetManifest | undefined>(initialManifest);
  const [loadingManifest, setLoadingManifest] = useState<boolean>(!initialManifest && !!manifestUrl);
  const [error, setError] = useState<string | null>(null);

  const [paramIndices, setParamIndices] = useState<Record<string, number>>({});
  const [selectedIcId, setSelectedIcId] = useState<string | undefined>(undefined);

  const [decodedEntry, setDecodedEntry] = useState<DecodedDatasetEntry | null>(null);
  const [loadingEntry, setLoadingEntry] = useState<boolean>(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Load manifest if URL provided
  useEffect(() => {
    if (!manifestUrl || initialManifest) return;
    const controller = new AbortController();
    setLoadingManifest(true);
    defaultDatasetLoader
      .loadManifest(manifestUrl, controller.signal)
      .then((m) => {
        setManifest(m);
        setLoadingManifest(false);
        // Initialize parameter indices to default values or 0
        const initialIndices: Record<string, number> = {};
        for (const axis of m.parameters) {
          const defVal = axis.defaultValue;
          const idx = defVal !== undefined ? axis.values.indexOf(defVal) : 0;
          initialIndices[axis.id] = idx >= 0 ? idx : 0;
        }
        setParamIndices(initialIndices);
        if (m.initialConditions && m.initialConditions.length > 0) {
          setSelectedIcId(m.initialConditions[0].id);
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message);
          setLoadingManifest(false);
        }
      });

    return () => controller.abort();
  }, [manifestUrl, initialManifest]);

  // When initialManifest changes or on mount if manifest provided
  useEffect(() => {
    if (initialManifest) {
      setManifest(initialManifest);
      const initialIndices: Record<string, number> = {};
      for (const axis of initialManifest.parameters) {
        const defVal = axis.defaultValue;
        const idx = defVal !== undefined ? axis.values.indexOf(defVal) : 0;
        initialIndices[axis.id] = idx >= 0 ? idx : 0;
      }
      setParamIndices(initialIndices);
      if (initialManifest.initialConditions && initialManifest.initialConditions.length > 0) {
        setSelectedIcId(initialManifest.initialConditions[0].id);
      }
    }
  }, [initialManifest]);

  // Current parameter values map
  const currentParams = useMemo(() => {
    if (!manifest) return {};
    const params: Record<string, number> = {};
    for (const axis of manifest.parameters) {
      const idx = paramIndices[axis.id] ?? 0;
      params[axis.id] = axis.values[idx] ?? axis.values[0];
    }
    return params;
  }, [manifest, paramIndices]);

  // Find and load matching DatasetEntry
  useEffect(() => {
    if (!manifest) return;
    const entry = defaultDatasetLoader.findEntry(manifest, currentParams, selectedIcId);
    if (!entry) {
      setError('No matching precomputed dataset entry found for these parameters.');
      setDecodedEntry(null);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoadingEntry(true);
    setError(null);

    defaultDatasetLoader
      .loadEntry(entry, controller.signal)
      .then((decoded) => {
        setDecodedEntry(decoded);
        setLoadingEntry(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message);
          setLoadingEntry(false);
        }
      });

    return () => controller.abort();
  }, [manifest, currentParams, selectedIcId]);

  if (loadingManifest) {
    return (
      <VizFrame title={title} loading={true} className={className}>
        <div className="h-48 flex items-center justify-center">Loading dataset manifest...</div>
      </VizFrame>
    );
  }

  if (!manifest) {
    return (
      <VizFrame title={title} error={error ?? 'No dataset manifest available'} className={className}>
        <div />
      </VizFrame>
    );
  }

  const fields = decodedEntry?.fields ?? {};
  const tField = fields['t'] ?? fields['time'];
  const xField = fields['x'] ?? fields['q'] ?? Object.values(fields)[0];
  const yField = fields['y'] ?? fields['p'] ?? Object.values(fields)[1];
  const zField = fields['z'];

  const observables = manifest.observables?.map((obs) => ({
    id: obs.id,
    label: obs.label,
    mathLabel: obs.symbol,
    data: fields[obs.id] ?? fields[obs.label] ?? [],
  }));

  return (
    <VizFrame
      title={manifest.title || title}
      subtitle={manifest.description}
      sampling={manifest.sampling}
      metadata={manifest.metadata}
      loading={loadingEntry}
      error={error}
      staticFallbackSrc={staticFallbackSrc}
      className={className}
    >
      <div className="space-y-4">
        {/* Parameter Controls */}
        <div className="p-3 bg-bgColor/40 rounded border border-themeBorder space-y-3">
          <h4 className="text-xs font-semibold uppercase text-accent tracking-wider">Physical Parameters</h4>
          {manifest.parameters.map((axis) => {
            const currentIdx = paramIndices[axis.id] ?? 0;
            const currentVal = axis.values[currentIdx] ?? axis.values[0];

            return (
              <div key={axis.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span>{axis.label} ({axis.symbol ?? axis.id}):</span>
                  <span className="font-semibold text-accent">{currentVal} {axis.unit ?? ''}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={axis.values.length - 1}
                  step={1}
                  value={currentIdx}
                  onChange={(e) => {
                    const idx = parseInt(e.target.value, 10);
                    setParamIndices({ ...paramIndices, [axis.id]: idx });
                  }}
                  className="w-full accent-accent"
                  aria-label={`Parameter ${axis.label}`}
                />
                <div className="flex flex-wrap gap-1 pt-1">
                  {axis.values.map((val, idx) => (
                    <button
                      key={idx}
                      onClick={() => setParamIndices({ ...paramIndices, [axis.id]: idx })}
                      className={`px-2 py-0.5 text-[10px] rounded border ${
                        currentIdx === idx ? 'border-accent bg-accent/10 text-accent' : 'border-themeBorder text-textColor/70'
                      }`}
                      aria-label={`Select ${axis.label} value ${val}`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Initial Condition Selector */}
          {manifest.initialConditions && manifest.initialConditions.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-themeBorder">
              <span className="text-xs font-semibold uppercase text-accent tracking-wider">Initial Conditions</span>
              <div className="flex flex-wrap gap-2">
                {manifest.initialConditions.map((ic) => (
                  <button
                    key={ic.id}
                    onClick={() => setSelectedIcId(ic.id)}
                    className={`px-2.5 py-1 text-xs rounded border ${
                      selectedIcId === ic.id ? 'border-accent bg-accent/10 text-accent font-semibold' : 'border-themeBorder'
                    }`}
                    aria-label={`Select initial condition ${ic.label}`}
                  >
                    {ic.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Synchronized Multi-Plot Views */}
        {xField && yField && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ScientificPlot
              title="Time Evolution"
              series={[
                {
                  id: 'obs-main',
                  label: manifest.observables?.[0]?.label ?? 'x(t)',
                  x: tField ?? Array.from({ length: xField.length }, (_, i) => i),
                  y: xField,
                  color: '#3b82f6',
                },
              ]}
              xAxis={{ label: 'Time', mathLabel: 't' }}
              yAxis={{ label: 'Observable' }}
              height={height}
              syncGroup={syncGroup}
              sampling={manifest.sampling}
            />

            {zField ? (
              <TrajectoryPlayer
                title="3D Phase Trajectory"
                mode="3d"
                x={xField}
                y={yField}
                z={zField}
                t={tField}
                observables={observables}
                height={height}
                syncGroup={syncGroup}
                sampling={manifest.sampling}
              />
            ) : (
              <PhasePortrait
                title="Phase Portrait"
                q={xField}
                p={yField}
                t={tField}
                qLabel="q"
                pLabel="p"
                height={height}
                syncGroup={syncGroup}
                sampling={manifest.sampling}
              />
            )}
          </div>
        )}
      </div>
    </VizFrame>
  );
};
