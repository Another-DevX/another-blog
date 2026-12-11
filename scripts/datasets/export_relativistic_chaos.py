"""Regenerate English plots and browser datasets from the author's notebook."""

import argparse
import hashlib
import json
import os
import subprocess
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import get_context
from pathlib import Path
from tempfile import TemporaryDirectory

import matplotlib
import numpy as np
import scipy

matplotlib.use("Agg")

ROOT = Path(__file__).resolve().parents[2]
RESOURCES = ROOT / "public/research/relativistic-chaos"
OUTPUT = ROOT / "public/figures/relativistic-chaos"
NOTEBOOK = RESOURCES / "caos_relativista.ipynb"
PLOTS = {
    9: "phase_portrait_comparison",
    11: "poincare_2d",
    13: "poincare_2d_comparison",
    15: "poincare_3d",
    19: "lyapunov_convergence",
}

TRANSLATIONS = {
    9: {"Newtoniano": "Newtonian", "Relativista": "Relativistic"},
    11: {
        "Frontera energética": "Energy boundary",
        "Cruces de Poincaré": "Poincaré crossings",
        "Capa caótica (separatriz)": "Chaotic layer (separatrix)",
        "Órbitas regulares": "Regular orbits",
        "Sección completa": "Full section",
        "Ampliación alrededor del origen": "Detail near the origin",
    },
    13: {
        "Frontera energética": "Energy boundary",
        "Cruces de Poincaré": "Poincaré crossings",
        "Poincaré newtoniano": "Newtonian Poincaré section",
        "Poincaré relativista": "Relativistic Poincaré section",
    },
    15: {
        "Isotrópico": "Isotropic",
        "Simetría axial": "Axially symmetric",
        "Anisótropo": "Anisotropic",
        "cerca eje": "near the",
    },
    19: {
        "Isotrópico control": "Isotropic control",
        "Simetría axial": "Axial symmetry",
        "Anisótropo": "Anisotropic",
        "cerca eje $z$": "near the $z$ axis",
        "genérica": "generic",
        "separatriz": "separatrix",
        "Referencia": "Reference",
        "Tiempo": "Time",
        "Convergencia del exponente máximo de Lyapunov": "Largest Lyapunov exponent convergence",
    },
}


def run_parallel(fn, items):
    with ProcessPoolExecutor(max_workers=min(6, os.cpu_count() or 1), mp_context=get_context("fork")) as executor:
        return list(executor.map(fn, items))


def write_json(filename, payload):
    (RESOURCES / filename).write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n"
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--skip-sections", action="store_true", help="Regenerate phase portraits and Lyapunov data only."
    )
    args = parser.parse_args()
    cells = json.loads(NOTEBOOK.read_text())["cells"]
    metadata = {
        "numericalMethod": "DOP853 (SciPy)",
        "tolerances": {"rtol": 1e-10, "atol": 1e-12},
        "version": "1",
        "provenance": (
            f"Recomputed from caos_relativista.ipynb with SciPy {scipy.__version__} "
            f"and NumPy {np.__version__}. Notebook SHA-256: {hashlib.sha256(NOTEBOOK.read_bytes()).hexdigest()}."
        ),
        "units": {"t": "1/ωₓ", "q": "c/ωₓ", "p": "mc", "λ": "ωₓ"},
    }
    # The original cells define functions at module scope for forked workers.
    namespace = globals()
    with TemporaryDirectory(prefix="oscillator-figures-") as scratch:
        bootstrap = "".join(cells[1]["source"])
        bootstrap = bootstrap.split("def run_parallel(", 1)[0]
        bootstrap = bootstrap.replace('Path("figures"), Path("results")', f'Path({str(OUTPUT)!r}), Path({scratch!r})')
        exec(compile(bootstrap, "notebook:cell-1", "exec"), namespace)
        namespace["plt"].show = lambda: None
        for index in [3, 5, 17]:
            exec(compile("".join(cells[index]["source"]), f"notebook:cell-{index}", "exec"), namespace)

        phase_entries = []
        integrate = namespace["integrate_orbit"]

        def capture_orbit(fn, initial, stiffness, *options, **kwargs):
            solution = integrate(fn, initial, stiffness, *options, **kwargs)
            if not solution.success:
                raise RuntimeError(solution.message)
            model = "Newtonian" if fn is namespace["eom_newt"] else "Relativistic"
            phase_entries.append(
                {
                    "model": model,
                    "h": (namespace["H_newt"] if model == "Newtonian" else namespace["H_rel"])(
                        initial, stiffness
                    ),
                    "relativisticEnergy": namespace["H_rel"](initial, stiffness),
                    "initial": initial.tolist(),
                    "timeEnd": float(solution.t[-1]),
                    "x": solution.y[0].tolist(),
                    "px": solution.y[3].tolist(),
                }
            )
            return solution

        namespace["integrate_orbit"] = capture_orbit
        indices = [9, 19] if args.skip_sections else [9, 19, 11, 13, 15]
        for index in indices:
            code = "".join(cells[index]["source"])
            for old, new in TRANSLATIONS.get(index, {}).items():
                code = code.replace(old, new)
            if index == 15:
                code = code.replace('CI ', 'IC ')
                for axis in "zyx":
                    code = code.replace(f"near the ${axis}$)", f"near the ${axis}$ axis)")
            # Output format and labels are editorial adaptations. Configurations,
            # trajectories, tolerances, and all notebook plotting limits are retained.
            code = code.replace('.png")', '.png", facecolor="white")')
            print(f"Running notebook cell {index}", flush=True)
            exec(compile(code, f"notebook:cell-{index}", "exec"), namespace)
            namespace["plt"].close("all")
            png = OUTPUT / f"{PLOTS[index]}.png"
            subprocess.run(
                ["cwebp", "-quiet", "-lossless", "-z", "6", str(png), "-o", str(png.with_suffix(".webp"))],
                check=True,
            )
            png.unlink()
            if index == 9:
                write_json("phase-portraits.json", {"metadata": metadata, "entries": phase_entries})
            elif index == 19:
                entries = []
                for case, (times, exponents, energy_error) in zip(
                    namespace["cases"], namespace["lyap_results"], strict=True
                ):
                    label, stiffness, coordinates, planar, color, _ = case
                    entries.append(
                        {
                            "label": label,
                            "alpha": stiffness[1],
                            "beta": stiffness[2],
                            "initial": namespace["ic_at_energy"](*coordinates, 30.0, stiffness).tolist(),
                            "planar": planar,
                            "color": color,
                            "t": times.tolist(),
                            "exponents": exponents.tolist(),
                            "energyError": float(energy_error),
                        }
                    )
                write_json(
                    "lyapunov.json",
                    {
                        "metadata": {
                            **metadata,
                            "timeResolution": "ΔT = 20; maximum T = 20,000; perturbation seed = 42",
                        },
                        "entries": entries,
                    },
                )


if __name__ == "__main__":
    main()
