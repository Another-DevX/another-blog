import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeOrcidUrl,
  normalizeDoi,
  isScholarlyMeta,
  buildArticleJsonLd,
  buildScholarCitationMeta,
} from '../src/utils/seo.ts';

test('normalizeOrcidUrl', () => {
  assert.equal(normalizeOrcidUrl('0000-0002-1825-0097'), 'https://orcid.org/0000-0002-1825-0097');
  assert.equal(normalizeOrcidUrl('https://orcid.org/0000-0002-1825-0097'), 'https://orcid.org/0000-0002-1825-0097');
  assert.equal(normalizeOrcidUrl('http://orcid.org/0000-0002-1825-0097'), 'http://orcid.org/0000-0002-1825-0097');
  assert.equal(normalizeOrcidUrl(''), '');
});

test('normalizeDoi', () => {
  assert.equal(normalizeDoi('10.1234/example'), '10.1234/example');
  assert.equal(normalizeDoi('https://doi.org/10.1234/example'), '10.1234/example');
  assert.equal(normalizeDoi('http://doi.org/10.1234/example'), '10.1234/example');
  assert.equal(normalizeDoi('https://dx.doi.org/10.1234/example'), '10.1234/example');
  assert.equal(normalizeDoi(''), '');
});

test('isScholarlyMeta', () => {
  assert.equal(isScholarlyMeta({ title: 'Test', postType: 'article' }), false);
  assert.equal(isScholarlyMeta({ title: 'Test', postType: 'research-note' }), true);
  assert.equal(isScholarlyMeta({ title: 'Test', postType: 'experiment' }), true);
  assert.equal(isScholarlyMeta({ title: 'Test', postType: 'technical-note' }), true);
  assert.equal(isScholarlyMeta({ title: 'Test', doi: '10.1234/foo' }), true);
  assert.equal(isScholarlyMeta({ title: 'Test', pdfUrl: '/paper.pdf' }), true);
});

test('Non-article page returns null for JSON-LD and [] for citation meta', () => {
  const meta = { title: 'Home Page' };
  const context = {
    canonicalUrl: 'https://example.com/',
    imageUrl: 'https://example.com/img.png',
    defaultAuthor: 'Default Author',
    siteName: 'Test Site',
  };

  const jsonLd = buildArticleJsonLd(meta, context);
  assert.equal(jsonLd, null);

  const scholarMeta = buildScholarCitationMeta(meta, { siteUrl: 'https://example.com', defaultAuthor: 'Default Author' });
  assert.deepEqual(scholarMeta, []);
});

test('Standard blog post emits BlogPosting JSON-LD and no citation meta without authors', () => {
  const meta = { title: 'Blog Post', articleDate: '2026-01-01', postType: 'article' as const };
  const context = {
    canonicalUrl: 'https://example.com/post',
    imageUrl: 'https://example.com/img.png',
    defaultAuthor: 'Default Author',
    siteName: 'Test Site',
  };

  const jsonLd = buildArticleJsonLd(meta, context);
  assert.ok(jsonLd);
  assert.equal(jsonLd['@type'], 'BlogPosting');
  assert.equal(jsonLd['headline'], 'Blog Post');
  assert.deepEqual(jsonLd['author'], [{ '@type': 'Person', name: 'Default Author' }]);

  const scholarMeta = buildScholarCitationMeta(meta, { siteUrl: 'https://example.com', defaultAuthor: 'Default Author' });
  assert.deepEqual(scholarMeta, []);
});

test('Scholarly post emits ScholarlyArticle JSON-LD with full metadata', () => {
  const meta = {
    title: 'Research Note',
    postType: 'research-note' as const,
    articleDate: '2026-03-15T12:00:00Z',
    updatedDate: '2026-03-16T12:00:00Z',
    description: 'A scholarly experiment',
    tags: ['ai', 'crypto'],
    license: 'MIT',
    version: '1.0',
    doi: '10.5281/zenodo.123456',
    pdfUrl: '/paper.pdf',
    authors: [
      {
        name: 'Alice Smith',
        affiliation: 'University of Science',
        orcid: '0000-0002-1825-0097',
      },
    ],
  };

  const context = {
    canonicalUrl: 'https://example.com/research',
    imageUrl: 'https://example.com/img.png',
    defaultAuthor: 'Default Author',
    siteName: 'Test Site',
  };

  const jsonLd = buildArticleJsonLd(meta, context);
  assert.ok(jsonLd);
  assert.equal(jsonLd['@type'], 'ScholarlyArticle');
  assert.equal(jsonLd['headline'], 'Research Note');
  assert.equal(jsonLd['description'], 'A scholarly experiment');
  assert.equal(jsonLd['datePublished'], '2026-03-15T12:00:00Z');
  assert.equal(jsonLd['dateModified'], '2026-03-16T12:00:00Z');
  assert.deepEqual(jsonLd['keywords'], ['ai', 'crypto']);
  assert.equal(jsonLd['license'], 'MIT');
  assert.equal(jsonLd['version'], '1.0');
  assert.equal(jsonLd['identifier'], 'https://doi.org/10.5281/zenodo.123456');

  const authors = jsonLd['author'] as Array<Record<string, unknown>>;
  assert.equal(authors.length, 1);
  assert.equal(authors[0]['name'], 'Alice Smith');
  assert.deepEqual(authors[0]['affiliation'], { '@type': 'Organization', name: 'University of Science' });
  assert.equal(authors[0]['sameAs'], 'https://orcid.org/0000-0002-1825-0097');

  const scholarMeta = buildScholarCitationMeta(meta, { siteUrl: 'https://example.com', defaultAuthor: 'Default Author' });
  assert.deepEqual(scholarMeta, [
    { name: 'citation_title', content: 'Research Note' },
    { name: 'citation_author', content: 'Alice Smith' },
    { name: 'citation_publication_date', content: '2026/03/15' },
    { name: 'citation_pdf_url', content: 'https://example.com/paper.pdf' },
    { name: 'citation_doi', content: '10.5281/zenodo.123456' },
  ]);
});
