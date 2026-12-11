import type { BibEntry, FormattedBibEntry } from './types.ts';

/**
 * Normalizes a DOI string.
 */
export function normalizeDoi(doi?: string): { doi?: string; doiUrl?: string } {
  if (!doi) return {};
  let cleaned = doi.trim();
  cleaned = cleaned.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '');
  cleaned = cleaned.replace(/^doi:\s*/i, '');
  cleaned = cleaned.trim();
  if (!cleaned) return {};
  return {
    doi: cleaned,
    doiUrl: 'https://doi.org/' + cleaned,
  };
}

/**
 * Normalizes an arXiv ID or URL.
 */
export function normalizeArxiv(arxiv?: string): { arxiv?: string; arxivUrl?: string } {
  if (!arxiv) return {};
  let cleaned = arxiv.trim();
  cleaned = cleaned.replace(/^https?:\/\/arxiv\.org\/(abs|pdf)\//i, '');
  cleaned = cleaned.replace(/^arXiv:\s*/i, '');
  cleaned = cleaned.replace(/\.pdf$/i, '');
  cleaned = cleaned.trim();
  if (!cleaned) return {};
  return {
    arxiv: cleaned,
    arxivUrl: 'https://arxiv.org/abs/' + cleaned,
  };
}

/**
 * Formats a single author name into initials and last name (e.g. "F. M. Last").
 */
export function formatSingleAuthor(author: string): string {
  if (!author) return '';
  const trimmed = author.trim();
  if (!trimmed) return '';

  // If already single word or no spaces, return as-is
  if (!/\s/.test(trimmed)) {
    return trimmed;
  }

  // Check if "Last, First" format
  let firstParts: string[] = [];
  let lastParts: string[] = [];

  if (trimmed.includes(',')) {
    const parts = trimmed.split(',').map(p => p.trim());
    lastParts = parts[0].split(/\s+/);
    if (parts[1]) {
      firstParts = parts[1].split(/\s+/);
    }
  } else {
    const parts = trimmed.split(/\s+/);
    if (parts.length === 1) {
      return parts[0];
    }
    // Assume last part is last name, preceding are first/middle names
    lastParts = [parts[parts.length - 1]];
    firstParts = parts.slice(0, parts.length - 1);
  }

  const formattedInitials = firstParts.map(part => {
    const clean = part.replace(/\./g, '');
    if (!clean) return '';
    if (clean.length === 1) {
      return clean.toUpperCase() + '.';
    }
    // If it's a full name like "Vitalik", just take the first letter as initial: "V."
    return clean[0].toUpperCase() + '.';
  }).filter(Boolean);

  const lastNameStr = lastParts.join(' ');
  if (formattedInitials.length === 0) {
    return lastNameStr;
  }

  return `${formattedInitials.join(' ')} ${lastNameStr}`;
}

/**
 * Formats a list of authors.
 */
export function formatAuthors(authors: string[], options?: { maxAuthors?: number }): string {
  if (!authors || authors.length === 0) return '';

  let list = authors;
  let truncated = false;

  if (options?.maxAuthors && authors.length > options.maxAuthors) {
    list = authors.slice(0, options.maxAuthors);
    truncated = true;
  }

  const formatted = list.map(formatSingleAuthor);
  let result = formatted.join(', ');

  if (truncated) {
    result += ' et al.';
  }

  return result;
}

/**
 * Formats a bibliography entry into a structured FormattedBibEntry.
 */
export function formatBibEntry(entry: BibEntry): FormattedBibEntry {
  const authorsText = formatAuthors(entry.authors);
  const venue = entry.journal ?? entry.booktitle;

  let volumeIssuePages: string | undefined;
  const vol = entry.volume ? `vol. ${entry.volume}` : undefined;
  const num = entry.number ? `no. ${entry.number}` : undefined;
  const pgs = entry.pages ? `pp. ${entry.pages}` : undefined;

  const volNumParts = [vol, num].filter(Boolean);
  let volNumStr = volNumParts.join(', ');

  if (volNumStr && pgs) {
    volumeIssuePages = `${volNumStr}, ${pgs}`;
  } else if (volNumStr) {
    volumeIssuePages = volNumStr;
  } else if (pgs) {
    volumeIssuePages = pgs;
  }

  const { doi, doiUrl } = normalizeDoi(entry.doi);
  const { arxiv, arxivUrl } = normalizeArxiv(entry.arxiv);

  const result: FormattedBibEntry = {
    key: entry.key,
    authorsText,
    title: entry.title,
    year: entry.year,
  };

  if (venue) result.venue = venue;
  if (volumeIssuePages) result.volumeIssuePages = volumeIssuePages;
  if (entry.publisher) result.publisher = entry.publisher;
  if (entry.note) result.note = entry.note;
  if (doi) {
    result.doi = doi;
    result.doiUrl = doiUrl;
  }
  if (arxiv) {
    result.arxiv = arxiv;
    result.arxivUrl = arxivUrl;
  }
  if (entry.url) result.url = entry.url;

  return result;
}
