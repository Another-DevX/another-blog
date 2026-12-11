import path from 'node:path';
import { loadBibliography } from '../utils/bibliography/parser.ts';
import type { BibEntry, CitationOccurrence, ResolvedBibEntry } from '../utils/bibliography/types.ts';

export interface RemarkCitationsOptions {
  defaultBaseDir?: string;
}

interface MdastNode {
  type: string;
  value?: string;
  children?: MdastNode[];
  [key: string]: any;
}

interface VFileLike {
  path?: string;
  data?: {
    astro?: {
      frontmatter?: Record<string, any>;
    };
    [key: string]: any;
  };
}

function escapeAttr(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function remarkCitations(options: RemarkCitationsOptions = {}) {
  return function transformer(tree: MdastNode, vfile: VFileLike) {
    const frontmatter = vfile?.data?.astro?.frontmatter;
    const bibSource = frontmatter?.bibliography;

    // CRITICAL: If !bibSource (or neither a non-empty string nor a non-empty array of strings), immediately return!
    if (!bibSource) return;
    if (typeof bibSource === 'string' && !bibSource.trim()) return;
    if (Array.isArray(bibSource) && bibSource.length === 0) return;

    const baseDir = vfile?.path ? path.dirname(vfile.path) : (options.defaultBaseDir ?? process.cwd());

    // Load bibliography map(s)
    let bibMap = new Map<string, BibEntry>();
    if (Array.isArray(bibSource)) {
      for (const src of bibSource) {
        if (typeof src === 'string' && src.trim()) {
          const map = loadBibliography(src, baseDir);
          for (const [k, v] of map.entries()) {
            bibMap.set(k, v);
          }
        }
      }
    } else if (typeof bibSource === 'string') {
      bibMap = loadBibliography(bibSource, baseDir);
    }

    const numberByKey = new Map<string, number>();
    const backlinksByKey = new Map<string, string[]>();
    const occurrenceCountByKey = new Map<string, number>();
    const occurrences: CitationOccurrence[] = [];
    let nextIndex = 1;

    // Regex to match [@key1; @key2]
    const citationRegex = /\[(@[a-zA-Z0-9_.:-]+(?:\s*;\s*@[a-zA-Z0-9_.:-]+)*)\]/g;

    function walk(node: MdastNode) {
      if (!node || !node.children) return;

      const newChildren: MdastNode[] = [];

      for (const child of node.children) {
        // Skip subtrees whose type is 'code', 'inlineCode', 'html', 'link', 'linkReference', 'definition', 'yaml', 'toml'
        if (['code', 'inlineCode', 'html', 'link', 'linkReference', 'definition', 'yaml', 'toml'].includes(child.type)) {
          newChildren.push(child);
          continue;
        }

        if (child.type === 'text' && typeof child.value === 'string') {
          const text = child.value;
          let lastIdx = 0;
          let match: RegExpExecArray | null;
          let replaced = false;

          const replacementNodes: MdastNode[] = [];

          // Reset regex lastIndex
          citationRegex.lastIndex = 0;

          while ((match = citationRegex.exec(text)) !== null) {
            replaced = true;
            const matchStart = match.index;
            const matchEnd = citationRegex.lastIndex;

            // Push preceding text if any
            if (matchStart > lastIdx) {
              replacementNodes.push({
                type: 'text',
                value: text.slice(lastIdx, matchStart),
              });
            }

            const innerGroup = match[1];
            const rawKeys = innerGroup.split(';');
            const keys = rawKeys.map(k => k.trim().replace(/^@/, '')).filter(Boolean);

            const anchorParts: string[] = [];

            for (const key of keys) {
              if (!numberByKey.has(key)) {
                numberByKey.set(key, nextIndex++);
                backlinksByKey.set(key, []);
              }
              const num = numberByKey.get(key)!;
              const occ = (occurrenceCountByKey.get(key) ?? 0) + 1;
              occurrenceCountByKey.set(key, occ);

              const backlinkId = `cite-ref-${key}-${occ}`;
              backlinksByKey.get(key)!.push(backlinkId);
              occurrences.push({ key, index: num, backlinkId });

              const entry = bibMap.get(key);
              const titleAttr = entry?.title ? ` title="${escapeAttr(entry.title)}"` : '';

              anchorParts.push(`<a href="#bib-${escapeAttr(key)}" id="${escapeAttr(backlinkId)}" class="cite-ref"${titleAttr}>[${num}]</a>`);
            }

            // Join multiple anchors with `, `
            const renderedHtml = anchorParts.join(', ');

            replacementNodes.push({
              type: 'html',
              value: renderedHtml,
            });

            lastIdx = matchEnd;
          }

          if (replaced) {
            if (lastIdx < text.length) {
              replacementNodes.push({
                type: 'text',
                value: text.slice(lastIdx),
              });
            }
            newChildren.push(...replacementNodes);
          } else {
            newChildren.push(child);
          }
        } else {
          // Recursively walk children
          walk(child);
          newChildren.push(child);
        }
      }

      node.children = newChildren;
    }

    walk(tree);

    // Build resolvedBibliography sorted by index ascending
    const sortedKeys = Array.from(numberByKey.entries()).sort((a, b) => a[1] - b[1]);
    const resolvedBibliography: ResolvedBibEntry[] = sortedKeys.map(([key, index]) => {
      const entry = bibMap.get(key) ?? {
        key,
        type: 'misc',
        title: key,
        authors: [],
        year: '',
      };
      const backlinkIds = backlinksByKey.get(key) ?? [];
      return {
        key,
        index,
        entry,
        backlinkIds,
      };
    });

    if (!frontmatter) {
      vfile.data = vfile.data || {};
      vfile.data.astro = vfile.data.astro || {};
      vfile.data.astro.frontmatter = frontmatter || {};
    }
    vfile.data!.astro!.frontmatter!.resolvedBibliography = resolvedBibliography;
    vfile.data!.astro!.frontmatter!.citationOccurrences = occurrences;
  };
}
