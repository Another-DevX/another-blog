import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it } from 'node:test';

import {
	buildAlignAttributes,
	formatSubFigureLabel,
	getWidthClass,
	isExternalUrl,
	resolveImageAsset,
} from '../src/components/scientific/media/media-utils.ts';

const WORKTREE_ROOT = resolve(import.meta.dirname, '..');

describe('media-utils', () => {
	it('resolveImageAsset handles strings, ImageMetadata objects, and empty values', () => {
		assert.equal(resolveImageAsset(undefined), undefined);
		assert.equal(resolveImageAsset('   '), undefined);
		assert.deepEqual(resolveImageAsset('/images/plot.svg'), { url: '/images/plot.svg' });
		assert.deepEqual(
			resolveImageAsset({
				src: '/_astro/fig.png',
				width: 1200,
				height: 800,
				format: 'png',
			}),
			{ url: '/_astro/fig.png', width: 1200, height: 800 }
		);
	});

	it('getWidthClass maps prose, wide, and full to expected breakout classes', () => {
		assert.equal(getWidthClass(), '');
		assert.equal(getWidthClass('prose'), '');
		assert.equal(getWidthClass('wide'), 'scientific-wide');
		assert.equal(getWidthClass('full'), 'scientific-full');
	});

	it('formatSubFigureLabel normalizes raw and parenthesized labels', () => {
		assert.equal(formatSubFigureLabel(undefined), undefined);
		assert.equal(formatSubFigureLabel(''), undefined);
		assert.equal(formatSubFigureLabel('a'), '(a)');
		assert.equal(formatSubFigureLabel('(b)'), '(b)');
		assert.equal(formatSubFigureLabel('  c  '), '(c)');
	});

	it('buildAlignAttributes maps column alignments up to 12 columns', () => {
		assert.deepEqual(buildAlignAttributes(undefined), {});
		assert.deepEqual(buildAlignAttributes([]), {});
		assert.deepEqual(buildAlignAttributes(['left', 'center', 'right']), {
			'data-align-1': 'left',
			'data-align-2': 'center',
			'data-align-3': 'right',
		});
	});

	it('isExternalUrl distinguishes external HTTP(S) URLs from local paths', () => {
		assert.equal(isExternalUrl('https://arxiv.org/abs/2501.00001'), true);
		assert.equal(isExternalUrl('http://example.org/data.csv'), true);
		assert.equal(isExternalUrl('/papers/local.pdf'), false);
		assert.equal(isExternalUrl('#section-1'), false);
		assert.equal(isExternalUrl(undefined), false);
	});
});

describe('Track B Astro component contracts', () => {
	const readComponent = (relPath: string) => readFileSync(resolve(WORKTREE_ROOT, relPath), 'utf8');

	it('Figure.astro never uses .md_image or CSS invert filters and includes native dialog lightbox', () => {
		const src = readComponent('src/components/scientific/media/Figure.astro');
		assert.equal(src.includes('md_image'), false, 'Figure.astro must never apply .md_image');
		assert.equal(src.includes('invert('), false, 'Figure.astro must never apply CSS invert()');
		assert.ok(src.includes('sci-figure-img-light'), 'Missing .sci-figure-img-light');
		assert.ok(src.includes('sci-figure-img-dark'), 'Missing .sci-figure-img-dark');
		assert.ok(src.includes('dialog'), 'Missing native <dialog> lightbox');
		assert.ok(src.includes('prefers-reduced-motion'), 'Missing prefers-reduced-motion support');
		assert.ok(src.includes('slot name="caption"'), 'Missing math-enabled caption slot');
	});

	it('SubFigure.astro never uses .md_image or CSS invert filters and supports light/dark & caption slot', () => {
		const src = readComponent('src/components/scientific/media/SubFigure.astro');
		assert.equal(src.includes('md_image'), false, 'SubFigure.astro must never apply .md_image');
		assert.equal(src.includes('invert('), false, 'SubFigure.astro must never apply CSS invert()');
		assert.ok(src.includes('sci-figure-img-light'), 'Missing .sci-figure-img-light');
		assert.ok(src.includes('sci-figure-img-dark'), 'Missing .sci-figure-img-dark');
		assert.ok(src.includes('data-sci-zoom-trigger'), 'Missing zoom trigger attribute');
		assert.ok(src.includes('slot name="caption"'), 'Missing math-enabled caption slot');
	});

	it('ScientificTable.astro uses .sci-table, .sci-table-wrap, tabular-nums, and caption slot', () => {
		const src = readComponent('src/components/scientific/media/ScientificTable.astro');
		assert.ok(src.includes('sci-table'), 'Missing .sci-table');
		assert.ok(src.includes('sci-table-wrap'), 'Missing .sci-table-wrap');
		assert.ok(src.includes('tabular-nums'), 'Missing tabular-nums styling');
		assert.ok(src.includes('slot name="caption"'), 'Missing math-enabled caption slot');
		assert.ok(src.includes('data-align-1'), 'Missing column alignment support');
	});

	it('ResearchResources.astro implements external link safety and collapsible versionHistory', () => {
		const src = readComponent('src/components/scientific/resources/ResearchResources.astro');
		assert.ok(src.includes('ResearchResourcesData'), 'Missing ResearchResourcesData type');
		assert.ok(src.includes('noopener noreferrer'), 'Missing rel="noopener noreferrer"');
		assert.ok(src.includes('<details'), 'Missing collapsible <details> for versionHistory');
		assert.ok(src.includes('versionHistory'), 'Missing versionHistory support');
		assert.ok(src.includes('compact'), 'Missing compact prop');
	});
});
