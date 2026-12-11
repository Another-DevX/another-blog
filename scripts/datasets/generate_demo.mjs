#!/usr/bin/env node
/**
 * Synthetic technical demonstration dataset & SVG figure generator.
 * Pure Node.js ESM — no external dependencies.
 *
 * Outputs:
 *   - public/datasets/demo-oscillator/manifest.json + Float32Array .bin files
 *   - public/datasets/demo-lorenz/manifest.json + Float32Array .bin file
 *   - public/figures/demo/spectrum-light.svg
 *   - public/figures/demo/spectrum-dark.svg
 *   - public/figures/demo/phase-fallback.svg
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..');

const OSCILLATOR_DIR = path.join(ROOT, 'public', 'datasets', 'demo-oscillator');
const LORENZ_DIR = path.join(ROOT, 'public', 'datasets', 'demo-lorenz');
const FIGURES_DIR = path.join(ROOT, 'public', 'figures', 'demo');

fs.mkdirSync(OSCILLATOR_DIR, { recursive: true });
fs.mkdirSync(LORENZ_DIR, { recursive: true });
fs.mkdirSync(FIGURES_DIR, { recursive: true });

const GENERATED_AT = '2026-01-15T00:00:00.000Z';

/**
 * Packs named Float32Arrays sequentially into a single Buffer and returns
 * both the Buffer and the BinaryFieldSpec map with byte offsets.
 */
function packFloat32Fields(fieldEntries) {
  let totalBytes = 0;
  for (const [, spec] of fieldEntries) {
    totalBytes += spec.data.length * 4;
  }

  const buffer = Buffer.alloc(totalBytes);
  const fields = {};
  let offset = 0;

  for (const [key, spec] of fieldEntries) {
    const f32 = new Float32Array(spec.data);
    const bytes = Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength);
    bytes.copy(buffer, offset);

    fields[key] = {
      name: spec.name ?? key,
      dtype: 'float32',
      shape: [f32.length],
      offset,
      length: f32.length,
      ...(spec.unit ? { unit: spec.unit } : {}),
      ...(spec.symbol ? { symbol: spec.symbol } : {}),
      ...(spec.label ? { label: spec.label } : {}),
    };

    offset += bytes.byteLength;
  }

  return { buffer, fields, byteLength: totalBytes };
}

/**
 * 1. Damped Harmonic Oscillator: x'' + 2 * zeta * omega0 * x' + omega0^2 * x = 0
 * Integrated with classical 4th-order Runge-Kutta (RK4).
 */
function integrateOscillator({ zeta, omega0, x0, v0, dt, steps }) {
  const n = steps + 1;
  const t = new Float32Array(n);
  const x = new Float32Array(n);
  const v = new Float32Array(n);
  const energy = new Float32Array(n);

  const deriv = (xi, vi) => [vi, -2 * zeta * omega0 * vi - omega0 * omega0 * xi];

  let curT = 0;
  let curX = x0;
  let curV = v0;

  for (let i = 0; i < n; i++) {
    t[i] = curT;
    x[i] = curX;
    v[i] = curV;
    energy[i] = 0.5 * curV * curV + 0.5 * omega0 * omega0 * curX * curX;

    if (i < steps) {
      const [k1x, k1v] = deriv(curX, curV);
      const [k2x, k2v] = deriv(curX + 0.5 * dt * k1x, curV + 0.5 * dt * k1v);
      const [k3x, k3v] = deriv(curX + 0.5 * dt * k2x, curV + 0.5 * dt * k2v);
      const [k4x, k4v] = deriv(curX + dt * k3x, curV + dt * k3v);

      curX += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      curV += (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      curT = (i + 1) * dt;
    }
  }

  return { t, x, v, energy };
}

function generateOscillatorDataset() {
  const omega0 = 2.0;
  const dt = 0.02;
  const steps = 600; // t in [0, 12], 601 samples
  const zetaValues = [0.05, 0.25, 0.7, 1.2];
  const initialConditions = [
    {
      id: 'ic0',
      label: 'Displaced release (x0 = 1, v0 = 0)',
      values: { x0: 1.0, v0: 0.0 },
      description: 'Unit displacement released from rest.',
    },
    {
      id: 'ic1',
      label: 'Impulse kick (x0 = 0, v0 = 2)',
      values: { x0: 0.0, v0: 2.0 },
      description: 'Equilibrium position with initial velocity impulse.',
    },
  ];

  const entries = [];

  for (const zeta of zetaValues) {
    for (const ic of initialConditions) {
      const { t, x, v, energy } = integrateOscillator({
        zeta,
        omega0,
        x0: ic.values.x0,
        v0: ic.values.v0,
        dt,
        steps,
      });

      const zetaTag = zeta.toFixed(2).replace('.', 'p');
      const filename = `zeta-${zetaTag}-${ic.id}.bin`;
      const binaryUrl = `/datasets/demo-oscillator/${filename}`;

      // Order x and v first so ParameterExplorer's default fallback pairs (x, v) for PhasePortrait
      const { buffer, fields, byteLength } = packFloat32Fields([
        ['x', { data: x, label: 'Displacement', symbol: 'x(t)', unit: 'm' }],
        ['v', { data: v, label: 'Velocity', symbol: 'v(t)', unit: 'm/s' }],
        ['t', { data: t, label: 'Time', symbol: 't', unit: 's' }],
        ['energy', { data: energy, label: 'Mechanical Energy', symbol: 'E(t)', unit: 'J' }],
      ]);

      fs.writeFileSync(path.join(OSCILLATOR_DIR, filename), buffer);

      entries.push({
        id: `osc-zeta-${zetaTag}-${ic.id}`,
        params: { zeta },
        initialConditionId: ic.id,
        binaryUrl,
        byteLength,
        fields,
        sampling: 'discrete',
      });
    }
  }

  const manifest = {
    id: 'demo-oscillator',
    title: 'Damped Harmonic Oscillator (Synthetic Fixture)',
    description:
      'Precomputed RK4 trajectories of the linear damped harmonic oscillator across four damping regimes (underdamped to overdamped) and two initial conditions.',
    sampling: 'discrete',
    parameters: [
      {
        id: 'zeta',
        label: 'Damping Ratio',
        symbol: '\\zeta',
        unit: '1',
        sampling: 'discrete',
        values: zetaValues,
        defaultValue: 0.25,
        description: 'Dimensionless damping ratio controlling underdamped (zeta < 1) vs overdamped (zeta > 1) response.',
      },
    ],
    initialConditions,
    observables: [
      { id: 'x', label: 'Displacement', symbol: 'x(t)', unit: 'm' },
      { id: 'v', label: 'Velocity', symbol: 'v(t)', unit: 'm/s' },
      { id: 'energy', label: 'Mechanical Energy', symbol: 'E(t)', unit: 'J' },
    ],
    entries,
    metadata: {
      numericalMethod: 'Classical 4th-order Runge-Kutta (RK4), fixed step',
      timeResolution: 'dt = 0.02 s, T = 12.0 s (601 samples)',
      tolerances: { dt: 0.02, omega0: 2.0 },
      version: '1.0.0',
      provenance: 'Synthetic demonstration fixture generated by scripts/datasets/generate_demo.mjs',
      units: {
        t: 's',
        x: 'm',
        v: 'm/s',
        energy: 'J',
        zeta: '1',
      },
      generatedAt: GENERATED_AT,
    },
  };

  const manifestPath = path.join(OSCILLATOR_DIR, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return manifestPath;
}

/**
 * 2. 3D Lorenz Attractor:
 *   dx/dt = sigma * (y - x)
 *   dy/dt = x * (rho - z) - y
 *   dz/dt = x * y - beta * z
 */
function integrateLorenz({ sigma, rho, beta, x0, y0, z0, dt, steps }) {
  const n = steps + 1;
  const t = new Float32Array(n);
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const z = new Float32Array(n);

  const deriv = (xi, yi, zi) => [
    sigma * (yi - xi),
    xi * (rho - zi) - yi,
    xi * yi - beta * zi,
  ];

  let curT = 0;
  let curX = x0;
  let curY = y0;
  let curZ = z0;

  for (let i = 0; i < n; i++) {
    t[i] = curT;
    x[i] = curX;
    y[i] = curY;
    z[i] = curZ;

    if (i < steps) {
      const [k1x, k1y, k1z] = deriv(curX, curY, curZ);
      const [k2x, k2y, k2z] = deriv(
        curX + 0.5 * dt * k1x,
        curY + 0.5 * dt * k1y,
        curZ + 0.5 * dt * k1z
      );
      const [k3x, k3y, k3z] = deriv(
        curX + 0.5 * dt * k2x,
        curY + 0.5 * dt * k2y,
        curZ + 0.5 * dt * k2z
      );
      const [k4x, k4y, k4z] = deriv(
        curX + dt * k3x,
        curY + dt * k3y,
        curZ + dt * k3z
      );

      curX += (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      curY += (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
      curZ += (dt / 6) * (k1z + 2 * k2z + 2 * k3z + k4z);
      curT = (i + 1) * dt;
    }
  }

  return { t, x, y, z };
}

function generateLorenzDataset() {
  const sigma = 10.0;
  const rho = 28.0;
  const beta = 8.0 / 3.0;
  const dt = 0.01;
  const steps = 2500; // t in [0, 25], 2501 samples

  const { t, x, y, z } = integrateLorenz({
    sigma,
    rho,
    beta,
    x0: 1.0,
    y0: 1.0,
    z0: 1.0,
    dt,
    steps,
  });

  const filename = 'lorenz-rho28.bin';
  const binaryUrl = `/datasets/demo-lorenz/${filename}`;
  const { buffer, fields, byteLength } = packFloat32Fields([
    ['t', { data: t, label: 'Time', symbol: 't', unit: '1' }],
    ['x', { data: x, label: 'Convective Intensity', symbol: 'x(t)', unit: '1' }],
    ['y', { data: y, label: 'Horizontal Temperature Gradient', symbol: 'y(t)', unit: '1' }],
    ['z', { data: z, label: 'Vertical Temperature Deviation', symbol: 'z(t)', unit: '1' }],
  ]);

  fs.writeFileSync(path.join(LORENZ_DIR, filename), buffer);

  const manifest = {
    id: 'demo-lorenz',
    title: 'Lorenz-63 Strange Attractor (Synthetic Fixture)',
    description:
      'Precomputed 3D RK4 trajectory of the Lorenz-63 system in the chaotic regime (sigma = 10, rho = 28, beta = 8/3).',
    sampling: 'discrete',
    parameters: [
      {
        id: 'rho',
        label: 'Rayleigh Parameter',
        symbol: '\\rho',
        unit: '1',
        sampling: 'discrete',
        values: [28],
        defaultValue: 28,
        description: 'Dimensionless Rayleigh number above the chaotic threshold.',
      },
    ],
    initialConditions: [
      {
        id: 'ic-default',
        label: '(x0, y0, z0) = (1, 1, 1)',
        values: { x0: 1.0, y0: 1.0, z0: 1.0 },
      },
    ],
    observables: [
      { id: 'x', label: 'x(t)', symbol: 'x(t)', unit: '1' },
      { id: 'y', label: 'y(t)', symbol: 'y(t)', unit: '1' },
      { id: 'z', label: 'z(t)', symbol: 'z(t)', unit: '1' },
    ],
    entries: [
      {
        id: 'lorenz-rho-28',
        params: { rho: 28 },
        initialConditionId: 'ic-default',
        binaryUrl,
        byteLength,
        fields,
        sampling: 'discrete',
      },
    ],
    metadata: {
      numericalMethod: 'Classical 4th-order Runge-Kutta (RK4), fixed step',
      timeResolution: 'dt = 0.01, T = 25.0 (2501 samples)',
      tolerances: { dt: 0.01, sigma: 10, beta: 2.6666667 },
      version: '1.0.0',
      provenance: 'Synthetic demonstration fixture generated by scripts/datasets/generate_demo.mjs',
      units: {
        t: '1',
        x: '1',
        y: '1',
        z: '1',
        rho: '1',
      },
      generatedAt: GENERATED_AT,
    },
  };

  const manifestPath = path.join(LORENZ_DIR, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  return manifestPath;
}

/**
 * 3. Clean SVG Scientific Diagrams (Explicit Light / Dark Variants + Phase Fallback)
 */
function buildSpectrumSvg(theme) {
  const isDark = theme === 'dark';
  const bg = isDark ? '#1d1f21' : '#fafafa';
  const surface = isDark ? '#25282c' : '#ffffff';
  const text = isDark ? '#e6e8eb' : '#1f2328';
  const muted = isDark ? '#9aa0a6' : '#57606a';
  const grid = isDark ? '#32363c' : '#e5e7eb';
  const axis = isDark ? '#6e7681' : '#374151';

  const curves = [
    { zeta: 0.15, label: 'ζ = 0.15 (underdamped)', color: isDark ? '#60a5fa' : '#2563eb' },
    { zeta: 0.35, label: 'ζ = 0.35 (moderate)', color: isDark ? '#34d399' : '#059669' },
    { zeta: 0.70, label: 'ζ = 0.70 (near-critical)', color: isDark ? '#fbbf24' : '#d97706' },
    { zeta: 1.20, label: 'ζ = 1.20 (overdamped)', color: isDark ? '#f87171' : '#dc2626' },
  ];

  const W = 720;
  const H = 420;
  const pad = { left: 74, right: 32, top: 44, bottom: 58 };
  const pw = W - pad.left - pad.right;
  const ph = H - pad.top - pad.bottom;

  const rMin = 0.0;
  const rMax = 2.6;
  const hMin = 0.0;
  const hMax = 3.6;

  const mapX = (r) => pad.left + ((r - rMin) / (rMax - rMin)) * pw;
  const mapY = (val) => pad.top + ph - ((val - hMin) / (hMax - hMin)) * ph;

  const gridLines = [];
  for (let r = 0; r <= 2.5 + 1e-9; r += 0.5) {
    const x = mapX(r).toFixed(1);
    gridLines.push(
      `<line x1="${x}" y1="${pad.top}" x2="${x}" y2="${pad.top + ph}" stroke="${grid}" stroke-width="1" />`,
      `<text x="${x}" y="${pad.top + ph + 20}" text-anchor="middle" fill="${muted}" font-size="11" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">${r.toFixed(1)}</text>`
    );
  }
  for (let h = 0; h <= 3.5 + 1e-9; h += 0.5) {
    const y = mapY(h).toFixed(1);
    gridLines.push(
      `<line x1="${pad.left}" y1="${y}" x2="${pad.left + pw}" y2="${y}" stroke="${grid}" stroke-width="1" />`,
      `<text x="${pad.left - 10}" y="${(Number(y) + 4).toFixed(1)}" text-anchor="end" fill="${muted}" font-size="11" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">${h.toFixed(1)}</text>`
    );
  }

  // Resonance line at omega/omega0 = 1
  const resX = mapX(1.0).toFixed(1);

  const pathElements = curves.map(({ zeta, color }) => {
    const pts = [];
    const nPts = 260;
    for (let i = 0; i <= nPts; i++) {
      const r = rMin + (i / nPts) * (rMax - rMin);
      const denom = Math.sqrt((1 - r * r) ** 2 + (2 * zeta * r) ** 2);
      const gain = Math.min(hMax, 1 / denom);
      pts.push(`${mapX(r).toFixed(2)},${mapY(gain).toFixed(2)}`);
    }
    return `<polyline fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round" points="${pts.join(' ')}" />`;
  });

  const legendItems = curves
    .map(({ label, color }, idx) => {
      const ly = pad.top + 22 + idx * 20;
      const lx = pad.left + pw - 200;
      return `
        <line x1="${lx}" y1="${ly}" x2="${lx + 20}" y2="${ly}" stroke="${color}" stroke-width="2.5" />
        <text x="${lx + 28}" y="${ly + 4}" fill="${text}" font-size="11.5" font-family="ui-sans-serif, system-ui, sans-serif">${label}</text>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Frequency response magnitude |H(ω/ω0)| across damping ratios (${theme} theme)">
  <rect width="${W}" height="${H}" fill="${bg}" />
  <rect x="${pad.left}" y="${pad.top}" width="${pw}" height="${ph}" fill="${surface}" stroke="${grid}" stroke-width="1" />

  <text x="${W / 2}" y="26" text-anchor="middle" fill="${text}" font-size="14" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">Harmonic Oscillator Frequency Response |H(ω / ω₀)| (${isDark ? 'Dark' : 'Light'} Variant)</text>

  ${gridLines.join('\n  ')}

  <line x1="${resX}" y1="${pad.top}" x2="${resX}" y2="${pad.top + ph}" stroke="${muted}" stroke-width="1.2" stroke-dasharray="5,4" />
  <text x="${Number(resX) + 6}" y="${pad.top + 16}" fill="${muted}" font-size="11" font-family="ui-monospace, SFMono-Regular, Menlo, monospace">ω = ω₀</text>

  ${pathElements.join('\n  ')}

  <line x1="${pad.left}" y1="${pad.top + ph}" x2="${pad.left + pw}" y2="${pad.top + ph}" stroke="${axis}" stroke-width="1.5" />
  <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + ph}" stroke="${axis}" stroke-width="1.5" />

  <text x="${pad.left + pw / 2}" y="${H - 14}" text-anchor="middle" fill="${text}" font-size="12.5" font-family="ui-sans-serif, system-ui, sans-serif">Normalized Driving Frequency ω / ω₀</text>
  <text x="20" y="${pad.top + ph / 2}" text-anchor="middle" fill="${text}" font-size="12.5" font-family="ui-sans-serif, system-ui, sans-serif" transform="rotate(-90 20 ${pad.top + ph / 2})">Amplitude Gain |H(ω / ω₀)|</text>

  <rect x="${pad.left + pw - 212}" y="${pad.top + 6}" width="204" height="92" rx="4" fill="${surface}" fill-opacity="0.92" stroke="${grid}" stroke-width="1" />
  ${legendItems}
</svg>
`;
}

function buildPhaseFallbackSvg() {
  const W = 680;
  const H = 400;
  const pad = { left: 68, right: 28, top: 40, bottom: 52 };
  const pw = W - pad.left - pad.right;
  const ph = H - pad.top - pad.bottom;

  const xMin = -1.2;
  const xMax = 1.2;
  const vMin = -2.4;
  const vMax = 2.4;

  const mapX = (val) => pad.left + ((val - xMin) / (xMax - xMin)) * pw;
  const mapY = (val) => pad.top + ph - ((val - vMin) / (vMax - vMin)) * ph;

  const traj1 = integrateOscillator({ zeta: 0.15, omega0: 2.0, x0: 1.0, v0: 0.0, dt: 0.02, steps: 450 });
  const traj2 = integrateOscillator({ zeta: 0.15, omega0: 2.0, x0: 0.0, v0: 2.0, dt: 0.02, steps: 450 });

  const toPoints = (tr) => {
    const pts = [];
    for (let i = 0; i < tr.x.length; i += 2) {
      pts.push(`${mapX(tr.x[i]).toFixed(2)},${mapY(tr.v[i]).toFixed(2)}`);
    }
    return pts.join(' ');
  };

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Static fallback phase portrait of damped harmonic oscillator trajectories">
  <rect width="${W}" height="${H}" fill="#fafafa" />
  <rect x="${pad.left}" y="${pad.top}" width="${pw}" height="${ph}" fill="#ffffff" stroke="#e5e7eb" stroke-width="1" />

  <text x="${W / 2}" y="24" text-anchor="middle" fill="#1f2328" font-size="13.5" font-weight="600" font-family="ui-sans-serif, system-ui, sans-serif">Phase-Space Portrait (x, v) — Static Fallback (ζ = 0.15, ω₀ = 2.0)</text>

  <line x1="${mapX(0).toFixed(1)}" y1="${pad.top}" x2="${mapX(0).toFixed(1)}" y2="${pad.top + ph}" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="4,4" />
  <line x1="${pad.left}" y1="${mapY(0).toFixed(1)}" x2="${pad.left + pw}" y2="${mapY(0).toFixed(1)}" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="4,4" />

  <polyline fill="none" stroke="#2563eb" stroke-width="2.1" points="${toPoints(traj1)}" />
  <polyline fill="none" stroke="#059669" stroke-width="2.1" stroke-dasharray="6,3" points="${toPoints(traj2)}" />

  <circle cx="${mapX(1.0).toFixed(1)}" cy="${mapY(0.0).toFixed(1)}" r="4.5" fill="#2563eb" />
  <circle cx="${mapX(0.0).toFixed(1)}" cy="${mapY(2.0).toFixed(1)}" r="4.5" fill="#059669" />
  <circle cx="${mapX(0.0).toFixed(1)}" cy="${mapY(0.0).toFixed(1)}" r="4" fill="#dc2626" />

  <line x1="${pad.left}" y1="${pad.top + ph}" x2="${pad.left + pw}" y2="${pad.top + ph}" stroke="#374151" stroke-width="1.4" />
  <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${pad.top + ph}" stroke="#374151" stroke-width="1.4" />

  <text x="${pad.left + pw / 2}" y="${H - 14}" text-anchor="middle" fill="#1f2328" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif">Displacement x (m)</text>
  <text x="18" y="${pad.top + ph / 2}" text-anchor="middle" fill="#1f2328" font-size="12" font-family="ui-sans-serif, system-ui, sans-serif" transform="rotate(-90 18 ${pad.top + ph / 2})">Velocity v (m/s)</text>

  <rect x="${pad.left + pw - 196}" y="${pad.top + 8}" width="188" height="68" rx="4" fill="#ffffff" fill-opacity="0.92" stroke="#e5e7eb" stroke-width="1" />
  <line x1="${pad.left + pw - 186}" y1="${pad.top + 24}" x2="${pad.left + pw - 166}" y2="${pad.top + 24}" stroke="#2563eb" stroke-width="2.2" />
  <text x="${pad.left + pw - 158}" y="${pad.top + 28}" fill="#1f2328" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">IC0: (x₀, v₀) = (1, 0)</text>
  <line x1="${pad.left + pw - 186}" y1="${pad.top + 44}" x2="${pad.left + pw - 166}" y2="${pad.top + 44}" stroke="#059669" stroke-width="2.2" stroke-dasharray="5,3" />
  <text x="${pad.left + pw - 158}" y="${pad.top + 48}" fill="#1f2328" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">IC1: (x₀, v₀) = (0, 2)</text>
  <circle cx="${pad.left + pw - 176}" cy="${pad.top + 64}" r="3.5" fill="#dc2626" />
  <text x="${pad.left + pw - 158}" y="${pad.top + 68}" fill="#1f2328" font-size="11" font-family="ui-sans-serif, system-ui, sans-serif">Stable focus (0, 0)</text>
</svg>
`;
}

function generateFigures() {
  const lightPath = path.join(FIGURES_DIR, 'spectrum-light.svg');
  const darkPath = path.join(FIGURES_DIR, 'spectrum-dark.svg');
  const fallbackPath = path.join(FIGURES_DIR, 'phase-fallback.svg');

  fs.writeFileSync(lightPath, buildSpectrumSvg('light'), 'utf8');
  fs.writeFileSync(darkPath, buildSpectrumSvg('dark'), 'utf8');
  fs.writeFileSync(fallbackPath, buildPhaseFallbackSvg(), 'utf8');

  return [lightPath, darkPath, fallbackPath];
}

const oscManifest = generateOscillatorDataset();
const lorenzManifest = generateLorenzDataset();
const figPaths = generateFigures();

console.log('Generated synthetic demo datasets and figures:');
console.log(' -', path.relative(ROOT, oscManifest));
console.log(' -', path.relative(ROOT, lorenzManifest));
for (const p of figPaths) {
  console.log(' -', path.relative(ROOT, p));
}
