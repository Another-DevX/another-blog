# Scientific Components & Authoring Guide

This guide covers the authoring of rigorous scientific, mathematical, and technical articles within the Cactus blog theme. It details frontmatter configuration, LaTeX math authoring rules, and usage examples for all specialized academic and interactive visualization components.

---

## 1. Authoring a Scientific `.mdx` Post

Scientific posts reside in `src/content/post/` as `.md` or `.mdx` files. The frontmatter schema (validated by Astro's content collections via Zod) supports advanced academic metadata alongside standard blog attributes.

### Extended Frontmatter Reference

```yaml
---
title: "Nonlinear Dynamics of the Lorenz Attractor"
description: "A rigorous exploration of chaotic orbits, bifurcation analysis, and numerical integration techniques."
publishDate: 2026-06-15
updatedDate: 2026-06-20
draft: false
tags: ["dynamical-systems", "chaos", "differential-equations"]
coverImage:
  src: "./lorenz-cover.png"
  alt: "Phase space trajectory of the Lorenz attractor"

# Scientific metadata fields
postType: "research-note"             # Options: article | research-note | tutorial | experiment | technical-note
status: "completed"                  # Options: draft | exploratory | completed
authors:
  - name: "Dr. Elena Vance"
    affiliation: "Institute for Advanced Nonlinear Studies"
    orcid: "0000-0002-1825-0097"
    url: "https://example.com/~vance"
version: "1.2.0"
peerReviewed: true                   # Can be boolean or a reviewer attribution string
license: "CC-BY-4.0"
doi: "10.5555/j.nonlin.2026.0401"
bibliography: "./references.bib"     # Path to bibliography BibTeX file
tocMaxDepth: 4                       # Table of contents maximum heading depth (2 to 6)

mathMacros:
  "\\LorenzPr": "\\sigma"
  "\\LorenzRa": "r"
  "\\LorenzB": "b"

resources:
  pdf: "/papers/lorenz-dynamics.pdf"
  repo: "https://github.com/example/lorenz-sim"
  notebook: "https://colab.research.google.com/github/example/lorenz-colab"
  dataset: "/datasets/lorenz_ensemble_v1.json"
  reproductionScripts: "https://github.com/example/lorenz-sim/tree/main/scripts"
  supplementary: "/papers/lorenz-supplementary.pdf"
  externalRefs:
    - label: "Interactive Binder Environment"
      url: "https://mybinder.org/v2/gh/example/lorenz/HEAD"
  license: "MIT"
  versionHistory:
    - version: "1.0.0"
      date: "2026-05-01"
      notes: "Initial preprint release."
    - version: "1.2.0"
      date: "2026-06-20"
      notes: "Added bifurcation diagram interactive explorer."
---
```

---

## 2. Math Authoring Guide

The platform integrates Remark-math and KaTeX with comprehensive macro preambles and cross-referencing support.

### Global Macros
The following standard macros are globally available across all articles (`src/utils/math/macros.ts`):
- Sets: `\R`, `\C`, `\N`, `\Z`, `\Q`, `\Reals`
- Differentials & Derivatives: `\dd` ($\mathrm{d}$), `\pdv{#1}{#2}` ($\frac{\partial #1}{\partial #2}$), `\dv{#1}{#2}` ($\frac{\mathrm{d} #1}{\mathrm{d} #2}$)
- Vectors & Operators: `\vect{#1}` ($\boldsymbol{#1}$), `\norm{#1}` ($\left\lVert #1 \right\rVert$), `\abs{#1}` ($\left\lvert #1 \right\rvert$), `\inner{#1}{#2}` ($\langle #1, #2 \rangle$)
- Quantum States: `\bra{#1}` ($\langle #1 \rvert$), `\ket{#1}` ($\lvert #1 \rangle$)
- Statistics & Linear Algebra: `\E`, `\Var`, `\Cov`, `\argmax`, `\argmin`, `\Order`, `\Tr`, `\diag`

### Per-Article Macros
Define custom article-specific shorthand in frontmatter under `mathMacros`. These are automatically expanded into local KaTeX `\def` declarations without polluting global state.

### Equation Labeling & Referencing (`\label` / `\eqref`)
Numbered equations support `\label{eq:name}` and can be cited in text using `<Ref id="eq:name" />` or standard LaTeX `\eqref{eq:name}`:

```latex
\begin{equation}
\label{eq:lorenz-system}
\begin{aligned}
\dot{x} &= \sigma (y - x), \\
\dot{y} &= r x - y - x z, \\
\dot{z} &= x y - b z.
\end{aligned}
\end{equation}
```
See equation <Ref id="eq:lorenz-system" /> for the governing equations.

---

## 3. Academic & Layout Component Reference

### `Definition`, `Theorem`, `Proposition`, `Lemma`, `Corollary`, `Proof`, `Remark`, `Assumption`, `Appendix`
These structured academic blocks render with clean side-borders, muted background surfaces, and automatic numbering.

```mdx
import Definition from '@/components/scientific/academic/Definition.astro';
import Theorem from '@/components/scientific/academic/Theorem.astro';
import Proof from '@/components/scientific/academic/Proof.astro';

<Definition title="Chaotic Dynamical System" id="def:chaos">
A deterministic dynamical system $(X, T)$ is said to be chaotic if it is topologically transitive, has sensitive dependence on initial conditions, and its periodic points are dense.
</Definition>

<Theorem title="Boundedness of Solutions" id="thm:bounded">
All solutions of the Lorenz system <Ref id="eq:lorenz-system" /> are ultimately bounded within an ellipsoidal region in $\R^3$.
</Theorem>

<Proof>
Construct the Lyapunov function $V(x,y,z) = \frac{1}{2}x^2 + \frac{1}{2}y^2 + \frac{1}{2}(z - r - \sigma)^2$. Differentiating along trajectories yields $\dot{V} < 0$ outside a compact set.
</Proof>
```

### `Ref`
Cross-references any labeled equation, figure, table, or theorem.
```mdx
<Ref id="thm:bounded" />
```

### `Figure` & `SubFigure`
For standalone or multi-panel scientific figures with captions.
```mdx
import Figure from '@/components/scientific/media/Figure.astro';
import SubFigure from '@/components/scientific/media/SubFigure.astro';

<Figure id="fig:lorenz-comparison" caption="Phase space comparison under parameter perturbation.">
  <SubFigure label="a" caption="r = 28 (Chaotic regime)">
    <img src="/images/lorenz-chaotic.png" alt="Chaotic Lorenz attractor" />
  </SubFigure>
  <SubFigure label="b" caption="r = 15 (Stable fixed point)">
    <img src="/images/lorenz-stable.png" alt="Stable fixed point" />
  </SubFigure>
</Figure>
```

### `ScientificTable`
Styled tables with caption and alignment support.
```mdx
import ScientificTable from '@/components/scientific/media/ScientificTable.astro';

<ScientificTable id="tab:parameters" caption="Default physical parameters for the Lorenz simulation.">
| Parameter | Symbol | Default Value | Description |
| :--- | :---: | :---: | :--- |
| Prandtl Number | $\sigma$ | 10.0 | Ratio of momentum diffusivity to thermal diffusivity |
| Rayleigh Number | $r$ | 28.0 | Normalized temperature gradient |
| Geometric Factor | $b$ | $8/3$ | Aspect ratio of the convective layer |
</ScientificTable>
```

### `Citation` / `Cite` / `Bibliography`
BibTeX integration for academic citations.
```mdx
As shown by Lorenz <Cite key="lorenz1963deterministic" />, deterministic nonperiodic flow exhibits extreme sensitivity.

<Bibliography />
```

### `ResearchResources`
Renders a structured download and links bar (PDF, Colab, dataset, repo) from frontmatter resources metadata.
```mdx
import ResearchResources from '@/components/scientific/resources/ResearchResources.astro';

<ResearchResources />
```

---

## 4. Interactive Visualization Component Reference

All interactive visualization components are high-performance Astro islands backed by zero-bloat HTML5 Canvas 2D or WebGL2 renderers, synchronized via a unified state store.

### `ScientificPlot`
General-purpose 2D function plotter with zoom, pan, and LaTeX axis labels.
```tsx
import { ScientificPlot } from '@/components/scientific/viz/ScientificPlot';

<ScientificPlot
  width={700}
  height={400}
  xDomain={[-5, 5]}
  yDomain={[-1, 1]}
  xLabel="Time t"
  yLabel="Amplitude x(t)"
  functions={[
    { fn: (x) => Math.sin(x) * Math.exp(-0.1 * x), color: 'var(--theme-accent)', label: 'Damped Sine' }
  ]}
/>
```

### `ScatterPlot`
WebGL2 accelerated scatter plot supporting thousands of points with colormapping.
```tsx
import { ScatterPlot } from '@/components/scientific/viz/ScatterPlot';

<ScatterPlot
  datasetUrl="/datasets/lorenz_ensemble_v1.json"
  xField="x"
  yField="z"
  colorField="velocity"
  pointSize={2.5}
/>
```

### `TrajectoryPlayer`
Interactive time-series trajectory playback controls (play, pause, scrub, speed).
```tsx
import { TrajectoryPlayer } from '@/components/scientific/viz/TrajectoryPlayer';

<TrajectoryPlayer
  datasetUrl="/datasets/lorenz_ensemble_v1.json"
  autoPlay={false}
  fps={60}
/>
```

### `PhasePortrait`
2D phase space quiver plot and trajectory streamlines.
```tsx
import { PhasePortrait } from '@/components/scientific/viz/PhasePortrait';

<PhasePortrait
  system="lorenz"
  parameters={{ sigma: 10, r: 28, b: 2.666 }}
/>
```

### `ParameterExplorer`
Interactive slider and parameter sweep interface linked to binary datasets.
```tsx
import { ParameterExplorer } from '@/components/scientific/viz/ParameterExplorer';

<ParameterExplorer
  manifestUrl="/datasets/lorenz_ensemble_v1.json"
  defaultParameter="r"
  range={[0, 50]}
  step={0.5}
/>
```

### `Heatmap`
2D matrix heatmap for bifurcation parameters or spatial grid solutions.
```tsx
import { Heatmap } from '@/components/scientific/viz/Heatmap';

<Heatmap
  datasetUrl="/datasets/bifurcation_map.json"
  colorMap="viridis"
/>
```
