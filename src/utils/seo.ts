import type { PostAuthor, SiteMeta } from '../types';

export interface JsonLdContext {
  canonicalUrl: string;
  imageUrl: string;
  defaultAuthor: string;
  siteName: string;
}

export interface ScholarMetaTag {
  name: string;
  content: string;
}

export interface ScholarMetaContext {
  siteUrl: string | URL;
  defaultAuthor: string;
}

export function normalizeOrcidUrl(orcid: string): string {
  if (!orcid) return '';
  if (orcid.startsWith('http://') || orcid.startsWith('https://')) {
    return orcid;
  }
  return `https://orcid.org/${orcid.replace(/^\/+/, '')}`;
}

export function normalizeDoi(doi: string): string {
  if (!doi) return '';
  return doi
    .replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '')
    .trim();
}

export function isScholarlyMeta(meta: SiteMeta): boolean {
  const scholarlyTypes: Array<NonNullable<SiteMeta['postType']>> = [
    'research-note',
    'experiment',
    'technical-note',
  ];
  if (meta.postType && scholarlyTypes.includes(meta.postType)) {
    return true;
  }
  if (Boolean(meta.doi) || Boolean(meta.pdfUrl)) {
    return true;
  }
  return false;
}

export function buildArticleJsonLd(
  meta: SiteMeta,
  context: JsonLdContext
): Record<string, unknown> | null {
  let schemaType: string | null = null;
  if (isScholarlyMeta(meta)) {
    schemaType = 'ScholarlyArticle';
  } else if (
    meta.postType === 'article' ||
    meta.postType === 'tutorial' ||
    Boolean(meta.articleDate)
  ) {
    schemaType = 'BlogPosting';
  } else {
    return null;
  }

  let authors: Array<Record<string, unknown>>;
  if (meta.authors && meta.authors.length > 0) {
    authors = meta.authors.map((author: PostAuthor) => ({
      '@type': 'Person',
      name: author.name,
      ...(author.affiliation
        ? { affiliation: { '@type': 'Organization', name: author.affiliation } }
        : {}),
      ...(author.orcid
        ? { sameAs: normalizeOrcidUrl(author.orcid) }
        : author.url
        ? { sameAs: author.url }
        : {}),
      ...(author.url ? { url: author.url } : {}),
    }));
  } else {
    authors = [{ '@type': 'Person', name: context.defaultAuthor }];
  }

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': schemaType,
    headline: meta.title,
    author: authors,
    mainEntityOfPage: { '@type': 'WebPage', '@id': context.canonicalUrl },
    image: context.imageUrl,
    isPartOf: { '@type': 'Blog', name: context.siteName },
  };

  if (meta.description) {
    jsonLd.description = meta.description;
  }
  if (meta.articleDate) {
    jsonLd.datePublished = meta.articleDate;
  }
  const dateModified = meta.updatedDate ?? meta.articleDate;
  if (dateModified) {
    jsonLd.dateModified = dateModified;
  }
  if (meta.tags && meta.tags.length > 0) {
    jsonLd.keywords = meta.tags;
  }
  if (meta.license) {
    jsonLd.license = meta.license;
  }
  if (meta.version) {
    jsonLd.version = meta.version;
  }
  if (meta.doi) {
    jsonLd.identifier = `https://doi.org/${normalizeDoi(meta.doi)}`;
  }

  return jsonLd;
}

export function buildScholarCitationMeta(
  meta: SiteMeta,
  context: ScholarMetaContext
): ScholarMetaTag[] {
  const shouldEmit =
    isScholarlyMeta(meta) || Boolean(meta.authors && meta.authors.length > 0);
  if (!shouldEmit) {
    return [];
  }

  const tags: ScholarMetaTag[] = [];

  if (meta.title) {
    tags.push({ name: 'citation_title', content: meta.title });
  }

  const authors =
    meta.authors && meta.authors.length > 0
      ? meta.authors.map((a) => a.name)
      : [context.defaultAuthor];

  for (const authorName of authors) {
    tags.push({ name: 'citation_author', content: authorName });
  }

  if (meta.articleDate) {
    const d = new Date(meta.articleDate);
    if (!isNaN(d.getTime())) {
      const year = d.getUTCFullYear();
      const month = String(d.getUTCMonth() + 1).padStart(2, '0');
      const day = String(d.getUTCDate()).padStart(2, '0');
      tags.push({
        name: 'citation_publication_date',
        content: `${year}/${month}/${day}`,
      });
    }
  }

  if (meta.pdfUrl) {
    try {
      const resolvedPdfUrl = new URL(meta.pdfUrl, context.siteUrl).href;
      tags.push({ name: 'citation_pdf_url', content: resolvedPdfUrl });
    } catch {
      // fallback if invalid URL
    }
  }

  if (meta.doi) {
    tags.push({ name: 'citation_doi', content: normalizeDoi(meta.doi) });
  }

  return tags;
}
