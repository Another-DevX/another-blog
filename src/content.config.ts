import { glob } from 'astro/loaders';
import { defineCollection, z } from 'astro:content';

function removeDupsAndLowerCase(array: string[]) {
	return [...new Set(array.map((str) => str.toLowerCase()))];
}

const baseSchema = z.object({
	title: z.string().max(160),
});

const authorSchema = z.object({
	name: z.string(),
	affiliation: z.string().optional(),
	orcid: z.string().optional(),
	url: z.string().url().optional(),
});

const resourceLinkSchema = z.object({
	label: z.string(),
	url: z.string(),
});

const versionEntrySchema = z.object({
	version: z.string(),
	date: z.string(),
	notes: z.string().optional(),
});

const resourcesSchema = z.object({
	pdf: z.string().optional(),
	repo: z.string().url().optional(),
	notebook: z.string().optional(),
	dataset: z.string().optional(),
	reproductionScripts: z.string().optional(),
	supplementary: z.string().optional(),
	externalRefs: z.array(resourceLinkSchema).optional(),
	license: z.string().optional(),
	versionHistory: z.array(versionEntrySchema).optional(),
});

const post = defineCollection({
	// Load Markdown and MDX files in the `src/content/post/` directory.
	loader: glob({ base: './src/content/post', pattern: '**/*.{md,mdx}' }),
	schema: ({ image }) =>
		baseSchema.extend({
			description: z.string(),
			coverImage: z
				.object({
					alt: z.string(),
					src: image(),
					srcLight: image().optional(),
				})
				.optional(),
			draft: z.boolean().default(false),
			ogImage: z.string().optional(),
			tags: z.array(z.string()).default([]).transform(removeDupsAndLowerCase),
			sortOrder: z.number().int().optional(),
			publishDate: z
				.string()
				.or(z.date())
				.transform((val) => new Date(val)),
			updatedDate: z
				.string()
				.optional()
				.transform((str) => (str ? new Date(str) : undefined)),
			// Optional scientific publication metadata (strictly backward compatible)
			postType: z
				.enum(['article', 'research-note', 'tutorial', 'experiment', 'technical-note'])
				.optional(),
			status: z.enum(['draft', 'exploratory', 'completed']).optional(),
			authors: z.array(authorSchema).optional(),
			version: z.string().optional(),
			peerReviewed: z.union([z.boolean(), z.string()]).optional(),
			license: z.string().optional(),
			doi: z.string().optional(),
			bibliography: z.string().optional(),
			mathMacros: z.record(z.string(), z.string()).optional(),
			tocMaxDepth: z.number().int().min(2).max(6).optional(),
			resources: resourcesSchema.optional(),
		}),
});

export const collections = { post };
