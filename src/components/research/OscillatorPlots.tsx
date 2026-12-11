import { useEffect, useState } from 'react';
import type { ProvenanceMetadata } from '../../lib/datasets/types';
import type { AxisConfig } from '../../lib/viz/types';
import { ScientificPlot } from '../scientific/viz/ScientificPlot';

interface PhaseEntry {
  model: 'Newtonian' | 'Relativistic';
  h: number;
  relativisticEnergy: number;
  initial: number[];
  timeEnd: number;
  x: number[];
  px: number[];
}

interface LyapunovEntry {
  label: string;
  t: number[];
  exponents: number[];
}

type Dataset<Entry> = { metadata: ProvenanceMetadata; entries: Entry[] };

const phaseX: AxisConfig = { label: 'Position x', mathLabel: 'x' };
const phaseY: AxisConfig = { label: 'Momentum pₓ', mathLabel: 'p_x' };
const lyapunovX: AxisConfig = { label: 'Time T', mathLabel: 'T', scale: 'log', domain: [100, 20000] };
const lyapunovY: AxisConfig = { label: 'Lyapunov exponent', mathLabel: '\\lambda(T)', scale: 'log', domain: [2e-4, 3e-2] };
const lyapunovLabels = [
  'Isotropic control',
  'Axially symmetric, near z',
  'Anisotropic 3D, generic',
  'Anisotropic 2D, separatrix',
  'Anisotropic 3D, near z',
];
const referenceTimes = Array.from({ length: 200 }, (_, i) => 200 * 100 ** (i / 199));

function PhaseComparison({ entries, metadata }: Dataset<PhaseEntry>) {
  const [selected, setSelected] = useState(5);
  const orbits = entries.filter(({ relativisticEnergy }) => Math.round(relativisticEnergy) === selected);
  const initial = orbits[0]?.initial;
  const series = orbits.map((orbit) => ({
    id: orbit.model,
    label: orbit.model + ' (H = ' + orbit.h.toFixed(2) + ')',
    x: orbit.x,
    y: orbit.px,
  }));

  return (
    <>
      <label className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        Relativistic energy ℰ of the shared initial state
        <select value={selected} onChange={(event) => setSelected(Number(event.target.value))}
          className="rounded border border-themeBorder bg-bgColor px-2 py-1">
          <option value="5">5</option>
          <option value="30">30</option>
        </select>
      </label>
      {initial && <p className="mb-3 text-sm">
        Initial (x, pₓ, pᵧ) = ({initial[0].toFixed(2)}, {initial[3].toFixed(2)}, {initial[4].toFixed(4)}).
        {orbits.map((orbit) => ' ' + orbit.model + ' run ends at T = ' + orbit.timeEnd + '.')}
      </p>}
      <ScientificPlot key={selected} series={series} xAxis={phaseX} yAxis={phaseY}
        sampling="discrete" metadata={metadata} title="Phase portraits from the same initial state" />
    </>
  );
}

function LyapunovComparison({ entries, metadata }: Dataset<LyapunovEntry>) {
  const series = entries.map((entry, index) => ({
    id: String(index),
    label: lyapunovLabels[index] ?? entry.label,
    x: entry.t,
    y: entry.exponents.map((exponent) => exponent > 0 ? exponent : Number.NaN),
  }));

  return (
    <>
      <ScientificPlot
        series={[
          ...series,
          { id: 'reference', label: '0.7 ln(T)/T', x: referenceTimes,
            y: referenceTimes.map((time) => 0.7 * Math.log(time) / time), lineDash: [3, 4] },
        ]}
        xAxis={lyapunovX} yAxis={lyapunovY} sampling="discrete" metadata={metadata}
        title="Finite-time Lyapunov exponents" subtitle="Log–log axes. Nonpositive estimates are omitted from the plot."
      />
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer">Read the final values</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          {entries.map((entry, index) => (
            <li key={entry.label}>
              {lyapunovLabels[index]}:
              {' λ = ' + entry.exponents.at(-1)?.toExponential(4) + ' at T = ' + entry.t.at(-1)}
            </li>
          ))}
        </ul>
      </details>
    </>
  );
}

export function OscillatorPlots({ kind }: { kind: 'phase' | 'lyapunov' }) {
  const [active, setActive] = useState(false);
  const [data, setData] = useState<Dataset<PhaseEntry> | Dataset<LyapunovEntry>>();
  const [error, setError] = useState(false);
  const url = '/research/relativistic-chaos/' + (kind === 'phase' ? 'phase-portraits.json' : 'lyapunov.json');

  useEffect(() => {
    if (!active) return;
    const abort = new AbortController();
    fetch(url, { signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Unavailable data');
        return response.json();
      })
      .then(setData)
      .catch(() => {
        if (!abort.signal.aborted) {
          setError(true);
          setActive(false);
        }
      });
    return () => abort.abort();
  }, [active, url]);

  return (
    <div className="not-prose my-5 text-textColor">
      {data ? (
        kind === 'phase' ? (
          <PhaseComparison {...data as Dataset<PhaseEntry>} />
        ) : (
          <LyapunovComparison {...data as Dataset<LyapunovEntry>} />
        )
      ) : (
        <>
          <button type="button" disabled={active} onClick={() => { setError(false); setActive(true); }}
            className="rounded border border-themeBorder px-3 py-1.5 text-sm hover:border-accent">
            {active ? 'Loading trajectories…' : kind === 'phase' ? 'Explore phase portraits' : 'Explore Lyapunov convergence'}
          </button>
          {error && <p role="status" className="mt-2 text-sm">Could not load the numerical data. Try again.</p>}
        </>
      )}
    </div>
  );
}
