import type { VizPlugin } from './types.ts';

export const PLANNED_VIZ_PLUGINS: readonly VizPlugin[] = [
  {
    id: 'poincare-explorer',
    name: 'Poincaré Section Explorer',
    category: 'dynamical',
    description: 'Explore Poincaré surface of section for non-linear dynamical systems.',
  },
  {
    id: 'vector-field',
    name: 'Vector Field & Streamlines',
    category: 'field',
    description: 'Interactive 2D vector field with particle streamline integration.',
  },
  {
    id: 'interactive-geometry',
    name: 'Interactive Geometry Lab',
    category: 'geometry',
    description: 'Euclidean and non-Euclidean geometric constructions and transformations.',
  },
  {
    id: 'surface-plot',
    name: '3D Parametric Surface Plotter',
    category: 'surface',
    description: 'WebGL-accelerated 3D parametric surface visualization with contour mapping.',
  },
  {
    id: 'convergence-plot',
    name: 'Numerical Convergence Monitor',
    category: 'numerical',
    description: 'Real-time error norms and convergence rate estimation for ODE/PDE solvers.',
  },
];

export class VizRegistry {
  private plugins = new Map<string, VizPlugin>();

  constructor(initialPlugins?: readonly VizPlugin[]) {
    if (initialPlugins) {
      for (const p of initialPlugins) {
        this.plugins.set(p.id, p);
      }
    }
  }

  public register(plugin: VizPlugin): void {
    this.plugins.set(plugin.id, plugin);
  }

  public unregister(id: string): boolean {
    return this.plugins.delete(id);
  }

  public get(id: string): VizPlugin | undefined {
    return this.plugins.get(id);
  }

  public list(): VizPlugin[] {
    return Array.from(this.plugins.values());
  }

  public has(id: string): boolean {
    return this.plugins.has(id);
  }
}

export const vizRegistry = new VizRegistry(PLANNED_VIZ_PLUGINS);
