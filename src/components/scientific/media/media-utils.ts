import type { ImageMetadata } from 'astro';

export type MediaWidth = 'prose' | 'wide' | 'full';
export type TableAlign = 'left' | 'center' | 'right';

export interface ResolvedImageAsset {
	url: string;
	width?: number | undefined;
	height?: number | undefined;
}

/**
 * Resolves either a URL string or an Astro ImageMetadata object into a normalized asset descriptor.
 */
export function resolveImageAsset(
	input?: string | ImageMetadata | undefined
): ResolvedImageAsset | undefined {
	if (!input) return undefined;
	if (typeof input === 'string') {
		const trimmed = input.trim();
		return trimmed ? { url: trimmed } : undefined;
	}
	if (typeof input === 'object' && 'src' in input && typeof input.src === 'string') {
		return {
			url: input.src,
			width: input.width,
			height: input.height,
		};
	}
	return undefined;
}

/**
 * Maps semantic scientific width tokens to global breakout classes defined in src/styles/global.css.
 */
export function getWidthClass(width: MediaWidth = 'prose'): string {
	switch (width) {
		case 'wide':
			return 'scientific-wide';
		case 'full':
			return 'scientific-full';
		case 'prose':
		default:
			return '';
	}
}

/**
 * Formats a SubFigure label (e.g., "a" or "(a)") into canonical parenthesized form "(a)".
 */
export function formatSubFigureLabel(label?: string | undefined): string | undefined {
	if (!label) return undefined;
	const trimmed = label.trim().replace(/^\(+|\)+$/g, '');
	return trimmed ? `(${trimmed})` : undefined;
}

/**
 * Builds data-align-N attributes for zero-JS column alignment in ScientificTable.
 */
export function buildAlignAttributes(align?: TableAlign[] | undefined): Record<string, TableAlign> {
	const attrs: Record<string, TableAlign> = {};
	if (!align || align.length === 0) return attrs;
	for (let i = 0; i < Math.min(align.length, 12); i++) {
		const value = align[i];
		if (value === 'left' || value === 'center' || value === 'right') {
			attrs[`data-align-${i + 1}`] = value;
		}
	}
	return attrs;
}

/**
 * Determines whether a URL points to an external HTTP(S) resource.
 */
export function isExternalUrl(url?: string | undefined): boolean {
	if (!url) return false;
	return /^https?:\/\//i.test(url.trim());
}
