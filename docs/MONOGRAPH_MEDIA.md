# Monograph media

The original Spanish PDFs, the oscillator notebook, and its original sweep table are in [public/research](../public/research/). The public figures use the existing theme-independent, zoomable `Figure` component.

- **Kaluza–Klein.** The two SVGs were compiled from the TikZ figures in the author's `MTII/RG/main.tex` with English labels, using TeX Live and Poppler.
- **Oscillator.** The English WebP plots were regenerated from the notebook with its original Hamiltonians, initial states, DOP853 tolerances, integration intervals, and plot limits. Figure 3 displays the original supplied artwork because its point density differs from the notebook reproduction. The article links to the English-label reproduction separately. Both originals remain available in the Spanish PDFs.
- **Oscillator animations.** Both views use the same DOP853 demonstration orbit at $\mathcal{E}=5$ and $\alpha=1.5$, with $(x_0,p_{x,0})=(0.35,3.5)$ and $p_{y,0}>0$ set by the energy constraint. The orbit was selected for the visual spacing of its section points. The phase animation traces $(x,p_x)$, and the Poincaré animation records only upward crossings of $y=0$ located by the solver. The exported samples and crossing times are in [oscillator-animation-orbit.json](../src/data/oscillator-animation-orbit.json). Run the exporter with `--animation-orbit-only` to regenerate this file. The earlier phase, Lyapunov, and mode-energy datasets remain in public/research.

Run the exporter with `--mode-energy-only` to regenerate it on its own. The Newtonian section uses analytic crossing times. The Lyapunov plot starts with two trajectories from the existing dataset at the same energy and anisotropy.

Run the exporter from the project root with Python 3.10 or later, NumPy, SciPy, Matplotlib, and `cwebp` available. It executes the source notebook cells locally and installs no dependencies.

```sh
python3 scripts/datasets/export_relativistic_chaos.py
```

The original covers were generated with the built-in ImageGen tool, using these prompts:

- **Oscillator.** “Create a 16:9 horizontal editorial cover for a rigorous physics research note, relativistic chaos in the anisotropic harmonic oscillator. On a deep graphite-black background, two thin line forms in balanced left and right halves: a restrained cyan set of nested elliptical loops on the left, and a warm vermilion folded ribbon of fine overlapping filaments on the right. Abstract visual motifs only, not a scientific plot; no axes, labels, equations, symbols, typography, logos or watermark. Crisp mathematical linework, barely perceptible warm paper grain, sophisticated journal-cover restraint, clean outer margins and centered artwork safe for cropping. Strong shape contrast and moderate subdued colors, no glowing neon or 3D spheres.”
- **Kaluza–Klein.** “Create a 16:9 horizontal editorial cover for a rigorous physics research note on Kaluza–Klein geometry. On a deep graphite-black background, a gently curved low-dimensional surface drawn as a fine cyan mesh, with four clearly discrete amber-gold circular fiber loops rising above individual base points along the surface, small amber marks at different angles around the circles, a few subtle projection lines. An abstract lower-dimensional visual motif for a circle bundle, not a scientific diagram. Restrained scientific journal cover illustration, fine crisp linework, barely perceptible paper grain, ample dark margins, and centered artwork safe for crop. No copy, numbers, labels, equations, axes, logos or watermark. Avoid neon bloom, galaxies and visual clutter.”

The themed editions were edited with the built-in ImageGen tool using the original covers as references. The prompt preserved the crop and line geometry. In light mode it requested a parchment background, purple-gray outlines, and violet accents. In dark mode it requested a black background, silver-gray outlines, and vivid green accents. The accent marks the folded trajectories in the oscillator art and the circle fibers in the Kaluza–Klein art.
