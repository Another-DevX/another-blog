import test from 'node:test';
import assert from 'node:assert';
import { sanitizeEquationId, remarkScientificMath } from '../src/plugins/remark-scientific-math.ts';
import type { Root } from 'mdast';
import type { VFile } from 'vfile';

test('sanitizeEquationId cleans labels correctly', () => {
  assert.strictEqual(sanitizeEquationId('eq:foo-bar'), 'eq-foo-bar');
  assert.strictEqual(sanitizeEquationId('EQ-123'), 'eq-123');
  assert.strictEqual(sanitizeEquationId('my awesome eq!'), 'eq-my-awesome-eq');
  assert.strictEqual(sanitizeEquationId(''), 'eq-unnamed');
});

test('remarkScientificMath processes math labels and refs', () => {
  const processor = remarkScientificMath({ macros: { foo: 'bar' } });
  const tree: Root = {
    type: 'root',
    children: [
      {
        type: 'math',
        value: 'E = mc^2 \\label{eq:einstein}',
      },
      {
        type: 'paragraph',
        children: [
          {
            type: 'text',
            value: 'As seen in \\eqref{eq:einstein}, energy is conserved.',
          },
        ],
      },
    ],
  };

  const file: VFile = {
    data: {
      astro: {
        frontmatter: {
          mathMacros: {
            baz: 'qux',
          },
        },
      },
    },
  } as unknown as VFile;

  processor(tree, file);

  // Check math wrapper got anchor id and inner math node got preamble and tag replacement
  const wrapperNode = tree.children[0] as any;
  assert.strictEqual(wrapperNode.data.hProperties.id, 'eq-einstein');
  assert.deepStrictEqual(wrapperNode.data.hProperties.className, ['eq-anchor']);
  const mathNode = wrapperNode.children[0] as any;
  assert.ok(mathNode.value.includes('\\def\\foo{bar}'));
  assert.ok(mathNode.value.includes('\\def\\baz{qux}'));
  assert.ok(mathNode.value.includes('\\tag{1}'));

  // Check equation map
  const eqMap = (file.data as any).scientificEquations;
  assert.ok(eqMap['eq:einstein']);
  assert.strictEqual(eqMap['eq:einstein'].number, 1);
  assert.strictEqual(eqMap['eq:einstein'].id, 'eq-einstein');

  // Check paragraph text got replaced with link node
  const paraNode = tree.children[1] as any;
  // paraNode.children should now have [text("As seen in "), link(...), text(", energy is conserved.")]
  assert.strictEqual(paraNode.children.length, 3);
  assert.strictEqual(paraNode.children[1].type, 'link');
  assert.strictEqual(paraNode.children[1].url, '#eq-einstein');
  assert.strictEqual(paraNode.children[1].children[0].value, '(1)');
});
