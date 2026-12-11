export const GLOBAL_MATH_MACROS: Record<string, string> = {
  '\\R': '\\mathbb{R}',
  '\\C': '\\mathbb{C}',
  '\\N': '\\mathbb{N}',
  '\\Z': '\\mathbb{Z}',
  '\\Q': '\\mathbb{Q}',
  '\\Reals': '\\mathbb{R}',
  '\\dd': '\\mathrm{d}',
  '\\pdv': '\\frac{\\partial #1}{\\partial #2}',
  '\\dv': '\\frac{\\mathrm{d} #1}{\\mathrm{d} #2}',
  '\\vect': '\\boldsymbol{#1}',
  '\\norm': '\\left\\lVert #1 \\right\\rVert',
  '\\abs': '\\left\\lvert #1 \\right\\rvert',
  '\\inner': '\\left\\langle #1, #2 \\right\\rangle',
  '\\bra': '\\left\\langle #1 \\right\\rvert',
  '\\ket': '\\left\\lvert #1 \\right\\rangle',
  '\\E': '\\mathbb{E}',
  '\\Var': '\\operatorname{Var}',
  '\\Cov': '\\operatorname{Cov}',
  '\\argmax': '\\operatorname*{arg\\,max}',
  '\\argmin': '\\operatorname*{arg\\,min}',
  '\\Order': '\\mathcal{O}',
  '\\Tr': '\\operatorname{Tr}',
  '\\diag': '\\operatorname{diag}',
};

export interface KatexTrustContext {
  command: string;
  [key: string]: unknown;
}

export interface KatexPluginOptions {
  strict: boolean;
  macros: Record<string, string>;
  trust: (context: KatexTrustContext) => boolean;
  [key: string]: unknown;
}

const TRUSTED_KATEX_COMMANDS = new Set(['\\htmlId', '\\htmlClass', '\\href']);

function normalizeMacroKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('\\') ? trimmed : `\\${trimmed}`;
}

export function mergeMathMacros(
  articleMacros?: Record<string, string>,
): Record<string, string> {
  const merged: Record<string, string> = { ...GLOBAL_MATH_MACROS };
  if (!articleMacros) return merged;

  for (const [rawKey, value] of Object.entries(articleMacros)) {
    const key = normalizeMacroKey(rawKey);
    if (key && typeof value === 'string') {
      merged[key] = value;
    }
  }
  return merged;
}

export function katexConfig(
  extraMacros?: Record<string, string>,
  overrides?: Partial<KatexPluginOptions>,
): KatexPluginOptions {
  return {
    strict: false,
    macros: mergeMathMacros(extraMacros),
    trust: (context: KatexTrustContext) =>
      TRUSTED_KATEX_COMMANDS.has(context.command),
    ...overrides,
  };
}

export interface MathJaxPluginOptions {
  tex: {
    packages: string[];
    macros: Record<string, string | [string, number]>;
    tags?: 'none' | 'ams' | 'all';
  };
  svg: {
    fontCache: 'none' | 'local' | 'global';
  };
}

/**
 * Converts our KaTeX-style macro map (`\\dv` -> `\\frac{...}{#1}{#2}`)
 * into MathJax 3 `tex.macros` format (`dv: ['\\frac{...}{#1}{#2}', 2]`).
 */
export function toMathJaxMacros(
  macros: Record<string, string>,
): Record<string, string | [string, number]> {
  const result: Record<string, string | [string, number]> = {};
  for (const [rawKey, value] of Object.entries(macros)) {
    const key = rawKey.replace(/^\\+/, '').trim();
    if (!key) continue;

    let maxArg = 0;
    const argRegex = /#([1-9])/g;
    let match: RegExpExecArray | null;
    while ((match = argRegex.exec(value)) !== null) {
      const idx = Number(match[1]);
      if (idx > maxArg) maxArg = idx;
    }

    result[key] = maxArg > 0 ? [value, maxArg] : value;
  }
  return result;
}

export function mathjaxConfig(
  extraMacros?: Record<string, string>,
): MathJaxPluginOptions {
  return {
    tex: {
      packages: [
        'base',
        'ams',
        'boldsymbol',
        'braket',
        'mathtools',
        'newcommand',
        'configmacros',
      ],
      macros: toMathJaxMacros(mergeMathMacros(extraMacros)),
      tags: 'ams',
    },
    svg: {
      fontCache: 'none',
    },
  };
}

/**
 * Converts per-article macros into local `\def` declarations so they work
 * per math expression without mutating shared global macro tables across pages.
 */
export function buildMacroPreamble(
  articleMacros?: Record<string, string>,
): string {
  if (!articleMacros) return '';

  const defs: string[] = [];
  for (const [rawKey, value] of Object.entries(articleMacros)) {
    const key = normalizeMacroKey(rawKey);
    if (!key || typeof value !== 'string') continue;

    let maxArg = 0;
    const argRegex = /#([1-9])/g;
    let match: RegExpExecArray | null;
    while ((match = argRegex.exec(value)) !== null) {
      const idx = Number(match[1]);
      if (idx > maxArg) maxArg = idx;
    }

    let params = '';
    for (let i = 1; i <= maxArg; i++) {
      params += `#${i}`;
    }

    defs.push(`\\def${key}${params}{${value}}`);
  }

  return defs.join('');
}
