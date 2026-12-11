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

interface ModeEnergyEntry {
  t: number[];
  ex: number[];
  ey: number[];
  h: number[];
}

interface LyapunovEntry {
  label: string;
  t: number[];
  exponents: number[];
}

type Dataset<Entry> = { metadata: ProvenanceMetadata; entries: Entry[] };

const energyX: AxisConfig = { label: 'Dimensionless time', mathLabel: 't' };
const energyY: AxisConfig = { label: 'Energy in units of mc²', mathLabel: 'E/(mc^2)' };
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

function ModeEnergyComparison({ entries }: Dataset<ModeEnergyEntry>) {
  const orbit = entries[0];
  return (
    <ScientificPlot
      series={[
        { id: 'x-energy', label: 'Mode energy Eₓ', x: orbit.t, y: orbit.ex },
        { id: 'y-energy', label: 'Mode energy Eᵧ', x: orbit.t, y: orbit.ey },
        { id: 'total-energy', label: 'Relativistic Hamiltonian H', x: orbit.t, y: orbit.h, lineDash: [4, 3] },
      ]}
      xAxis={energyX} yAxis={energyY} showExportTools={false}
      title="Mode energies along one relativistic orbit"
    />
  );
}

function PhaseComparison({ entries }: Dataset<PhaseEntry>) {
  const [selected, setSelected] = useState(5);
  const orbits = entries.filter(({ relativisticEnergy }) => Math.round(relativisticEnergy) === selected);
  const initial = orbits[0]?.initial;
  const series = orbits.map((orbit) => ({
    id: orbit.model,
    label: orbit.model + ' (' + (orbit.model === 'Newtonian' ? 'H₀' : 'H') + ' = ' + orbit.h.toFixed(2) + ')',
    x: orbit.x,
    y: orbit.px,
  }));

  return (
    <>
      <label className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        Relativistic energy ℰ of the initial state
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
        showExportTools={false} title="Newtonian and relativistic phase portraits"
        subtitle="Choose an energy to compare both models at the same initial position and momentum." />
    </>
  );
}

function LyapunovComparison({ entries }: Dataset<LyapunovEntry>) {
  const series = entries.map((entry, index) => ({
    id: String(index),
    label: lyapunovLabels[index] ?? entry.label,
    x: entry.t,
    y: entry.exponents.map((exponent) => exponent > 0 ? exponent : Number.NaN),
    // Start with the generic and near-axis trajectories at the same anisotropy and energy.
    visible: index === 2 || index === 4,
  }));

  return (
    <>
      <ScientificPlot
        series={[
          ...series,
          { id: 'reference', label: '0.7 ln(T)/T', x: referenceTimes,
            y: referenceTimes.map((time) => 0.7 * Math.log(time) / time), lineDash: [3, 4] },
        ]}
        xAxis={lyapunovX} yAxis={lyapunovY} showExportTools={false}
        title="Finite-time Lyapunov exponents"
        subtitle="Select curves to compare their decay with 0.7 ln(T)/T. The log–log plot shows positive estimates."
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

const plotFiles = {
  phase: { file: 'phase-portraits.json', label: 'phase portrait data' },
  lyapunov: { file: 'lyapunov.json', label: 'Lyapunov data' },
  energy: { file: 'mode-energies.json', label: 'mode energy data' },
};

export function OscillatorPlots({ kind }: { kind: keyof typeof plotFiles }) {
  const [data, setData] = useState<Dataset<PhaseEntry> | Dataset<LyapunovEntry> | Dataset<ModeEnergyEntry>>();
  const [error, setError] = useState(false);
  const { file, label } = plotFiles[kind];
  const url = '/research/relativistic-chaos/' + file;

  useEffect(() => {
    const abort = new AbortController();
    fetch(url, { signal: abort.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Unavailable data');
        return response.json();
      })
      .then((dataset) => {
        if (!abort.signal.aborted) setData(dataset);
      })
      .catch(() => {
        if (!abort.signal.aborted) setError(true);
      });
    return () => abort.abort();
  }, [url]);

  return (
    <div className="not-prose my-5 text-textColor">
      {data && kind === 'phase' && <PhaseComparison {...data as Dataset<PhaseEntry>} />}
      {data && kind === 'lyapunov' && <LyapunovComparison {...data as Dataset<LyapunovEntry>} />}
      {data && kind === 'energy' && <ModeEnergyComparison {...data as Dataset<ModeEnergyEntry>} />}
      {!data && (
        <p role="status" className="text-sm text-textColor/70">
          {error ? 'The interactive plot could not load. The data are available below.' : 'Loading the interactive plot…'}
        </p>
      )}
      <a className="cactus-link text-sm" href={url} download>
        Download {label} (JSON)
      </a>
    </div>
  );
}
