# Monograph media

The original Spanish PDFs, the oscillator notebook, and its original sweep table are in [public/research](../public/research/). The public figures use the existing theme-independent, zoomable `Figure` component.

- **Kaluza–Klein.** The two SVGs were compiled from the TikZ figures in the author's `MTII/RG/main.tex` with English labels, using TeX Live and Poppler.
- **Oscillator.** The English WebP plots were regenerated from the notebook with its original Hamiltonians, initial states, DOP853 tolerances, integration intervals, and plot limits. Figure 3 displays the original supplied artwork because its point density differs from the notebook reproduction. The article links to the English-label reproduction separately. Both originals remain available in the Spanish PDFs.
- **Interactive plots.** `phase-portraits.json` and `lyapunov.json` store full-precision recomputed outputs and provenance. The two models in the phase comparison start from identical states, so the energy selector identifies the relativistic Hamiltonian value of that state and the legend reports each model's actual Hamiltonian. The Lyapunov view omits nonpositive values from its logarithmic display. The JSON retains the full series.

- **Worked examples.** The mode-energy example uses the original relativistic DOP853 integrator with an illustrative planar initial state. The full time series and initial state are recorded in `mode-energies.json`. Run the exporter with `--mode-energy-only` to regenerate it on its own. The Newtonian section uses analytic crossing times. The Lyapunov plot starts with two trajectories from the existing dataset at the same energy and anisotropy.

Run the exporter from the project root with Python 3.10 or later, NumPy, SciPy, Matplotlib, and `cwebp` available. It executes the source notebook cells locally and installs no dependencies.

```sh
python3 scripts/datasets/export_relativistic_chaos.py
```

The covers were generated with the built-in ImageGen tool, using these prompts:

- **Oscillator.** “Create a 16:9 horizontal editorial cover for a rigorous physics research note, relativistic chaos in the anisotropic harmonic oscillator. On a deep graphite-black background, two thin line forms in balanced left and right halves: a restrained cyan set of nested elliptical loops on the left, and a warm vermilion folded ribbon of fine overlapping filaments on the right. Abstract visual motifs only, not a scientific plot; no axes, labels, equations, symbols, typography, logos or watermark. Crisp mathematical linework, barely perceptible warm paper grain, sophisticated journal-cover restraint, clean outer margins and centered artwork safe for cropping. Strong shape contrast and moderate subdued colors, no glowing neon or 3D spheres.”
- **Kaluza–Klein.** “Create a 16:9 horizontal editorial cover for a rigorous physics research note on Kaluza–Klein geometry. On a deep graphite-black background, a gently curved low-dimensional surface drawn as a fine cyan mesh, with four clearly discrete amber-gold circular fiber loops rising above individual base points along the surface, small amber marks at different angles around the circles, a few subtle projection lines. An abstract lower-dimensional visual motif for a circle bundle, not a scientific diagram. Restrained scientific journal cover illustration, fine crisp linework, barely perceptible paper grain, ample dark margins, and centered artwork safe for crop. No copy, numbers, labels, equations, axes, logos or watermark. Avoid neon bloom, galaxies and visual clutter.”
