export type AdmonitionType = 'tip' | 'note' | 'important' | 'caution' | 'warning';

export type PostType =
	| 'article'
	| 'research-note'
	| 'tutorial'
	| 'experiment'
	| 'technical-note';

export type PostStatus = 'draft' | 'exploratory' | 'completed';

export interface PostAuthor {
	name: string;
	affiliation?: string | undefined;
	orcid?: string | undefined;
	url?: string | undefined;
}

export interface ResourceLink {
	label: string;
	url: string;
}

export interface VersionEntry {
	version: string;
	date: string;
	notes?: string | undefined;
}

export interface ResearchResourcesData {
	pdf?: string | undefined;
	repo?: string | undefined;
	notebook?: string | undefined;
	dataset?: string | undefined;
	reproductionScripts?: string | undefined;
	supplementary?: string | undefined;
	externalRefs?: ResourceLink[] | undefined;
	license?: string | undefined;
	versionHistory?: VersionEntry[] | undefined;
}

export interface SiteConfig {
	author: string;
	email: string;
	github: string;
	date: {
		locale: string | string[] | undefined;
		options: Intl.DateTimeFormatOptions;
	};
	description: string;
	lang: string;
	linkedin: string;
	ogLocale: string;
	role: string;
	title: string;
}

export interface SiteMeta {
	articleDate?: string | undefined;
	updatedDate?: string | undefined;
	description?: string;
	ogImage?: string | undefined;
	ogImageAlt?: string | undefined;
	ogImageWidth?: number | undefined;
	ogImageHeight?: number | undefined;
	title: string;
	postType?: PostType | undefined;
	authors?: PostAuthor[] | undefined;
	tags?: string[] | undefined;
	pdfUrl?: string | undefined;
	doi?: string | undefined;
	license?: string | undefined;
	version?: string | undefined;
}
