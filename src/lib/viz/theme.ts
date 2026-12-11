import { OKABE_ITO_PALETTE } from './colormaps.ts';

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

export function resolveCssColor(raw: string, fallback: string, alpha?: number): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('rgb') ||
    trimmed.startsWith('hsl') ||
    trimmed.startsWith('oklch')
  ) {
    return trimmed;
  }
  if (alpha !== undefined) {
    return `hsl(${trimmed} / ${alpha})`;
  }
  return `hsl(${trimmed})`;
}

export function readVizTheme(el?: HTMLElement): VizTheme {
  const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
  const target = el ?? (isBrowser ? document.documentElement : undefined);

  let mode: 'light' | 'dark' = 'light';
  let rawBg = '';
  let rawSurface = '';
  let rawText = '';
  let rawAccent = '';
  let rawLink = '';
  let rawBorder = '';

  if (target && isBrowser) {
    const computed = getComputedStyle(target);
    mode = target.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    rawBg = computed.getPropertyValue('--theme-bg');
    rawSurface = computed.getPropertyValue('--theme-surface');
    rawText = computed.getPropertyValue('--theme-text');
    rawAccent = computed.getPropertyValue('--theme-accent');
    rawLink = computed.getPropertyValue('--theme-link');
    rawBorder = computed.getPropertyValue('--theme-border');
  }

  const bg = resolveCssColor(rawBg, mode === 'dark' ? '#000000' : '#fafafa');
  const surface = resolveCssColor(rawSurface, mode === 'dark' ? '#111827' : '#ffffff');
  const text = resolveCssColor(rawText, mode === 'dark' ? '#f3f4f6' : '#111827');
  const textMuted = mode === 'dark' ? '#9ca3af' : '#6b7280';
  const accent = resolveCssColor(rawAccent, mode === 'dark' ? '#10b981' : '#e11d48');
  const link = resolveCssColor(rawLink, mode === 'dark' ? '#f472b6' : '#0d9488');
  const border = resolveCssColor(rawBorder, mode === 'dark' ? '#374151' : '#e5e7eb');
  const grid = mode === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

  const palette = OKABE_ITO_PALETTE.map((col, i) => {
    if (i === 7 && mode === 'dark') return '#E5E7EB';
    return col;
  });

  const fontMono = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  const fontSans = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  return {
    mode,
    bg,
    surface,
    text,
    textMuted,
    accent,
    link,
    border,
    grid,
    palette,
    fontMono,
    fontSans,
  };
}

export function subscribeVizTheme(callback: (theme: VizTheme) => void): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const observer = new MutationObserver(() => {
    callback(readVizTheme());
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'class'],
  });

  return () => {
    observer.disconnect();
  };
}
