import type { TypedArray } from './types.ts';

export type WorkerTask =
  | {
      type: 'lttb';
      x: Float64Array | Float32Array | ArrayLike<number>;
      y: Float64Array | Float32Array | ArrayLike<number>;
      threshold: number;
    }
  | {
      type: 'derived';
      op: 'magnitude' | 'energy' | 'diff';
      a: Float64Array | Float32Array | ArrayLike<number>;
      b?: Float64Array | Float32Array | ArrayLike<number>;
      dt?: number;
    };

export type WorkerResult =
  | {
      type: 'lttb';
      x: Float64Array;
      y: Float64Array;
    }
  | {
      type: 'derived';
      values: Float64Array;
    };

export function downsampleLTTB(
  x: ArrayLike<number>,
  y: ArrayLike<number>,
  threshold: number
): { x: Float64Array; y: Float64Array } {
  const length = x.length;
  if (threshold <= 0 || length <= threshold || threshold >= length) {
    const outX = new Float64Array(length);
    const outY = new Float64Array(length);
    for (let i = 0; i < length; i++) {
      outX[i] = x[i]!;
      outY[i] = y[i]!;
    }
    return { x: outX, y: outY };
  }

  const sampledX = new Float64Array(threshold);
  const sampledY = new Float64Array(threshold);

  // Bucket size
  const bucketSize = (length - 2) / (threshold - 2);

  let sampledIndex = 0;

  // Always add the first point
  sampledX[sampledIndex] = x[0]!;
  sampledY[sampledIndex] = y[0]!;
  sampledIndex++;

  let a = 0; // Traditionally the previous selected point index

  for (let i = 0; i < threshold - 2; i++) {
    // Calculate point average for next bucket (c)
    let avgRangeStart = Math.floor((i + 1) * bucketSize) + 1;
    let avgRangeEnd = Math.floor((i + 2) * bucketSize) + 1;
    avgRangeEnd = avgRangeEnd < length ? avgRangeEnd : length;

    let avgX = 0;
    let avgY = 0;
    const avgRangeLength = avgRangeEnd - avgRangeStart;

    if (avgRangeLength > 0) {
      for (let j = avgRangeStart; j < avgRangeEnd; j++) {
        avgX += x[j]!;
        avgY += y[j]!;
      }
      avgX /= avgRangeLength;
      avgY /= avgRangeLength;
    } else {
      avgX = x[length - 1]!;
      avgY = y[length - 1]!;
    }

    // Get the range for this bucket (b)
    let rangeStart = Math.floor(i * bucketSize) + 1;
    let rangeEnd = Math.floor((i + 1) * bucketSize) + 1;
    rangeStart = rangeStart < 1 ? 1 : rangeStart;
    rangeEnd = rangeEnd < length ? rangeEnd : length;

    const pointAX = x[a]!;
    const pointAY = y[a]!;

    let maxArea = -1;
    let maxAreaIndex = rangeStart;

    for (let j = rangeStart; j < rangeEnd; j++) {
      // Calculate triangle area over three buckets
      const area =
        Math.abs(
          (pointAX - avgX) * (y[j]! - pointAY) - (pointAX - x[j]!) * (avgY - pointAY)
        ) * 0.5;
      if (area > maxArea) {
        maxArea = area;
        maxAreaIndex = j;
      }
    }

    sampledX[sampledIndex] = x[maxAreaIndex]!;
    sampledY[sampledIndex] = y[maxAreaIndex]!;
    sampledIndex++;
    a = maxAreaIndex; // This point becomes the next a
  }

  // Always add the last point
  sampledX[sampledIndex] = x[length - 1]!;
  sampledY[sampledIndex] = y[length - 1]!;
  sampledIndex++;

  return {
    x: sampledX.subarray(0, sampledIndex),
    y: sampledY.subarray(0, sampledIndex),
  };
}

export function computeDerived(
  op: 'magnitude' | 'energy' | 'diff',
  a: ArrayLike<number>,
  b?: ArrayLike<number>,
  dt?: number
): Float64Array {
  const len = a.length;
  const values = new Float64Array(len);

  switch (op) {
    case 'magnitude': {
      if (!b) {
        for (let i = 0; i < len; i++) {
          const valA = a[i]!;
          values[i] = Math.abs(valA);
        }
      } else {
        for (let i = 0; i < len; i++) {
          const valA = a[i]!;
          const valB = b[i] ?? 0;
          values[i] = Math.sqrt(valA * valA + valB * valB);
        }
      }
      break;
    }
    case 'energy': {
      if (!b) {
        for (let i = 0; i < len; i++) {
          const valA = a[i]!;
          values[i] = 0.5 * valA * valA;
        }
      } else {
        for (let i = 0; i < len; i++) {
          const valA = a[i]!;
          const valB = b[i] ?? 0;
          values[i] = 0.5 * (valA * valA + valB * valB);
        }
      }
      break;
    }
    case 'diff': {
      const step = dt ?? 1;
      if (len === 0) return values;
      if (len === 1) {
        values[0] = 0;
        return values;
      }
      // Central finite difference for interior, forward/backward for endpoints
      values[0] = (a[1]! - a[0]!) / step;
      for (let i = 1; i < len - 1; i++) {
        values[i] = (a[i + 1]! - a[i - 1]!) / (2 * step);
      }
      values[len - 1] = (a[len - 1]! - a[len - 2]!) / step;
      break;
    }
    default:
      throw new Error(`Unsupported derived operation: ${op}`);
  }

  return values;
}

export async function runDatasetWorkerTask(task: WorkerTask): Promise<WorkerResult> {
  // Check if Web Worker environment is available
  if (
    typeof window !== 'undefined' &&
    typeof window.Worker !== 'undefined' &&
    typeof Blob !== 'undefined' &&
    typeof URL !== 'undefined'
  ) {
    try {
      const workerCode = `
        self.onmessage = function(e) {
          const task = e.data;
          try {
            if (task.type === 'lttb') {
              // Re-implement or inline worker logic here for standalone blob worker
              ${downsampleLTTB.toString()}
              const res = downsampleLTTB(task.x, task.y, task.threshold);
              self.postMessage({ type: 'lttb', x: res.x, res.y: res.y });
            } else if (task.type === 'derived') {
              ${computeDerived.toString()}
              const values = computeDerived(task.op, task.a, task.b, task.dt);
              self.postMessage({ type: 'derived', values });
            }
          } catch (err) {
            self.postMessage({ error: err.message });
          }
        };
      `;
      const blob = new Blob([workerCode], { type: 'application/javascript' });
      const workerUrl = URL.createObjectURL(blob);
      const worker = new Worker(workerUrl);

      return await new Promise<WorkerResult>((resolve, reject) => {
        worker.onmessage = (event) => {
          worker.terminate();
          URL.revokeObjectURL(workerUrl);
          if (event.data.error) {
            reject(new Error(event.data.error));
          } else {
            resolve(event.data as WorkerResult);
          }
        };
        worker.onerror = (err) => {
          worker.terminate();
          URL.revokeObjectURL(workerUrl);
          reject(err);
        };
        worker.postMessage(task);
      });
    } catch {
      // Fallback to main thread execution on error
    }
  }

  // Main thread fallback
  if (task.type === 'lttb') {
    const res = downsampleLTTB(task.x, task.y, task.threshold);
    return { type: 'lttb', x: res.x, y: res.y };
  } else if (task.type === 'derived') {
    const values = computeDerived(task.op, task.a, task.b, task.dt);
    return { type: 'derived', values };
  }

  throw new Error('Unknown worker task type');
}
