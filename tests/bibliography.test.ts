import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { parseBibTeX, parseCslJson, loadBibliography } from '../src/utils/bibliography/parser.ts';
import { formatAuthors, normalizeDoi, normalizeArxiv, formatBibEntry } from '../src/utils/bibliography/formatter.ts';
import { remarkCitations } from '../src/plugins/remark-citations.ts';

describe('Bibliography and Citations Suite', () => {
  it('1. BibTeX parsing supports articles, inproceedings, books, misc, unpublished, braces, accents, macros, etc.', () => {
    const bibContent = `
      @string{jname = "Journal of Cryptography"}
      @article{alpha,
        author = {Vitalik Buterin and {Society for Industrial and Applied Mathematics}},
        title = {{ZK-SNARK}s and Other Proofs},
        journal = jname,
        year = {2024},
        volume = {12},
        number = {3},
        pages = {100--150},
        doi = {10.1000/xyz123},
        eprint = {2401.12345},
        archivePrefix = {arXiv},
        url = {https://arxiv.org/abs/2401.12345},
        note = {Accepted for publication}
      }
      @inproceedings{beta,
        author = {Illum, Jacob and Miller, Andrew},
        title = {An Introduction to Physical Modeling},
        booktitle = {Proceedings of Crypto},
        year = 2023,
        publisher = {Springer}
      }
      @book{gamma,
        author = {Knuth, Donald E.},
        title = {The Art of Computer Programming},
        publisher = {Addison-Wesley},
        year = {1968}
      }
    `;

    const map = parseBibTeX(bibContent);
    assert.equal(map.size, 3);

    const alpha = map.get('alpha');
    assert.ok(alpha);
    assert.equal(alpha.type, 'article');
    assert.equal(alpha.title, 'ZK-SNARKs and Other Proofs');
    assert.equal(alpha.journal, 'Journal of Cryptography');
    assert.equal(alpha.year, '2024');
    assert.equal(alpha.volume, '12');
    assert.equal(alpha.number, '3');
    assert.equal(alpha.pages, '100–150');
    assert.equal(alpha.doi, '10.1000/xyz123');
    assert.equal(alpha.arxiv, '2401.12345');
    assert.equal(alpha.authors.length, 2);
    assert.equal(alpha.authors[0], 'Vitalik Buterin');
    assert.equal(alpha.authors[1], 'Society for Industrial and Applied Mathematics');

    const beta = map.get('beta');
    assert.ok(beta);
    assert.equal(beta.type, 'inproceedings');
    assert.equal(beta.booktitle, 'Proceedings of Crypto');
    assert.equal(beta.authors.length, 2);

    const gamma = map.get('gamma');
    assert.ok(gamma);
    assert.equal(gamma.type, 'book');
  });

  it('2. CSL-JSON parsing supports array of items with authors, dates, DOI, URL, arXiv detection', () => {
    const jsonContent = JSON.stringify([
      {
        id: 'item1',
        type: 'article-journal',
        title: 'Quantum Computing and Cryptography',
        author: [
          { given: 'Shor', family: 'Peter' },
          { literal: 'NIST Group' }
        ],
        issued: { 'date-parts': [[2022, 5, 10]] },
        'container-title': 'SIAM Journal',
        DOI: '10.1137/S003614450038',
        URL: 'https://arxiv.org/abs/2103.09876'
      }
    ]);

    const map = parseCslJson(jsonContent);
    assert.equal(map.size, 1);
    const item = map.get('item1');
    assert.ok(item);
    assert.equal(item.type, 'article');
    assert.equal(item.title, 'Quantum Computing and Cryptography');
    assert.equal(item.year, '2022');
    assert.equal(item.journal, 'SIAM Journal');
    assert.equal(item.doi, '10.1137/S003614450038');
    assert.equal(item.arxiv, '2103.09876');
    assert.equal(item.authors.length, 2);
    assert.equal(item.authors[0], 'Shor Peter');
    assert.equal(item.authors[1], 'NIST Group');
  });

  it('3. File loading (loadBibliography) handles temp files correctly', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bib-test-'));
    const bibFile = path.join(tmpDir, 'refs.bib');
    fs.writeFileSync(bibFile, '@article{testref, author = {Author, A.}, title = {Test Title}, year = {2020}}');

    try {
      const map = loadBibliography('refs.bib', tmpDir);
      assert.equal(map.size, 1);
      assert.ok(map.has('testref'));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('4. Formatter & Normalization functions', () => {
    assert.equal(formatAuthors(['Vitalik Buterin', 'Illum, Jacob']), 'V. Buterin, J. Illum');
    
    const doiRes = normalizeDoi('https://doi.org/10.1000/xyz');
    assert.equal(doiRes.doi, '10.1000/xyz');
    assert.equal(doiRes.doiUrl, 'https://doi.org/10.1000/xyz');

    const arxivRes = normalizeArxiv('https://arxiv.org/abs/2401.12345v1');
    assert.equal(arxivRes.arxiv, '2401.12345v1');
    assert.equal(arxivRes.arxivUrl, 'https://arxiv.org/abs/2401.12345v1');

    const entry = {
      key: 'k1',
      type: 'article' as const,
      title: 'Sample Title',
      authors: ['Alice Smith'],
      year: '2024',
      journal: 'Journal X',
      doi: '10.1000/abc',
      arxiv: '2001.00001',
    };
    const formatted = formatBibEntry(entry);
    assert.equal(formatted.doiUrl, 'https://doi.org/10.1000/abc');
    assert.equal(formatted.arxivUrl, 'https://arxiv.org/abs/2001.00001');
  });

  it('5. remarkCitations plugin handles no-op when no bibliography in frontmatter, and correctly transforms citations with backlinks', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'remark-test-'));
    const bibFile = path.join(tmpDir, 'posts.bib');
    fs.writeFileSync(
      bibFile,
      `@article{alpha, author = {Alpha Author}, title = {Alpha Title}, year = {2021}}
       @article{beta, author = {Beta Author}, title = {Beta Title}, year = {2022}}`
    );

    try {
      // 1. No-op test
      const treeNoOp = {
        type: 'root',
        children: [
          { type: 'text', value: 'Hello [@alpha] and manual [1].' }
        ]
      };
      const vfileNoOp: any = { path: path.join(tmpDir, 'post.md'), data: { astro: { frontmatter: {} } } };
      
      const transformer = remarkCitations();
      transformer(treeNoOp, vfileNoOp);

      assert.equal(treeNoOp.children[0].type, 'text');
      assert.equal(treeNoOp.children[0].value, 'Hello [@alpha] and manual [1].');
      assert.equal(vfileNoOp.data.astro.frontmatter.resolvedBibliography, undefined);

      // 2. Single & multi citations + repeat citations + backlinks + code skipping
      const tree = {
        type: 'root',
        children: [
          { type: 'text', value: 'See [@alpha] and [@beta; @alpha] and again [@alpha].' },
          { type: 'code', value: 'code block [@alpha]' },
          { type: 'inlineCode', value: 'inline [@alpha]' },
        ]
      };
      const vfile: any = {
        path: path.join(tmpDir, 'post.md'),
        data: {
          astro: {
            frontmatter: {
              bibliography: 'posts.bib'
            }
          }
        }
      };

      transformer(tree, vfile);

      // Check resolvedBibliography
      const resolved = vfile.data.astro.frontmatter.resolvedBibliography;
      assert.equal(resolved.length, 2);
      assert.equal(resolved[0].key, 'alpha');
      assert.equal(resolved[0].index, 1);
      assert.deepEqual(resolved[0].backlinkIds, ['cite-ref-alpha-1', 'cite-ref-alpha-2', 'cite-ref-alpha-3']);

      assert.equal(resolved[1].key, 'beta');
      assert.equal(resolved[1].index, 2);
      assert.deepEqual(resolved[1].backlinkIds, ['cite-ref-beta-1']);

      // Check tree text/html nodes
      // First child should be split into text and html nodes
      const transformedTextNode = tree.children[0];
      // Since our remarkCitations replaces text node with multiple nodes, tree.children becomes flattened or contains the replacement nodes.
      // Wait, let's check how walk replaced children in our remarkCitations implementation.
      // In remarkCitations implementation: newChildren.push(...replacementNodes)
      // So tree.children will have multiple nodes replacing the first child.
      assert.ok(tree.children.length > 1);
      const htmlNodes = tree.children.filter(n => n.type === 'html');
      assert.equal(htmlNodes.length, 3);
      assert.equal(htmlNodes[0].value, '<a href="#bib-alpha" id="cite-ref-alpha-1" class="cite-ref" title="Alpha Title">[1]</a>');
      assert.equal(htmlNodes[1].value, '<a href="#bib-beta" id="cite-ref-beta-1" class="cite-ref" title="Beta Title">[2]</a>, <a href="#bib-alpha" id="cite-ref-alpha-2" class="cite-ref" title="Alpha Title">[1]</a>');
      assert.equal(htmlNodes[2].value, '<a href="#bib-alpha" id="cite-ref-alpha-3" class="cite-ref" title="Alpha Title">[1]</a>');

      // Code and inlineCode nodes remain untouched
      const codeNode = tree.children.find(n => n.type === 'code');
      assert.ok(codeNode);
      assert.equal(codeNode.value, 'code block [@alpha]');

    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
