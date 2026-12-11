import type { ScaleType, Series2D, Viewport2D } from './types.ts';

export interface Tick {
  value: number;
  label: string;
  position: number;
}

export interface Scale1D {
  type: ScaleType;
  domain: [number, number];
  range: [number, number];
  forward(value: number): number;
  invert(pixel: number): number;
  ticks(count?: number): Tick[];
}

export function formatScientific(value: number, precision = 3): string {
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e-3 && abs < 1e4) {
    // Compact decimal
    return Number(value.toFixed(precision)).toString();
  }
  const exponent = Math.floor(Math.log10(abs));
  const mantissa = value / Math.pow(10, exponent);
  const roundedMantissa = Number(mantissa.toFixed(Math.max(0, precision - 1)));
  
  const supMap: Record<string, string> = {
    '-': '⁻',
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
  };
  const expStr = exponent.toString().split('').map(c => supMap[c] ?? c).join('');
  if (roundedMantissa === 1) {
    return `10${expStr}`;
  }
  return `${roundedMantissa}×10${expStr}`;
}

export function createLinearScale(domain: [number, number], range: [number, number]): Scale1D {
  let [dMin, dMax] = domain;
  if (!Number.isFinite(dMin) || !Number.isFinite(dMax) || dMin === dMax) {
    dMin = 0;
    dMax = 1;
  }
  if (dMin > dMax) {
    const tmp = dMin;
    dMin = dMax;
    dMax = tmp;
  }

  const [rMin, rMax] = range;
  const dSpan = dMax - dMin;
  const rSpan = rMax - rMin;

  const forward = (val: number): number => {
    if (dSpan === 0) return rMin;
    return rMin + ((val - dMin) / dSpan) * rSpan;
  };

  const invert = (pixel: number): number => {
    if (rSpan === 0) return dMin;
    return dMin + ((pixel - rMin) / rSpan) * dSpan;
  };

  const ticks = (count = 5): Tick[] => {
    if (dSpan === 0) return [{ value: dMin, label: formatScientific(dMin), position: rMin }];
    const rawStep = dSpan / Math.max(1, count);
    const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
    const residual = rawStep / mag;
    let step = mag;
    if (residual > 5) step = 10 * mag;
    else if (residual > 2) step = 5 * mag;
    else if (residual > 1) step = 2 * mag;

    const start = Math.ceil(dMin / step) * step;
    const end = Math.floor(dMax / step) * step;
    const result: Tick[] = [];

    // Safety limit to avoid infinite loops
    let current = start;
    let iter = 0;
    while (current <= end && iter < 100) {
      const pos = forward(current);
      if (pos >= Math.min(rMin, rMax) - 1e-3 && pos <= Math.max(rMin, rMax) + 1e-3) {
        result.push({
          value: current,
          label: formatScientific(current),
          position: pos,
        });
      }
      current += step;
      iter++;
    }
    if (result.length === 0) {
      result.push({ value: dMin, label: formatScientific(dMin), position: rMin });
      result.push({ value: dMax, label: formatScientific(dMax), position: rMax });
    }
    return result;
  };

  return { type: 'linear', domain: [dMin, dMax], range, forward, invert, ticks };
}

export function createLogScale(domain: [number, number], range: [number, number]): Scale1D {
  const eps = 1e-10;
  let [dMin, dMax] = domain;
  if (dMin <= 0) dMin = eps;
  if (dMax <= 0) dMax = eps + 1;
  if (dMin >= dMax) {
    dMax = dMin * 10;
  }

  const logMin = Math.log10(dMin);
  const logMax = Math.log10(dMax);
  const logSpan = logMax - logMin;
  const [rMin, rMax] = range;
  const rSpan = rMax - rMin;

  const forward = (val: number): number => {
    const safeVal = val <= 0 ? eps : val;
    const logVal = Math.log10(safeVal);
    if (logSpan === 0) return rMin;
    return rMin + ((logVal - logMin) / logSpan) * rSpan;
  };

  const invert = (pixel: number): number => {
    if (rSpan === 0) return dMin;
    const logVal = logMin + ((pixel - rMin) / rSpan) * logSpan;
    return Math.pow(10, logVal);
  };

  const ticks = (_count = 5): Tick[] => {
    const startDecade = Math.floor(logMin);
    const endDecade = Math.ceil(logMax);
    const result: Tick[] = [];

    for (let dec = startDecade; dec <= endDecade; dec++) {
      const val = Math.pow(10, dec);
      if (val >= dMin * 0.5 && val <= dMax * 1.5) {
        const pos = forward(val);
        const supMap: Record<string, string> = {
          '-': '⁻',
          '0': '⁰',
          '1': '¹',
          '2': '²',
          '3': '³',
          '4': '⁴',
          '5': '⁵',
          '6': '⁶',
          '7': '⁷',
          '8': '⁸',
          '9': '⁹',
        };
        const expStr = dec.toString().split('').map(c => supMap[c] ?? c).join('');
        result.push({
          value: val,
          label: `10${expStr}`,
          position: pos,
        });
      }
    }
    if (result.length === 0) {
      result.push({ value: dMin, label: formatScientific(dMin), position: rMin });
      result.push({ value: dMax, label: formatScientific(dMax), position: rMax });
    }
    return result;
  };

  return { type: 'log', domain: [dMin, dMax], range, forward, invert, ticks };
}

export function createScale(type: ScaleType, domain: [number, number], range: [number, number]): Scale1D {
  if (type === 'log') {
    return createLogScale(domain, range);
  }
  return createLinearScale(domain, range);
}

export function computeDataBounds(series: Series2D[], xScale: ScaleType = 'linear', yScale: ScaleType = 'linear'): Viewport2D {
  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;

  for (const s of series) {
    if (s.visible === false) continue;
    const xArr = s.x;
    const yArr = s.y;
    const len = Math.min(xArr.length, yArr.length);
    for (let i = 0; i < len; i++) {
      const xv = Number(xArr[i]);
      const yv = Number(yArr[i]);
      if (Number.isFinite(xv)) {
        if (xScale === 'log' && xv <= 0) {
          // ignore or clamp
        } else {
          if (xv < xMin) xMin = xv;
          if (xv > xMax) xMax = xv;
        }
      }
      if (Number.isFinite(yv)) {
        if (yScale === 'log' && yv <= 0) {
          // ignore or clamp
        } else {
          if (yv < yMin) yMin = yv;
          if (yv > yMax) yMax = yv;
        }
      }
    }
  }

  if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || xMin === xMax) {
    xMin = 0;
    xMax = 1;
  }
  if (!Number.isFinite(yMin) || !Number.isFinite(yMax) || yMin === yMax) {
    yMin = 0;
    yMax = 1;
  }

  const xPad = (xMax - xMin) * 0.05 || 0.1;
  const yPad = (yMax - yMin) * 0.05 || 0.1;

  return {
    xMin: xScale === 'log' ? Math.max(1e-10, xMin) : xMin - xPad,
    xMax: xMax + xPad,
    yMin: yScale === 'log' ? Math.max(1e-10, yMin) : yMin - yPad,
    yMax: yMax + yPad,
  };
}
