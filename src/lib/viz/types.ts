export type ScaleType = 'linear' | 'log';

export type NumericArray = ArrayLike<number>;

export type ColormapName = 'viridis' | 'inferno' | 'cactus';

export interface Series2D {
  id: string;
  label: string;
  x: NumericArray;
  y: NumericArray;
  color?: string;
  lineWidth?: number;
  lineDash?: number[];
  mode?: 'line' | 'markers' | 'lines+markers';
  markerSize?: number;
  visible?: boolean;
}

export interface AxisConfig {
  label?: string;
  mathLabel?: string;
  unit?: string;
  scale?: ScaleType;
  domain?: [number, number];
  tickCount?: number;
}

export interface Viewport2D {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface TooltipPoint {
  seriesId: string;
  seriesLabel: string;
  color: string;
  x: number;
  y: number;
  screenX: number;
  screenY: number;
  index: number;
}

export interface HeatmapData {
  values: NumericArray;
  width: number;
  height: number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  zMin?: number;
  zMax?: number;
}

export interface Camera3D {
  azimuth: number;
  elevation: number;
  distance: number;
  target: [number, number, number];
}

export interface SyncState {
  highlightX?: number;
  timeIndex?: number;
  [key: string]: unknown;
}

export interface VizTheme {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  text: string;
  textMuted: string;
  accent: string;
  link: string;
  border: string;
  grid: string;
  palette: readonly string[];
  fontMono: string;
  fontSans: string;
}

export interface VizPlugin<TProps = Record<string, unknown>> {
  id: string;
  name: string;
  category: 'dynamical' | 'field' | 'geometry' | 'surface' | 'numerical' | 'custom';
  description: string;
  render?: (container: HTMLElement, props: TProps) => () => void;
}
