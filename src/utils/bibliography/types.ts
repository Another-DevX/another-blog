export type BibEntryType =
  | 'article'
  | 'inproceedings'
  | 'proceedings'
  | 'book'
  | 'inbook'
  | 'incollection'
  | 'phdthesis'
  | 'mastersthesis'
  | 'techreport'
  | 'unpublished'
  | 'misc'
  | (string & {});

export interface BibEntry {
  key: string;
  type: BibEntryType;
  title: string;
  authors: string[];
  year: string;
  journal?: string;
  booktitle?: string;
  volume?: string;
  number?: string;
  pages?: string;
  publisher?: string;
  doi?: string;
  arxiv?: string;
  url?: string;
  note?: string;
}

export interface CitationOccurrence {
  key: string;
  index: number;
  backlinkId: string;
}

export interface ResolvedBibEntry {
  key: string;
  index: number;
  entry: BibEntry;
  backlinkIds: string[];
}

export interface FormattedBibEntry {
  key: string;
  authorsText: string;
  title: string;
  venue?: string;
  volumeIssuePages?: string;
  publisher?: string;
  year: string;
  note?: string;
  doi?: string;
  doiUrl?: string;
  arxiv?: string;
  arxivUrl?: string;
  url?: string;
}
