import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ManifestValidationError,
  validateManifest,
  bytesPerElement,
  decodeBinaryField,
  decodeDatasetBuffer,
  DatasetLoader,
  downsampleLTTB,
  computeDerived,
  runDatasetWorkerTask,
} from '../src/lib/datasets/index.ts';
import {
  createLinearScale,
  createLogScale,
  formatScientific,
  computeDataBounds,
} from '../src/lib/viz/scales.ts';
import {
  serializeCSV,
  serializeJSON,
  generatePlotSVG,
} from '../src/lib/viz/exporters.ts';
import {
  getSyncState,
  setSyncState,
  subscribeSyncGroup,
  resetSyncGroup,
} from '../src/lib/viz/syncStore.ts';
import { readVizTheme, resolveCssColor } from '../src/lib/viz/theme.ts';
import { sampleColormap, buildColormapLUT } from '../src/lib/viz/colormaps.ts';
import { vizRegistry } from '../src/lib/viz/registry.ts';

describe('Dataset Layer Unit Tests', () => {
  const validManifestData = {
    id: 'test-dataset',
    title: 'Test Dataset',
    sampling: 'discrete',
    parameters: [
      {
        id: 'alpha',
        label: 'Alpha',
        sampling: 'discrete',
        values: [0.1, 0.5, 1.0],
      },
    ],
    entries: [
      {
        id: 'entry-1',
        params: { alpha: 0.1 },
        binaryUrl: 'https://example.com/data1.bin',
        fields: {
          time: {
            name: 'time',
            dtype: 'float64',
            shape: [3],
            offset: 0,
            length: 3,
          },
          values: {
            name: 'values',
            dtype: 'float32',
            shape: [3],
            offset: 24,
            length: 3,
          },
        },
      },
    ],
    metadata: {
      numericalMethod: 'Runge-Kutta 4th order',
      version: '1.0.0',
      provenance: 'Generated locally for testing',
      units: { time: 's', values: 'm' },
    },
  };

  it('validateManifest: accepts valid manifest', () => {
    const manifest = validateManifest(validManifestData);
    assert.equal(manifest.id, 'test-dataset');
    assert.equal(manifest.parameters.length, 1);
  });

  it('validateManifest: throws on missing required fields or invalid values', () => {
    assert.throws(() => validateManifest({ ...validManifestData, id: '' }), ManifestValidationError);
    assert.throws(() => validateManifest({ ...validManifestData, sampling: 'invalid-sampling' }), ManifestValidationError);
    assert.throws(
      () =>
        validateManifest({
          ...validManifestData,
          parameters: [{ id: 'alpha', label: 'Alpha', sampling: 'discrete', values: [1.0, 0.5] }], // unsorted
        }),
      ManifestValidationError
    );
    assert.throws(
      () =>
        validateManifest({
          ...validManifestData,
          entries: [
            {
              ...validManifestData.entries[0],
              fields: {
                bad: { name: 'bad', dtype: 'unknown', shape: [3], offset: 0, length: 3 },
              },
            },
          ],
        }),
      ManifestValidationError
    );
  });

  it('bytesPerElement and binary decoding works correctly', () => {
    assert.equal(bytesPerElement('float32'), 4);
    assert.equal(bytesPerElement('float64'), 8);
    assert.equal(bytesPerElement('int32'), 4);

    // Construct buffer: 3 float64s (24 bytes) + 3 float32s (12 bytes) = 36 bytes
    const buffer = new ArrayBuffer(36);
    const f64View = new Float64Array(buffer, 0, 3);
    f64View.set([0.0, 1.0, 2.0]);

    const f32View = new Float32Array(buffer, 24, 3);
    f32View.set([10.5, 20.5, 30.5]);

    const entry = validManifestData.entries[0];
    const decoded = decodeDatasetBuffer(buffer, entry);

    assert.equal(decoded.fields.time instanceof Float64Array, true);
    assert.deepEqual(Array.from(decoded.fields.time), [0.0, 1.0, 2.0]);

    assert.equal(decoded.fields.values instanceof Float32Array, true);
    assert.deepEqual(Array.from(decoded.fields.values), [10.5, 20.5, 30.5]);
  });

  it('DatasetLoader fetches manifest and binary with mock fetcher and handles findEntry', async () => {
    const mockBuffer = new ArrayBuffer(36);
    const loader = new DatasetLoader({
      fetcher: async (url: any) => {
        if (typeof url === 'string' && url.endsWith('.json')) {
          return {
            ok: true,
            json: async () => validManifestData,
          } as Response;
        } else {
          return {
            ok: true,
            arrayBuffer: async () => mockBuffer,
          } as Response;
        }
      },
    });

    const manifest = await loader.loadManifest('https://example.com/manifest.json');
    assert.equal(manifest.id, 'test-dataset');

    const found = loader.findEntry(manifest, { alpha: 0.1 });
    assert.notEqual(found, undefined);
    assert.equal(found?.id, 'entry-1');

    const notFound = loader.findEntry(manifest, { alpha: 0.9 });
    assert.equal(notFound, undefined);

    const decodedEntry = await loader.loadEntry(manifest.entries[0]);
    assert.equal(decodedEntry.byteLength, 36);

    loader.clearCache();
  });

  it('downsampleLTTB and computeDerived and worker task fallback', async () => {
    const x = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const y = [0, 2, 1, 4, 3, 6, 5, 8, 7, 10];

    const lttbRes = downsampleLTTB(x, y, 5);
    assert.equal(lttbRes.x.length, 5);
    assert.equal(lttbRes.y.length, 5);

    const mag = computeDerived('magnitude', [3, 4], [4, 3]);
    assert.deepEqual(Array.from(mag), [5, 5]);

    const energy = computeDerived('energy', [2, 4]);
    assert.deepEqual(Array.from(energy), [2, 8]);

    const diff = computeDerived('diff', [1, 3, 6], undefined, 1);
    assert.deepEqual(Array.from(diff), [2, 2.5, 3]);

    const workerRes = await runDatasetWorkerTask({
      type: 'derived',
      op: 'magnitude',
      a: new Float64Array([3]),
      b: new Float64Array([4]),
    });
    assert.equal(workerRes.type, 'derived');
    if (workerRes.type === 'derived') {
      assert.deepEqual(Array.from(workerRes.values), [5]);
    }
  });
});

describe('Core Viz Engine Unit Tests', () => {
  it('createLinearScale forward/invert roundtrip and nice ticks', () => {
    const scale = createLinearScale([0, 100], [0, 500]);
    assert.equal(scale.forward(50), 250);
    assert.equal(scale.invert(250), 50);
    assert.equal(scale.forward(0), 0);
    assert.equal(scale.forward(100), 500);

    const ticks = scale.ticks(5);
    assert.ok(ticks.length >= 3);
    for (const tick of ticks) {
      assert.ok(tick.value >= 0 && tick.value <= 100);
      assert.ok(Math.abs(tick.position - scale.forward(tick.value)) < 1e-6);
    }
  });

  it('createLogScale forward/invert roundtrip and decade ticks', () => {
    const scale = createLogScale([1, 1000], [0, 300]);
    assert.ok(Math.abs(scale.forward(1) - 0) < 1e-6);
    assert.ok(Math.abs(scale.forward(10) - 100) < 1e-6);
    assert.ok(Math.abs(scale.forward(100) - 200) < 1e-6);
    assert.ok(Math.abs(scale.forward(1000) - 300) < 1e-6);
    assert.ok(Math.abs(scale.invert(200) - 100) < 1e-6);

    const ticks = scale.ticks(4);
    assert.ok(ticks.length >= 3);
    assert.ok(ticks.some((t) => t.label.includes('10')));
  });

  it('formatScientific uses superscripts for extreme exponents', () => {
    assert.equal(formatScientific(0), '0');
    const large = formatScientific(2.5e5);
    assert.ok(large.includes('10⁵'), `Expected superscript ⁵ in ${large}`);
    const small = formatScientific(1e-4);
    assert.ok(small.includes('10⁻⁴'), `Expected superscript ⁻⁴ in ${small}`);
  });

  it('computeDataBounds handles linear and log scales', () => {
    const bounds = computeDataBounds(
      [{ id: 's1', label: 'S1', x: [1, 10, 100], y: [0.01, 1, 100] }],
      'log',
      'log',
    );
    assert.ok(bounds.xMin > 0 && bounds.xMax >= 100);
    assert.ok(bounds.yMin > 0 && bounds.yMax >= 100);
  });

  it('exporters serialize CSV, JSON, and well-formed SVG', () => {
    const csv = serializeCSV({ t: [0, 1, 2], x: [1.5, 2.5, 3.5] });
    const lines = csv.trim().split('\n');
    assert.equal(lines[0], 't,x');
    assert.equal(lines.length, 4);

    const json = serializeJSON({ ok: true, n: 3 });
    assert.deepEqual(JSON.parse(json), { ok: true, n: 3 });

    const theme = readVizTheme();
    const svg = generatePlotSVG({
      width: 600,
      height: 400,
      series: [{ id: 'a', label: 'Oscillator', x: [0, 1, 2], y: [0, 1, 0] }],
      viewport: { xMin: 0, xMax: 2, yMin: -1, yMax: 1 },
      theme,
      title: 'Test <Oscillator>',
    });
    assert.ok(svg.startsWith('<svg '));
    assert.ok(svg.includes('</svg>'));
    assert.ok(svg.includes('Test &lt;Oscillator&gt;'));
    assert.ok(svg.includes('<polyline') || svg.includes('<path'));
  });

  it('syncStore manages groups, subscriptions, and resets', () => {
    resetSyncGroup('orbit-group');
    resetSyncGroup('other-group');

    let calls = 0;
    const unsub = subscribeSyncGroup('orbit-group', () => {
      calls += 1;
    });

    const initial = getSyncState('orbit-group');
    assert.equal(initial.timeIndex, 0);
    assert.equal(initial.cursorX, null);

    setSyncState('orbit-group', { timeIndex: 42, cursorX: 1.25 });
    assert.equal(calls, 1);
    assert.equal(getSyncState('orbit-group').timeIndex, 42);
    assert.equal(getSyncState('orbit-group').cursorX, 1.25);
    assert.equal(getSyncState('other-group').timeIndex, 0);

    unsub();
    setSyncState('orbit-group', { timeIndex: 99 });
    assert.equal(calls, 1);

    resetSyncGroup('orbit-group');
    assert.equal(getSyncState('orbit-group').timeIndex, 0);
  });

  it('theme, colormaps, and vizRegistry work in Node/SSR', () => {
    assert.equal(resolveCssColor('351deg 66% 48%', '#000'), 'hsl(351deg 66% 48%)');
    assert.equal(resolveCssColor('351deg 66% 48%', '#000', 0.5), 'hsl(351deg 66% 48% / 0.5)');
    assert.equal(resolveCssColor('#123456', '#000'), '#123456');

    const rgb = sampleColormap('viridis', 0.5);
    assert.equal(rgb.length, 3);
    const lut = buildColormapLUT('inferno');
    assert.equal(lut.length, 256 * 4);

    assert.ok(vizRegistry.has('poincare-explorer'));
    assert.ok(vizRegistry.has('vector-field'));
    assert.ok(vizRegistry.has('convergence-plot'));
  });
});
