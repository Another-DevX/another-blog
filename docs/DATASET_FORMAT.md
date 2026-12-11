# Dataset & Binary Format Specification

This document defines the formal specification for dataset manifests (`manifest.json`), binary `.bin` data layouts, binary generation workflows, and the architectural policy regarding precomputed numerical solutions.

---

## 1. Formal Specification of `manifest.json` (`DatasetManifest`)

Every scientific dataset is described by a JSON manifest adhering to the following TypeScript interfaces (`src/lib/datasets/types.ts`):

### `DatasetManifest`
```ts
export interface DatasetManifest {
  id: string;
  title: string;
  description?: string;
  sampling: SamplingMode;
  parameters: ParameterAxis[];
  initialConditions?: InitialConditionSpec[];
  observables?: Array<{
    id: string;
    label: string;
    symbol?: string;
    unit?: string;
  }>;
  entries: DatasetEntry[];
  metadata: ProvenanceMetadata;
}
```

### `ParameterAxis` & `SamplingMode`
```ts
export type SamplingMode = 'discrete' | 'interpolated' | 'dynamic';

export interface ParameterAxis {
  id: string;
  label: string;
  symbol?: string;
  unit?: string;
  sampling: SamplingMode;
  values: number[];
  defaultValue?: number;
  description?: string;
}
```
- `sampling`: Specifies how the parameter axis behaves during client-side exploration:
  - `'discrete'`: Parameter values are strictly limited to the precomputed grid points listed in `values`. Selecting a value outside the grid is disabled or snaps to the nearest precomputed entry.
  - `'interpolated'`: Parameter values allow smooth client-side interpolation between neighboring precomputed trajectory fields or states.
  - `'dynamic'`: Parameter values trigger client-side or WebAssembly-based real-time numerical re-integration.

### `InitialConditionSpec`
```ts
export interface InitialConditionSpec {
  id: string;
  label: string;
  values: Record<string, number>;
  description?: string;
}
```

### `BinaryFieldSpec`
```ts
export type BinaryDType = 'float32' | 'float64' | 'int32';

export interface BinaryFieldSpec {
  name: string;
  dtype: BinaryDType;
  shape: number[];     // e.g. [1000, 3] for 1000 time steps of 3 variables (x, y, z)
  offset: number;      // Byte offset from the start of the binary file
  length: number;      // Total number of elements in the field
  unit?: string;
  symbol?: string;
  label?: string;
}
```

### `ProvenanceMetadata`
```ts
export interface ProvenanceMetadata {
  numericalMethod: string;      // e.g. "Runge-Kutta-Fehlberg 4(5)"
  timeResolution?: string;      // e.g. "dt = 0.01s"
  tolerances?: string | Record<string, number>; // e.g. { rtol: 1e-10, atol: 1e-12 }
  version: string;
  provenance: string;           // Script or repository reference
  units: Record<string, string>;
  generatedAt?: string;         // ISO timestamp
}
```

### `DatasetEntry`
```ts
export interface DatasetEntry {
  id: string;
  params: Record<string, number>;
  initialConditionId?: string;
  binaryUrl: string;
  byteLength?: number;
  fields: Record<string, BinaryFieldSpec>;
  sampling?: SamplingMode;
}
```

---

## 2. Binary `.bin` Layout Specification

To minimize network bandwidth and parse overhead, numerical arrays are stored in packed, flat binary `.bin` files using **little-endian** IEEE-754 encoding (`float32`, `float64`, or `int32`).

### Binary Layout Structure
- Files contain contiguous raw buffers for one or more fields.
- Each field is located at `byteOffset` with `byteLength = totalElements * bytesPerElement`.
- Supported Data Types & Byte Widths:
  - `'float32'`: 4 bytes per element (Standard for visualization where single-precision suffices).
  - `'float64'`: 8 bytes per element (Used for high-precision numerical analysis).
  - `'int32'`: 4 bytes per element (Used for discrete indices or grid counts).

### Example Python Generation Script (`scripts/datasets/generate_lorenz.py`)
```python
import json
import struct
import numpy as np

# 1. Simulate Lorenz ODE
def lorenz_deriv(state, sigma=10.0, r=28.0, b=8.0/3.0):
    x, y, z = state
    return np.array([sigma * (y - x), r * x - y - x * z, x * y - b * z])

dt = 0.01
steps = 5000
t = np.arange(0, steps * dt, dt)
trajectory = np.zeros((steps, 3), dtype=np.float32)
state = np.array([1.0, 1.0, 1.0], dtype=np.float32)

for i in range(steps):
    trajectory[i] = state
    # Simple Euler / RK4 step
    k1 = lorenz_deriv(state)
    k2 = lorenz_deriv(state + 0.5 * dt * k1)
    k3 = lorenz_deriv(state + 0.5 * dt * k2)
    k4 = lorenz_deriv(state + dt * k3)
    state += (dt / 6.0) * (k1 + 2*k2 + 2*k3 + k4)

# 2. Write binary file
bin_filename = "lorenz_r28.bin"
with open(bin_filename, "wb") as f:
    # Pack trajectory as float32 little-endian
    f.write(trajectory.tobytes())

# 3. Construct manifest entry
manifest = {
  "id": "lorenz_r28",
  "title": "Lorenz Attractor (r=28)",
  "sampling": "interpolated",
  "parameters": [
    { "id": "r", "label": "Rayleigh Number", "sampling": "interpolated", "values": [28.0] }
  ],
  "entries": [
    {
      "id": "entry_1",
      "params": { "r": 28.0 },
      "binaryUrl": f"/datasets/{bin_filename}",
      "byteLength": trajectory.nbytes,
      "fields": {
        "trajectory": {
          "name": "trajectory",
          "dtype": "float32",
          "shape": [steps, 3],
          "offset": 0,
          "length": trajectory.size,
          "unit": "dimensionless"
        }
      }
    }
  ],
  "metadata": {
    "numericalMethod": "Runge-Kutta 4",
    "timeResolution": "dt=0.01",
    "version": "1.0.0",
    "provenance": "Generated via scripts/datasets/generate_lorenz.py",
    "units": { "x": "1", "y": "1", "z": "1" }
  }
}

with open("manifest.json", "w") as f:
    json.dump(manifest, f, indent=2)
```

---

## 3. Policy Against Arbitrary Physical Interpolation

> [!IMPORTANT]
> **Strict Scientific Integrity Policy**: Arbitrary linear or polynomial interpolation between precomputed physical solutions of nonlinear dynamical systems or partial differential equations (PDEs) is strictly prohibited when such interpolation violates conservation laws, manifold constraints, or governing differential equations.

### Guidelines for Interactive Exploration:
1. **Discrete Grid Snapping (`sampling: 'discrete'`)**: For chaotic systems (e.g., Lorenz, Navier-Stokes, N-body simulations), parameter sliders must snap to precomputed grid points where exact numerical trajectories are available.
2. **Precomputed Manifold Interpolation (`sampling: 'interpolated'`)**: If smooth transitions are desired across parameter sweeps (e.g., adiabatic parameter variations), interpolation must be performed across pre-verified parameterized solution manifolds or via validated reduced-order models (ROMs), with visual indicators warning the user when viewing interpolated intermediate states.
3. **Real-time Integration (`sampling: 'dynamic'`)**: For low-dimensional ODEs where client-side WebAssembly or JS integration is performant and exact, real-time solvers should be used instead of static binary lookups.
