# Scientific Blog — Architecture & Design Decisions

## 1. Design Goals & Principles

The scientific infrastructure extends the existing **Astro 5 + Tailwind CSS (Cactus) + React 19** blog while honoring strict constraints:

- **Static-first, zero bloat on conventional posts:** Existing Markdown posts (`ecdsa.md`, `Privacy Protocols.md`, `An Introduction to Physical Modeling (DRAFT).md`) ship **zero** visualization JavaScript. Interactive components hydrate lazily via `client:visible` only on MDX posts that import them.
- **LaTeX-grade authoring ergonomics:** Equation numbering (`\label`, `\eqref`), global + per-article macros, forward/backward cross-references (`<Ref />`), academic blocks, and BibTeX/CSL-JSON citations are resolved at **build time** via remark/rehype plugins.
- **Visual fidelity to Cactus:** Minimalist typography, hairline borders, full light/dark theme parity, wide breakout containers (`.scientific-wide`, `.scientific-full`) without turning articles into dashboards, and **no automatic CSS color inversion** on scientific figures.
- **Scientific integrity:** Precomputed dataset explorers strictly distinguish `discrete` (exact grid points), `interpolated`, and `dynamic` states and never silently interpolate between nonlinear physical solutions.

---

## 2. Five-Layer Visualization Architecture

```mermaid
flowchart LR
    L1["1. Generation<br/>scripts/datasets/"] --> L2["2. Storage<br/>public/datasets/&lt;slug&gt;/<br/>manifest.json + .bin"]
    L2 --> L3["3. Browser Loading<br/>src/lib/datasets/<br/>LRU Cache + TypedArray + Worker"]
    L3 --> L4["4. Rendering Engine<br/>src/lib/viz/<br/>Canvas 2D / WebGL2 / 3D"]
    L4 --> L5["5. Interactive Islands<br/>src/components/scientific/viz/<br/>React client:visible + syncStore"]
```

---

## 3. Visualization Library Evaluation

| Criterion | Plotly.js (partial) | uPlot | D3.js | **Custom Canvas 2D + WebGL2 + KaTeX (Chosen)** |
|---|---|---|---|---|
| **Gzipped JS payload** | ~1.0–3.5 MB | ~45 KB (2D only) | ~60–120 KB | **~18–25 KB** (tree-shaken per island) |
| **Native `TypedArray` support** | Copies to JS arrays | Good (2D) | SVG DOM bottleneck >2k pts | **Direct zero-copy `Float32Array`/`Float64Array`** |
| **Cactus light/dark sync** | Manual relayout | Manual redraw | Manual CSS | **Reactive CSS custom property observer** |
| **KaTeX math axis labels** | MathJax/SVG hacks | Canvas text only | ForeignObject hacks | **Native KaTeX HTML overlay (`MathLabel`)** |
| **3D trajectories & Heatmaps** | Heavy WebGL bundle | Not supported | Slow in SVG | **Built-in 3D projection + `ImageData` LUT** |
| **Dependencies added** | Large third-party | Extra dep | Multiple deps | **Zero extra runtime deps** |

---

## 4. Repository Organization

- `src/plugins/` — Build-time remark/rehype pipeline (`remark-scientific-math.ts`, `remark-citations.ts`, `rehype-scientific-refs.ts`, plus existing `remark-admonitions.ts`, `remark-reading-time.ts`).
- `src/utils/math/` — Global LaTeX macros & KaTeX configuration (`macros.ts`).
- `src/utils/bibliography/` — Zero-dependency BibTeX & CSL-JSON parser, DOI/arXiv normalizer, and academic formatter.
- `src/utils/seo.ts` — Schema.org (`ScholarlyArticle` / `BlogPosting`) & Highwire Press / Google Scholar metadata builders.
- `src/lib/datasets/` — `DatasetManifest` types, runtime validator, LRU binary `TypedArray` loader, and Web Worker (LTTB downsampling & derived observables).
- `src/lib/viz/` — Theme bridge, linear/log scales, colorblind-safe colormaps, Canvas 2D renderer, WebGL2 scatter renderer, 3D trajectory projector, PNG/SVG/CSV/JSON exporters, `syncStore`, and `vizRegistry`.
- `src/components/scientific/` — Modular Astro & React components grouped by domain (`academic/`, `media/`, `bibliography/`, `resources/`, `viz/`).
- `public/datasets/`, `public/figures/`, `public/monographs/` — Static scientific assets.
- `scripts/datasets/` — Reproducible dataset generation scripts.

---

## 5. Extending with Future Visualization Components

The visualization registry (`src/lib/viz/registry.ts`) pre-declares slots and contracts for upcoming components:

- `PoincareExplorer` (`poincare-explorer`)
- `VectorField` (`vector-field`)
- `InteractiveGeometry` (`interactive-geometry`)
- `SurfacePlot` (`surface-plot`)
- `ConvergencePlot` (`convergence-plot`)

To add a new component:
1. Implement the pure rendering kernel under `src/lib/viz/` consuming `TypedArray` and `VizTheme`.
2. Wrap it in a React component under `src/components/scientific/viz/` using `<VizFrame>` (inheriting theme sync, provenance badges, export buttons, loading/error states, and static fallback).
3. Register its descriptor in `vizRegistry` (`src/lib/viz/registry.ts`) and export it from `src/components/scientific/viz/index.ts`.
