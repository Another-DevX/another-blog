export type ColormapName = 'viridis' | 'inferno' | 'cactus';

export const OKABE_ITO_PALETTE: readonly string[] = [
  '#0072B2',
  '#D55E00',
  '#009E73',
  '#CC79A7',
  '#E69F00',
  '#56B4E9',
  '#F0E442',
  '#000000',
];

interface ColorStop {
  pos: number;
  r: number;
  g: number;
  b: number;
}

const VIRIDIS_STOPS: ColorStop[] = [
  { pos: 0.0, r: 68, g: 1, b: 84 },
  { pos: 0.25, r: 59, g: 82, b: 139 },
  { pos: 0.5, r: 33, g: 145, b: 140 },
  { pos: 0.75, r: 94, g: 201, b: 98 },
  { pos: 1.0, r: 253, g: 231, b: 37 },
];

const INFERNO_STOPS: ColorStop[] = [
  { pos: 0.0, r: 0, g: 0, b: 4 },
  { pos: 0.25, r: 87, g: 16, b: 110 },
  { pos: 0.5, r: 187, g: 55, b: 84 },
  { pos: 0.75, r: 249, g: 142, b: 9 },
  { pos: 1.0, r: 252, g: 255, b: 164 },
];

const CACTUS_STOPS: ColorStop[] = [
  { pos: 0.0, r: 4, g: 43, b: 27 },
  { pos: 0.33, r: 15, g: 118, b: 110 },
  { pos: 0.66, r: 217, g: 119, b: 6 },
  { pos: 1.0, r: 254, g: 243, b: 199 },
];

function getStops(name: ColormapName): ColorStop[] {
  if (name === 'inferno') return INFERNO_STOPS;
  if (name === 'cactus') return CACTUS_STOPS;
  return VIRIDIS_STOPS;
}

export function sampleColormap(name: ColormapName, t: number): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  const stops = getStops(name);

  if (clamped <= stops[0].pos) {
    return [stops[0].r, stops[0].g, stops[0].b];
  }
  const last = stops[stops.length - 1];
  if (clamped >= last.pos) {
    return [last.r, last.g, last.b];
  }

  let low = stops[0];
  let high = stops[1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (clamped >= stops[i].pos && clamped <= stops[i + 1].pos) {
      low = stops[i];
      high = stops[i + 1];
      break;
    }
  }

  const span = high.pos - low.pos;
  const factor = span === 0 ? 0 : (clamped - low.pos) / span;

  const r = Math.round(low.r + factor * (high.r - low.r));
  const g = Math.round(low.g + factor * (high.g - low.g));
  const b = Math.round(low.b + factor * (high.b - low.b));

  return [r, g, b];
}

const lutCache = new Map<ColormapName, Uint8ClampedArray>();

export function buildColormapLUT(name: ColormapName): Uint8ClampedArray {
  if (lutCache.has(name)) {
    return lutCache.get(name)!;
  }
  const lut = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    const [r, g, b] = sampleColormap(name, t);
    const idx = i * 4;
    lut[idx] = r;
    lut[idx + 1] = g;
    lut[idx + 2] = b;
    lut[idx + 3] = 255;
  }
  lutCache.set(name, lut);
  return lut;
}
