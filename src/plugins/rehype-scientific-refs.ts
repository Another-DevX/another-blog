import { visit } from 'unist-util-visit';
import type { Root, Element, Text } from 'hast';
import type { VFile } from 'vfile';

export type ScientificRefKind = 
  | 'Definition' 
  | 'Theorem' 
  | 'Proposition' 
  | 'Lemma' 
  | 'Corollary' 
  | 'Remark' 
  | 'Assumption' 
  | 'Appendix' 
  | 'Figure' 
  | 'SubFigure' 
  | 'ScientificTable' 
  | 'Equation';

export interface ScientificRefEntry {
  id: string;
  kind: ScientificRefKind;
  number: string;
  displayKind: string;
  label: string;
}

export interface RehypeScientificRefsOptions {
  includeEquations?: boolean;
}

export function indexToLetters(index: number): string {
  let result = '';
  let n = index;
  while (n > 0) {
    n--;
    result = String.fromCharCode(65 + (n % 26)) + result;
    n = Math.floor(n / 26);
  }
  return result;
}

export function indexToLowerLetters(index: number): string {
  return indexToLetters(index).toLowerCase();
}

const KIND_MAPPING: Record<string, { displayKind: string; useLetters?: boolean }> = {
  Definition: { displayKind: 'Definition' },
  Theorem: { displayKind: 'Theorem' },
  Proposition: { displayKind: 'Proposition' },
  Lemma: { displayKind: 'Lemma' },
  Corollary: { displayKind: 'Corollary' },
  Remark: { displayKind: 'Remark' },
  Assumption: { displayKind: 'Assumption' },
  Appendix: { displayKind: 'Appendix', useLetters: true },
  Figure: { displayKind: 'Figure' },
  SubFigure: { displayKind: 'Figure' },
  ScientificTable: { displayKind: 'Table' },
};

export function rehypeScientificRefs(options?: RehypeScientificRefsOptions) {
  const includeEquations = options?.includeEquations ?? true;

  return (tree: Root, file: VFile) => {
    const refMap = new Map<string, ScientificRefEntry>();

    if (includeEquations && file.data && (file.data as any).scientificEquations) {
      const rawEquations = (file.data as any).scientificEquations as
        | Array<{ label: string; id: string; number: number | string; tag: string }>
        | Record<string, { label: string; id: string; number: number | string; tag: string }>;
      const equations = Array.isArray(rawEquations)
        ? rawEquations
        : Object.values(rawEquations);
      for (const eq of equations) {
        const entry: ScientificRefEntry = {
          id: eq.id,
          kind: 'Equation',
          number: eq.tag,
          displayKind: 'Equation',
          label: `Equation (${eq.tag})`,
        };
        refMap.set(eq.id, entry);
        if (eq.label && eq.label !== eq.id) {
          refMap.set(eq.label, entry);
        }
      }
    }

    const counters: Record<string, number> = {
      Definition: 0,
      Theorem: 0,
      Proposition: 0,
      Lemma: 0,
      Corollary: 0,
      Remark: 0,
      Assumption: 0,
      Appendix: 0,
      Figure: 0,
      ScientificTable: 0,
    };

    let currentFigureNumber = 0;
    let subFigureCounter = 0;

    // Pass 1: Numbering and collection
    visit(tree, (node: any, index, parent) => {
      let kind: string | undefined;
      let rawKind: string | undefined;
      let idAttr: string | undefined;
      let numberAttr: any | undefined;

      const isMdx = node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement';
      const isHtml = node.type === 'element';

      if (isMdx && node.name && KIND_MAPPING[node.name]) {
        rawKind = node.name;
        kind = rawKind;
        for (const attr of (node.attributes || [])) {
          if (attr.type === 'mdxJsxAttribute') {
            if (attr.name === 'id' && typeof attr.value === 'string') {
              idAttr = attr.value;
            }
            if (attr.name === 'number') {
              if (typeof attr.value === 'object' && attr.value !== null && 'value' in attr.value) {
                numberAttr = attr.value.value;
              } else {
                numberAttr = attr.value;
              }
            }
          }
        }
      } else if (isHtml) {
        const dataSciKind = node.properties?.['data-sci-kind'] || node.properties?.dataSciKind;
        if (typeof dataSciKind === 'string') {
          // Case-insensitive lookup
          const matchedKey = Object.keys(KIND_MAPPING).find(k => k.toLowerCase() === dataSciKind.toLowerCase());
          if (matchedKey) {
            rawKind = matchedKey;
            kind = matchedKey;
            idAttr = typeof node.properties.id === 'string' ? node.properties.id : undefined;
            numberAttr = node.properties['data-sci-number'] || node.properties.dataSciNumber;
          }
        }
      }

      if (kind && rawKind && KIND_MAPPING[rawKind]) {
        const config = KIND_MAPPING[rawKind];
        let resolvedNumber = '';

        if (numberAttr !== undefined && numberAttr !== null && String(numberAttr).trim() !== '') {
          resolvedNumber = String(numberAttr);
        } else {
          if (rawKind === 'SubFigure') {
            subFigureCounter++;
            const figPrefix = currentFigureNumber > 0 ? String(currentFigureNumber) : '';
            resolvedNumber = figPrefix + indexToLowerLetters(subFigureCounter);
          } else {
            counters[rawKind] = (counters[rawKind] || 0) + 1;
            if (config.useLetters) {
              resolvedNumber = indexToLetters(counters[rawKind]);
            } else {
              resolvedNumber = String(counters[rawKind]);
            }
          }
        }

        if (rawKind === 'Figure') {
          // parse number as integer if possible or keep string
          const parsedFigNum = parseInt(resolvedNumber, 10);
          currentFigureNumber = isNaN(parsedFigNum) ? 1 : parsedFigNum;
          subFigureCounter = 0;
        }

        const displayKind = config.displayKind;
        const label = `${displayKind} ${resolvedNumber}`;

        if (isMdx) {
          // update attributes
          let foundNum = false;
          for (const attr of node.attributes) {
            if (attr.type === 'mdxJsxAttribute' && attr.name === 'number') {
              attr.value = resolvedNumber;
              foundNum = true;
            }
          }
          if (!foundNum) {
            node.attributes.push({ type: 'mdxJsxAttribute', name: 'number', value: resolvedNumber });
          }
        } else if (isHtml) {
          node.properties = node.properties || {};
          node.properties['data-sci-number'] = resolvedNumber;
        }

        if (idAttr) {
          const entry: ScientificRefEntry = {
            id: idAttr,
            kind: rawKind as ScientificRefKind,
            number: resolvedNumber,
            displayKind,
            label,
          };
          refMap.set(idAttr, entry);
        }
      }
    });

    if (!file.data) {
      file.data = {};
    }
    (file.data as any).scientificRefs = Object.fromEntries(refMap);

    // Pass 2: Reference resolution
    visit(tree, (node: any, index, parent) => {
      if (!parent || index === undefined) return;

      const isMdx = node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement';
      const isHtml = node.type === 'element';

      // 1. MDX <Ref ... />
      if (isMdx && node.name === 'Ref') {
        let targetId: string | undefined;
        let prefixVal: boolean = true;
        let customChildren: any[] | undefined;

        if (node.children && node.children.length > 0) {
          customChildren = node.children;
        }

        for (const attr of (node.attributes || [])) {
          if (attr.type === 'mdxJsxAttribute') {
            if (attr.name === 'id' && typeof attr.value === 'string') {
              targetId = attr.value;
            }
            if (attr.name === 'prefix') {
              if (attr.value === false || attr.value === 'false') {
                prefixVal = false;
              } else if (typeof attr.value === 'object' && attr.value?.value) {
                if (String(attr.value.value).trim() === 'false') {
                  prefixVal = false;
                }
              }
            }
          }
        }

        if (targetId) {
          const entry = refMap.get(targetId);
          if (entry) {
            let defaultText = '';
            if (prefixVal === false) {
              defaultText = entry.kind === 'Equation' ? `(${entry.number})` : entry.number;
            } else {
              defaultText = entry.label;
            }

            const children = customChildren && customChildren.length > 0 
              ? customChildren 
              : [{ type: 'text', value: defaultText }];

            const replacement: Element = {
              type: 'element',
              tagName: 'a',
              properties: {
                href: `#${entry.id}`,
                className: ['sci-ref'],
                'data-sci-ref': entry.id,
              },
              children,
            };
            parent.children[index] = replacement;
          }
        }
        return;
      }

      // 2. HTML <span data-sci-ref="...">
      if (isHtml) {
        const sciRefId = node.properties?.['data-sci-ref'] || node.properties?.dataSciRef;
        if (typeof sciRefId === 'string') {
          const entry = refMap.get(sciRefId);
          if (entry) {
            let prefixVal = true;
            const sciPrefix = node.properties?.['data-sci-prefix'] || node.properties?.dataSciPrefix;
            if (sciPrefix === 'false' || sciPrefix === false) {
              prefixVal = false;
            }

            let defaultText = '';
            if (prefixVal === false) {
              defaultText = entry.kind === 'Equation' ? `(${entry.number})` : entry.number;
            } else {
              defaultText = entry.label;
            }

            node.tagName = 'a';
            node.properties = node.properties || {};
            node.properties.href = `#${entry.id}`;
            const className = node.properties.className;
            if (Array.isArray(className)) {
              if (!className.includes('sci-ref')) className.push('sci-ref');
            } else if (typeof className === 'string') {
              node.properties.className = [className, 'sci-ref'];
            } else {
              node.properties.className = ['sci-ref'];
            }
            node.properties['data-sci-ref'] = entry.id;

            const hasNoChildren = !node.children || node.children.length === 0;
            const isOnlyTextId = node.children && node.children.length === 1 && node.children[0].type === 'text' && (node.children[0] as Text).value === sciRefId;

            if (hasNoChildren || isOnlyTextId) {
              node.children = [{ type: 'text', value: defaultText }];
            }
          }
        }
        return;
      }

      // 3. \ref{...} in text nodes
      if (node.type === 'text') {
        // check parent context
        let curr: any = parent;
        let skip = false;
        while (curr) {
          if (curr.type === 'element') {
            const tag = curr.tagName;
            if (['code', 'pre', 'script', 'style', 'a'].includes(tag)) {
              skip = true;
              break;
            }
          }
          curr = curr.parent; // wait, unist doesn't have parent on node by default unless parent is tracked, but we have parent argument!
          break; // parent argument is immediate parent
        }
        if (parent && parent.type === 'element' && ['code', 'pre', 'script', 'style', 'a'].includes(parent.tagName)) {
          skip = true;
        }

        if (!skip) {
          const textVal = (node as Text).value;
          const regex = /\\ref\{([^}]+)\}/g;
          if (regex.test(textVal)) {
            regex.lastIndex = 0;
            let match: RegExpExecArray | null;
            let lastIndex = 0;
            const newChildren: any[] = [];

            while ((match = regex.exec(textVal)) !== null) {
              const fullMatch = match[0];
              const targetId = match[1];
              const matchStartIndex = match.index;

              if (matchStartIndex > lastIndex) {
                newChildren.push({ type: 'text', value: textVal.slice(lastIndex, matchStartIndex) });
              }

              const entry = refMap.get(targetId);
              if (entry) {
                const defaultText = entry.label;
                newChildren.push({
                  type: 'element',
                  tagName: 'a',
                  properties: {
                    href: `#${entry.id}`,
                    className: ['sci-ref'],
                    'data-sci-ref': entry.id,
                  },
                  children: [{ type: 'text', value: defaultText }],
                });
              } else {
                newChildren.push({ type: 'text', value: fullMatch });
              }

              lastIndex = regex.lastIndex;
            }

            if (lastIndex < textVal.length) {
              newChildren.push({ type: 'text', value: textVal.slice(lastIndex) });
            }

            parent.children.splice(index, 1, ...newChildren);
            return index + newChildren.length;
          }
        }
      }
    });
  };
}

export default rehypeScientificRefs;
