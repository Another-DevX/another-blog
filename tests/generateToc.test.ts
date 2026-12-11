import test from 'node:test';
import assert from 'node:assert/strict';
import { generateToc } from '../src/utils/generateToc.ts';
import type { MarkdownHeading } from 'astro';

const sampleHeadings: MarkdownHeading[] = [
	{ depth: 1, text: 'Title', slug: 'title' },
	{ depth: 2, text: 'Introduction', slug: 'introduction' },
	{ depth: 3, text: 'Background', slug: 'background' },
	{ depth: 4, text: 'Details', slug: 'details' },
	{ depth: 5, text: 'Subdetails', slug: 'subdetails' },
	{ depth: 6, text: 'Deep subdetails', slug: 'deep-subdetails' },
	{ depth: 2, text: 'Footnotes', slug: 'footnote-label' },
];

test('Default maxHeadingLevel = 4 includes h1..h4 and excludes h5..h6 and footnote-label', () => {
	const toc = generateToc(sampleHeadings);
	const slugs = extractSlugs(toc);
	assert.deepEqual(slugs, ['title', 'introduction', 'background', 'details']);
});

test('maxHeadingLevel = 6 includes h5 and h6 nested properly under parent headings', () => {
	const toc = generateToc(sampleHeadings, { maxHeadingLevel: 6, minHeadingLevel: 1 });
	const slugs = extractSlugs(toc);
	assert.deepEqual(slugs, ['title', 'introduction', 'background', 'details', 'subdetails', 'deep-subdetails']);
});

test('maxHeadingLevel = 2 includes only h1..h2', () => {
	const toc = generateToc(sampleHeadings, { maxHeadingLevel: 2, minHeadingLevel: 1 });
	const slugs = extractSlugs(toc);
	assert.deepEqual(slugs, ['title', 'introduction']);
});

test('footnote-label slug is filtered out', () => {
	const toc = generateToc(sampleHeadings, { maxHeadingLevel: 6 });
	const hasFootnote = JSON.stringify(toc).includes('footnote-label');
	assert.equal(hasFootnote, false);
});

test('Values above 6 are clamped to 6 without error', () => {
	const toc = generateToc(sampleHeadings, { maxHeadingLevel: 99, minHeadingLevel: 0 });
	const slugs = extractSlugs(toc);
	assert.deepEqual(slugs, ['title', 'introduction', 'background', 'details', 'subdetails', 'deep-subdetails']);
});

function extractSlugs(items: ReturnType<typeof generateToc>): string[] {
	const slugs: string[] = [];
	for (const item of items) {
		slugs.push(item.slug);
		if (item.children.length > 0) {
			slugs.push(...extractSlugs(item.children));
		}
	}
	return slugs;
}
