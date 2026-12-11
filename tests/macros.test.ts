import { GLOBAL_MATH_MACROS, mergeMathMacros, buildMacroPreamble, katexConfig } from '../src/utils/math/macros.ts';
import test from 'node:test';
import assert from 'node:assert';

test('GLOBAL_MATH_MACROS contains expected macros', () => {
  assert.strictEqual(GLOBAL_MATH_MACROS['\\R'], '\\mathbb{R}');
  assert.strictEqual(GLOBAL_MATH_MACROS['\\pdv'], '\\frac{\\partial #1}{\\partial #2}');
});

test('mergeMathMacros merges correctly and normalizes keys', () => {
  const merged = mergeMathMacros({ R: '\\mathbf{R}', '\\foo': 'bar' });
  assert.strictEqual(merged['\\R'], '\\mathbf{R}');
  assert.strictEqual(merged['\\foo'], 'bar');
  assert.strictEqual(merged['\\C'], '\\mathbb{C}');
});

test('buildMacroPreamble constructs proper \\def strings', () => {
  const preamble = buildMacroPreamble({
    '\\scalar': '#1^2',
    vec: '\\boldsymbol{#1}',
    deriv: '\\frac{\\mathrm{d} #1}{\\mathrm{d} #2}',
  });
  assert.ok(preamble.includes('\\def\\scalar#1{#1^2}'));
  assert.ok(preamble.includes('\\def\\vec#1{\\boldsymbol{#1}}'));
  assert.ok(preamble.includes('\\def\\deriv#1#2{\\frac{\\mathrm{d} #1}{\\mathrm{d} #2}}'));
});

test('katexConfig returns valid config', () => {
  const cfg = katexConfig({ foo: 'bar' });
  assert.strictEqual(cfg.strict, false);
  assert.strictEqual(cfg.macros['\\foo'], 'bar');
  assert.strictEqual(cfg.macros['\\R'], '\\mathbb{R}');
  assert.ok(cfg.trust({ command: '\\htmlId' }));
  assert.ok(!cfg.trust({ command: '\\url' }));
});
