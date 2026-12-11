import { visit } from 'unist-util-visit';
import { buildMacroPreamble } from '../utils/math/macros.ts';
import type { Root, Math, InlineMath, Text, Link, Parent } from 'mdast';
import type { VFile } from 'vfile';

export interface ScientificEquationEntry {
  label: string;
  id: string;
  number: number;
  tag: string;
}

export interface RemarkScientificMathOptions {
  macros?: Record<string, string>;
}

export function sanitizeEquationId(label: string): string {
  let cleaned = label.trim();
  // Remove leading eq: or eq- case-insensitive
  cleaned = cleaned.replace(/^eq[-:]/i, '');
  // Replace non-[a-zA-Z0-9_-] with -
  cleaned = cleaned.replace(/[^a-zA-Z0-9_-]/g, '-');
  // Collapse multiple -
  cleaned = cleaned.replace(/-+/g, '-');
  // Trim leading/trailing -
  cleaned = cleaned.replace(/^-+|-+$/g, '');
  cleaned = cleaned.toLowerCase();
  if (!cleaned) {
    cleaned = 'unnamed';
  }
  return `eq-${cleaned}`;
}

export function remarkScientificMath(options?: RemarkScientificMathOptions) {
  return (tree: Root, file: VFile) => {
    // 1. Get article frontmatter mathMacros if any
    const frontmatter = (file.data as any)?.astro?.frontmatter || {};
    const articleMacros = frontmatter.mathMacros || {};
    const combinedMacros = { ...options?.macros, ...articleMacros };
    const preamble = buildMacroPreamble(combinedMacros);

    const equationMap: Record<string, ScientificEquationEntry> = {};
    const idMap: Record<string, ScientificEquationEntry> = {};
    let eqCounter = 0;

    // Pass 1: Visit math and inlineMath nodes
    visit(tree, ['math', 'inlineMath'], (node: Math | InlineMath, index: number | undefined, parent: Parent | undefined) => {
      let firstId: string | undefined = undefined;
      let valueChanged = false;

      if (node.type === 'math') {
        const originalValue = node.value;

        // Find all \label{([^}]+)} occurrences
        const labelRegex = /\\label\{([^}]+)\}/g;
        let match: RegExpExecArray | null;
        let modifiedValue = originalValue;
        const labels: string[] = [];

        while ((match = labelRegex.exec(originalValue)) !== null) {
          labels.push(match[1]);
        }

        if (labels.length > 0) {
          for (const rawLabel of labels) {
            eqCounter++;
            const id = sanitizeEquationId(rawLabel);
            if (!firstId) {
              firstId = id;
            }

            // Check if explicit \tag{...} or \tag*{...} exists
            const tagRegex = /\\\s*tag\*?\{([^}]+)\}/;
            const tagMatch = tagRegex.exec(modifiedValue);

            let tag = String(eqCounter);
            if (tagMatch) {
              tag = tagMatch[1];
            }

            const entry: ScientificEquationEntry = {
              label: rawLabel.trim(),
              id,
              number: eqCounter,
              tag,
            };
            equationMap[entry.label] = entry;
            idMap[id] = entry;

            // Replace \label{rawLabel} in place
            if (tagMatch) {
              modifiedValue = modifiedValue.replace(new RegExp(`\\\\label\\s*\\{\\s*${escapeRegExp(rawLabel)}\\s*\\}`), '');
            } else {
              modifiedValue = modifiedValue.replace(
                new RegExp(`\\\\label\\s*\\{\\s*${escapeRegExp(rawLabel)}\\s*\\}`),
                `\\tag{${eqCounter}}`
              );
            }
          }

          node.value = modifiedValue;
          valueChanged = true;

          if (firstId) {
            node.data = node.data || {};
            node.data.hProperties = node.data.hProperties || {};
            node.data.hProperties.id = firstId;

            const existingClassName = node.data.hProperties.className;
            if (Array.isArray(existingClassName)) {
              if (!existingClassName.includes('eq-anchor')) {
                existingClassName.push('eq-anchor');
              }
            } else if (typeof existingClassName === 'string') {
              if (!existingClassName.split(/\s+/).includes('eq-anchor')) {
                node.data.hProperties.className = `${existingClassName} eq-anchor`;
              }
            } else {
              node.data.hProperties.className = ['eq-anchor'];
            }
          }
        }
      }

      // Prepend preamble to both math and inlineMath if present
      if (preamble) {
        node.value = `${preamble}${node.value}`;
        valueChanged = true;
      }

      // Keep remark-math's pre-populated hChildren in sync with updated node.value
      if (valueChanged) {
        node.data = node.data || {};
        (node.data as any).hChildren = [{ type: 'text', value: node.value }];
      }

      // Wrap labeled display math in an anchor container so id & class survive rehype-katex
      if (
        firstId &&
        parent &&
        index !== undefined &&
        (parent as any).type !== 'scientificEquation'
      ) {
        const wrapper: any = {
          type: 'scientificEquation',
          data: {
            hName: 'div',
            hProperties: {
              id: firstId,
              className: ['eq-anchor'],
            },
          },
          children: [node],
        };
        parent.children[index] = wrapper;
        return index + 1;
      }
    });

    // Store equation map on file.data
    file.data.scientificEquations = equationMap;

    // Pass 2: Visit text nodes for \eqref or \ref
    visit(tree, 'text', (node: Text, index: number | undefined, parent: Parent | undefined) => {
      if (!parent || index === undefined) return;
      // Skip if parent is code, inlineCode, math, inlineMath, link
      if (['code', 'inlineCode', 'math', 'inlineMath', 'link'].includes(parent.type)) {
        return;
      }

      const text = node.value;
      const refRegex = /\\(eqref|ref)\{([^}]+)\}/g;
      if (!refRegex.test(text)) {
        return;
      }

      // Reset regex index
      refRegex.lastIndex = 0;
      let match: RegExpExecArray | null;
      const newChildren: (Text | Link)[] = [];
      let lastIndex = 0;

      while ((match = refRegex.exec(text)) !== null) {
        const fullMatch = match[0];
        const command = match[1];
        const target = match[2].trim();
        const matchStart = match.index;

        // Push preceding text if any
        if (matchStart > lastIndex) {
          newChildren.push({
            type: 'text',
            value: text.slice(lastIndex, matchStart),
          });
        }

        // Look up equation
        const entry = equationMap[target] || idMap[sanitizeEquationId(target)];
        if (entry) {
          // Replace with link
          newChildren.push({
            type: 'link',
            url: `#${entry.id}`,
            data: {
              hProperties: {
                className: ['eq-ref'],
                'data-eq-ref': entry.label,
              },
            },
            children: [{ type: 'text', value: `(${entry.tag})` }],
          });
        } else {
          // Not found, leave untouched
          newChildren.push({
            type: 'text',
            value: fullMatch,
          });
        }

        lastIndex = refRegex.lastIndex;
      }

      if (lastIndex < text.length) {
        newChildren.push({
          type: 'text',
          value: text.slice(lastIndex),
        });
      }

      // Splice into parent.children
      parent.children.splice(index, 1, ...newChildren);
      return index + newChildren.length;
    });
  };
}

export default remarkScientificMath;

function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
