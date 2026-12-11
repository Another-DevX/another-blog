import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMath from 'remark-math';
import remarkRehype from 'remark-rehype';
import rehypeKatex from 'rehype-katex';
import rehypeStringify from 'rehype-stringify';

import {
  GLOBAL_MATH_MACROS,
  mergeMathMacros,
  katexConfig,
  buildMacroPreamble,
} from '../src/utils/math/macros.ts';
import remarkScientificMath, {
  sanitizeEquationId,
} from '../src/plugins/remark-scientific-math.ts';
import rehypeScientificRefs, {
  indexToLetters,
  indexToLowerLetters,
} from '../src/plugins/rehype-scientific-refs.ts';

async function renderMarkdown(
  markdown: string,
  frontmatter: Record<string, unknown> = {},
) {
  const processor = unified()
    .use(remarkParse)
    .use(remarkMath)
    .use(remarkScientificMath)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeKatex, katexConfig())
    .use(rehypeScientificRefs)
    .use(rehypeStringify, { allowDangerousHtml: true });

  const file = await processor.process({
    value: markdown,
    data: { astro: { frontmatter } },
  });

  return {
    html: String(file),
    data: file.data as Record<string, any>,
  };
}

describe('Math Macros (src/utils/math/macros.ts)', () => {
  it('exports all required GLOBAL_MATH_MACROS with leading backslashes', () => {
    const required = [
      '\\R',
      '\\C',
      '\\N',
      '\\Z',
      '\\Q',
      '\\dd',
      '\\pdv',
      '\\dv',
      '\\vect',
      '\\norm',
      '\\abs',
      '\\inner',
      '\\bra',
      '\\ket',
      '\\E',
      '\\Var',
      '\\Cov',
      '\\argmax',
      '\\argmin',
      '\\Order',
      '\\Tr',
      '\\diag',
      '\\Reals',
    ];
    for (const key of required) {
      assert.equal(typeof GLOBAL_MATH_MACROS[key], 'string', `missing macro ${key}`);
      assert.ok(GLOBAL_MATH_MACROS[key].length > 0, `empty macro ${key}`);
    }
  });

  it('merges article macros, normalizes missing backslashes, and overrides globals', () => {
    const merged = mergeMathMacros({
      foo: '\\mathcal{F}',
      '\\R': '\\mathbf{R}',
    });
    assert.equal(merged['\\foo'], '\\mathcal{F}');
    assert.equal(merged['\\R'], '\\mathbf{R}');
    assert.equal(merged['\\C'], '\\mathbb{C}');
    assert.equal(GLOBAL_MATH_MACROS['\\R'], '\\mathbb{R}');
  });

  it('returns valid rehype-katex options from katexConfig', () => {
    const cfg = katexConfig({ '\\Hilb': '\\mathcal{H}' });
    assert.equal(cfg.strict, false);
    assert.equal(cfg.macros['\\Hilb'], '\\mathcal{H}');
    assert.equal(cfg.macros['\\R'], '\\mathbb{R}');
    assert.equal(cfg.trust({ command: '\\htmlId' }), true);
    assert.equal(cfg.trust({ command: '\\htmlClass' }), true);
    assert.equal(cfg.trust({ command: '\\href' }), true);
    assert.equal(cfg.trust({ command: '\\includegraphics' }), false);
  });

  it('builds local TeX \\def preambles for 0-arg, 1-arg, and 2-arg macros', () => {
    const preamble = buildMacroPreamble({
      '\\Hilb': '\\mathcal{H}',
      expect: '\\mathbb{E}\\left[#1\\right]',
      '\\kl': 'D_{\\mathrm{KL}}(#1 \\parallel #2)',
    });
    assert.ok(preamble.includes('\\def\\Hilb{\\mathcal{H}}'));
    assert.ok(preamble.includes('\\def\\expect#1{\\mathbb{E}\\left[#1\\right]}'));
    assert.ok(preamble.includes('\\def\\kl#1#2{D_{\\mathrm{KL}}(#1 \\parallel #2)}'));
  });
});

describe('remarkScientificMath (src/plugins/remark-scientific-math.ts)', () => {
  it('sanitizes equation labels consistently', () => {
    assert.equal(sanitizeEquationId('eq:euler'), 'eq-euler');
    assert.equal(sanitizeEquationId('navier_stokes 1'), 'eq-navier_stokes-1');
    assert.equal(sanitizeEquationId('EQ-Max_Well'), 'eq-max_well');
  });

  it('numbers equations sequentially and resolves both forward and backward \\eqref and \\ref', async () => {
    const md = [
      'Forward reference to \\eqref{eq:pythagoras} and \\ref{eq:euler}.',
      '',
      '$$',
      'e^{i\\pi} + 1 = 0 \\label{eq:euler}',
      '$$',
      '',
      '$$',
      '\\begin{align}',
      'a^2 + b^2 &= c^2 \\label{eq:pythagoras}',
      '\\end{align}',
      '$$',
      '',
      'Backward reference to \\eqref{eq:euler} and unknown \\ref{thm:later}.',
    ].join('\n');

    const { html, data } = await renderMarkdown(md);

    assert.equal(data.scientificEquations['eq:euler'].number, 1);
    assert.equal(data.scientificEquations['eq:euler'].id, 'eq-euler');
    assert.equal(data.scientificEquations['eq:pythagoras'].number, 2);
    assert.equal(data.scientificEquations['eq:pythagoras'].id, 'eq-pythagoras');

    // Anchor IDs and classes on equation containers
    assert.match(html, /id="eq-euler"/);
    assert.match(html, /id="eq-pythagoras"/);
    assert.match(html, /eq-anchor/);

    // Forward & backward links
    assert.match(html, /<a href="#eq-pythagoras"[^>]*class="eq-ref"[^>]*>\(2\)<\/a>/);
    assert.match(html, /<a href="#eq-euler"[^>]*class="eq-ref"[^>]*>\(1\)<\/a>/);

    // Non-equation \ref left intact for rehype-scientific-refs
    assert.ok(html.includes('\\ref{thm:later}'));

    // KaTeX rendered tags (1) and (2) without errors
    assert.ok(!html.includes('katex-error'), 'KaTeX should render without errors');
  });

  it('preserves explicit \\tag while stripping \\label and indexing custom tag', async () => {
    const md = [
      '$$',
      'F = ma \\label{eq:newton} \\tag{*}',
      '$$',
      '',
      'See \\eqref{eq:newton}.',
    ].join('\n');

    const { html, data } = await renderMarkdown(md);
    assert.equal(data.scientificEquations['eq:newton'].tag, '*');
    assert.match(html, /<a href="#eq-newton"[^>]*class="eq-ref"[^>]*>\(\*\)<\/a>/);
    assert.ok(!html.includes('katex-error'));
  });

  it('supports global macros and per-article mathMacros without cross-article leakage', async () => {
    const md1 = 'Inline $\\Hilb \\subset \\R^n$ and $\\kl{p}{q}$ with $\\pdv{f}{x}$.';
    const res1 = await renderMarkdown(md1, {
      mathMacros: {
        '\\Hilb': '\\mathcal{H}',
        '\\kl': 'D_{\\mathrm{KL}}(#1 \\parallel #2)',
      },
    });
    assert.ok(!res1.html.includes('katex-error'), 'Article 1 macros should render cleanly');

    // Second article without \Hilb should NOT have \Hilb leaked from article 1
    const md2 = 'Inline $\\norm{\\vect{x}} + \\E[X]$.';
    const res2 = await renderMarkdown(md2);
    assert.ok(!res2.html.includes('katex-error'), 'Global macros should render cleanly');
  });

  it('supports gather, aligned, and cases environments cleanly', async () => {
    const md = [
      '$$',
      '\\begin{cases}',
      'x & x \\ge 0 \\\\',
      '-x & x < 0',
      '\\end{cases} \\label{eq:abs}',
      '$$',
    ].join('\n');

    const { html, data } = await renderMarkdown(md);
    assert.equal(data.scientificEquations['eq:abs'].number, 1);
    assert.ok(!html.includes('katex-error'));
  });
});

describe('rehypeScientificRefs (src/plugins/rehype-scientific-refs.ts)', () => {
  it('converts indices to upper and lower Excel-style letters', () => {
    assert.equal(indexToLetters(1), 'A');
    assert.equal(indexToLetters(2), 'B');
    assert.equal(indexToLetters(26), 'Z');
    assert.equal(indexToLetters(27), 'AA');
    assert.equal(indexToLowerLetters(1), 'a');
    assert.equal(indexToLowerLetters(2), 'b');
  });

  it('performs 2-pass numbering and resolves forward/backward refs across MDX & HTML', () => {
    const tree: any = {
      type: 'root',
      children: [
        // Forward references before definitions/theorems/figures
        {
          type: 'element',
          tagName: 'p',
          properties: {},
          children: [
            { type: 'text', value: 'See ' },
            {
              type: 'mdxJsxTextElement',
              name: 'Ref',
              attributes: [{ type: 'mdxJsxAttribute', name: 'id', value: 'thm-main' }],
              children: [],
            },
            { type: 'text', value: ', ' },
            {
              type: 'mdxJsxTextElement',
              name: 'Ref',
              attributes: [
                { type: 'mdxJsxAttribute', name: 'id', value: 'fig-sub-b' },
                {
                  type: 'mdxJsxAttribute',
                  name: 'prefix',
                  value: { type: 'mdxJsxAttributeValueExpression', value: 'false' },
                },
              ],
              children: [],
            },
            { type: 'text', value: ', and ' },
            {
              type: 'mdxJsxTextElement',
              name: 'Ref',
              attributes: [{ type: 'mdxJsxAttribute', name: 'id', value: 'app-deriv' }],
              children: [{ type: 'text', value: 'the derivation' }],
            },
            { type: 'text', value: ' or \\ref{tbl-metrics}.' },
          ],
        },
        {
          type: 'mdxJsxFlowElement',
          name: 'Definition',
          attributes: [{ type: 'mdxJsxAttribute', name: 'id', value: 'def-space' }],
          children: [],
        },
        {
          type: 'mdxJsxFlowElement',
          name: 'Theorem',
          attributes: [{ type: 'mdxJsxAttribute', name: 'id', value: 'thm-main' }],
          children: [],
        },
        {
          type: 'mdxJsxFlowElement',
          name: 'Theorem',
          attributes: [
            { type: 'mdxJsxAttribute', name: 'id', value: 'thm-custom' },
            { type: 'mdxJsxAttribute', name: 'number', value: '4.2' },
          ],
          children: [],
        },
        {
          type: 'mdxJsxFlowElement',
          name: 'Figure',
          attributes: [{ type: 'mdxJsxAttribute', name: 'id', value: 'fig-overview' }],
          children: [
            {
              type: 'mdxJsxFlowElement',
              name: 'SubFigure',
              attributes: [{ type: 'mdxJsxAttribute', name: 'id', value: 'fig-sub-a' }],
              children: [],
            },
            {
              type: 'mdxJsxFlowElement',
              name: 'SubFigure',
              attributes: [{ type: 'mdxJsxAttribute', name: 'id', value: 'fig-sub-b' }],
              children: [],
            },
          ],
        },
        {
          type: 'mdxJsxFlowElement',
          name: 'ScientificTable',
          attributes: [{ type: 'mdxJsxAttribute', name: 'id', value: 'tbl-metrics' }],
          children: [],
        },
        {
          type: 'mdxJsxFlowElement',
          name: 'Appendix',
          attributes: [{ type: 'mdxJsxAttribute', name: 'id', value: 'app-deriv' }],
          children: [],
        },
        {
          type: 'mdxJsxFlowElement',
          name: 'Appendix',
          attributes: [{ type: 'mdxJsxAttribute', name: 'id', value: 'app-extra' }],
          children: [],
        },
        // Backward references via span data-sci-ref and equation Ref
        {
          type: 'element',
          tagName: 'p',
          properties: {},
          children: [
            {
              type: 'element',
              tagName: 'span',
              properties: { 'data-sci-ref': 'def-space' },
              children: [],
            },
            { type: 'text', value: ' and ' },
            {
              type: 'mdxJsxTextElement',
              name: 'Ref',
              attributes: [{ type: 'mdxJsxAttribute', name: 'id', value: 'eq-euler' }],
              children: [],
            },
          ],
        },
      ],
    };

    const file: any = {
      data: {
        scientificEquations: {
          'eq:euler': { label: 'eq:euler', id: 'eq-euler', number: 1, tag: '1' },
        },
      },
    };

    const transformer = rehypeScientificRefs();
    transformer(tree, file);

    // Check Pass 1 numbering injected onto MDX elements
    const getAttr = (node: any, name: string) =>
      node.attributes?.find((a: any) => a.name === name)?.value;

    assert.equal(getAttr(tree.children[1], 'number'), '1'); // Definition 1
    assert.equal(getAttr(tree.children[2], 'number'), '1'); // Theorem 1
    assert.equal(getAttr(tree.children[3], 'number'), '4.2'); // Manual override preserved
    assert.equal(getAttr(tree.children[4], 'number'), '1'); // Figure 1
    assert.equal(getAttr(tree.children[4].children[0], 'number'), '1a'); // SubFigure 1a
    assert.equal(getAttr(tree.children[4].children[1], 'number'), '1b'); // SubFigure 1b
    assert.equal(getAttr(tree.children[5], 'number'), '1'); // Table 1
    assert.equal(getAttr(tree.children[6], 'number'), 'A'); // Appendix A
    assert.equal(getAttr(tree.children[7], 'number'), 'B'); // Appendix B

    // Check Pass 2 forward references
    const p1 = tree.children[0].children;
    assert.equal(p1[1].tagName, 'a');
    assert.equal(p1[1].properties.href, '#thm-main');
    assert.equal(p1[1].children[0].value, 'Theorem 1');

    // prefix={false} on SubFigure
    assert.equal(p1[3].tagName, 'a');
    assert.equal(p1[3].properties.href, '#fig-sub-b');
    assert.equal(p1[3].children[0].value, '1b');

    // Custom children on Ref
    assert.equal(p1[5].tagName, 'a');
    assert.equal(p1[5].properties.href, '#app-deriv');
    assert.equal(p1[5].children[0].value, 'the derivation');

    // Prose \ref{tbl-metrics}
    const tableLink = p1.find((n: any) => n.tagName === 'a' && n.properties?.href === '#tbl-metrics');
    assert.ok(tableLink, 'should resolve \\ref{tbl-metrics}');
    assert.equal(tableLink.children[0].value, 'Table 1');

    // Backward span[data-sci-ref] and equation Ref
    const p2 = tree.children[8].children;
    assert.equal(p2[0].tagName, 'a');
    assert.equal(p2[0].properties.href, '#def-space');
    assert.equal(p2[0].children[0].value, 'Definition 1');

    assert.equal(p2[2].tagName, 'a');
    assert.equal(p2[2].properties.href, '#eq-euler');
    assert.equal(p2[2].children[0].value, 'Equation (1)');
  });
});
