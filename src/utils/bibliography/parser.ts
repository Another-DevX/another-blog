import type { BibEntry, BibEntryType } from './types.ts';
import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * Cleans LaTeX formatting, accents, and control sequences from a string.
 */
export function cleanLatex(input: string): string {
  if (!input) return '';

  let s = input;

  // Handle LaTeX accents:
  // e.g. \"a, \"{a}, \'{e}, \'{1e}, \`o, \^{u}, \~n, \c{c}, \v{s}, \H{o}, \u{a}, \={a}, \.{z}, \r{a}, \o, \O, \l, \L, \ae, \AE, \oe, \OE, \ss
  // We can map common patterns or use regex replacements for accent commands.
  
  // Replace braced accents like \"{a} -> a equivalent or just strip the command wrapper, 
  // standard bibtex clean often converts or strips command syntax. Let's do robust replacements:
  
  // \. {c} or similar
  s = s.replace(/\\(['`^~"vHuc=.\r]|c|v|H|u|=|~|\.)\s*\{([a-zA-Z])\}/g, '$2');
  s = s.replace(/\\(['`^~"vHuc=.\r]|c|v|H|u|=|~|\.)([a-zA-Z])/g, '$2');
  s = s.replace(/\\(['`^~"vHuc=.\r])\s*\{([a-zA-Z])\}/g, '$2');

  // Specific special characters / ligatures
  s = s
    .replace(/\\ss\b/g, 'ß')
    .replace(/\\ae\b/g, 'æ')
    .replace(/\\AE\b/g, 'Æ')
    .replace(/\\oe\b/g, 'œ')
    .replace(/\\OE\b/g, 'Œ')
    .replace(/\\o\b/g, 'ø')
    .replace(/\\O\b/g, 'Ø')
    .replace(/\\l\b/g, 'ł')
    .replace(/\\L\b/g, 'Ł');

  // Escaped characters
  s = s
    .replace(/\\&/g, '&')
    .replace(/\\%/g, '%')
    .replace(/\\_/g, '_')
    .replace(/\\\$/g, '$')
    .replace(/\\#/g, '#')
    .replace(/---/g, '—')
    .replace(/--/g, '–')
    .replace(/~/g, ' ');

  // Strip remaining grouping braces { and } (preserving inner text, e.g. {{ZK-SNARK}} -> ZK-SNARK)
  // We may need to loop or carefully strip outer/inner braces.
  // A simple approach while preserving content:
  let prev;
  do {
    prev = s;
    s = s.replace(/\{([^}]*)\}/g, '$1');
  } while (s !== prev);

  // Collapse whitespace and trim
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

/**
 * Splits raw author string on top-level 'and' (case-insensitive, bounded by whitespace, ignoring 'and' inside {...}).
 */
export function splitBibtexAuthors(raw: string): string[] {
  if (!raw) return [];

  const authors: string[] = [];
  let current = '';
  let braceDepth = 0;
  let i = 0;
  const lower = raw.toLowerCase();

  while (i < raw.length) {
    const char = raw[i];
    if (char === '{') {
      braceDepth++;
      current += char;
      i++;
    } else if (char === '}' && braceDepth > 0) {
      braceDepth--;
      current += char;
      i++;
    } else if (braceDepth === 0 && (lower.startsWith(' and ', i) || lower.startsWith('\nand\n', i) || lower.startsWith('\tand\t', i) || lower.startsWith(' and\t', i) || lower.startsWith('\tand ', i) || lower.startsWith(' and\n', i) || lower.startsWith('\nand ', i))) {
      // Check word boundary for 'and'
      // Let's check more precisely using regex or substring check:
      // Actually let's test if we match /\s+and\s+/i at position i
      const sub = raw.slice(i);
      const match = sub.match(/^(\s+and\s+)/i);
      if (match) {
        if (current.trim()) {
          authors.push(cleanLatex(current));
          current = '';
        }
        i += match[0].length;
        continue;
      }
      current += char;
      i++;
    } else {
      // Check start of string 'and ' or end of string ' and'
      if (braceDepth === 0 && i === 0 && lower.startsWith('and ')) {
        // unlikely at start, but handle
      }
      current += char;
      i++;
    }
  }

  if (current.trim()) {
    authors.push(cleanLatex(current));
  }

  return authors.filter(Boolean);
}

/**
 * Robust BibTeX parser.
 */
export function parseBibTeX(content: string): Map<string, BibEntry> {
  const entries = new Map<string, BibEntry>();
  const macros = new Map<string, string>([
    ['jan', 'January'],
    ['feb', 'February'],
    ['mar', 'March'],
    ['apr', 'April'],
    ['may', 'May'],
    ['jun', 'June'],
    ['jul', 'July'],
    ['aug', 'August'],
    ['sep', 'September'],
    ['oct', 'October'],
    ['nov', 'November'],
    ['dec', 'December'],
  ]);

  let i = 0;
  const len = content.length;

  while (i < len) {
    // Skip whitespace and comments outside entries
    const char = content[i];
    if (/\s/.test(char)) {
      i++;
      continue;
    }
    if (char === '%') {
      // Skip line comment
      while (i < len && content[i] !== '\n' && content[i] !== '\r') {
        i++;
      }
      continue;
    }
    if (char === '@') {
      i++;
      // Parse entry type
      let typeStart = i;
      while (i < len && /[a-zA-Z]/.test(content[i])) {
        i++;
      }
      const entryType = content.slice(typeStart, i).toLowerCase();

      // Skip whitespace
      while (i < len && /\s/.test(content[i])) i++;

      if (i >= len) break;

      const openDelim = content[i];
      if (openDelim !== '{' && openDelim !== '(') {
        i++;
        continue;
      }
      i++; // consume { or (
      const closeDelim = openDelim === '{' ? '}' : ')';

      if (entryType === 'comment' || entryType === 'preamble') {
        // Skip until matching closing delimiter
        let depth = 1;
        while (i < len && depth > 0) {
          if (content[i] === openDelim) depth++;
          else if (content[i] === closeDelim) depth--;
          i++;
        }
        continue;
      }

      if (entryType === 'string') {
        // Parse @string{name = value} or @string(name = "value")
        let body = '';
        let depth = 1;
        const bodyStart = i;
        while (i < len && depth > 0) {
          if (content[i] === openDelim) depth++;
          else if (content[i] === closeDelim) depth--;
          if (depth > 0) i++;
        }
        body = content.slice(bodyStart, i);
        if (i < len) i++;
        parseStringMacro(body, macros);
        continue;
      }

      // Regular entry
      // Parse key
      while (i < len && /\s/.test(content[i])) i++;
      let keyStart = i;
      while (i < len && content[i] !== ',' && content[i] !== closeDelim && !/\s/.test(content[i])) {
        i++;
      }
      let key = content.slice(keyStart, i).trim();

      // Skip until comma or fields
      while (i < len && content[i] !== closeDelim) {
        if (content[i] === ',') {
          i++;
          break;
        }
        i++;
      }

      // Parse fields
      const rawFields: Record<string, string> = {};
      let depth = 1; // we are inside the entry container (which started with openDelim)
      // Wait, depth for the outer entry container:
      // Actually, let's scan fields until the top-level closeDelim.
      // Since nested braces can occur inside field values, tracking brace depth of the entry is important.
      
      let fieldStart = i;
      // Let's implement a robust field scanner
      let currentField = '';
      let entryDepth = 1; // for { ... } or ( ... )
      
      // Let's re-scan from current position up to matching closeDelim
      let scanIdx = i;
      let entryContentStart = scanIdx;
      let entryDepthCount = 1;
      
      while (scanIdx < len) {
        const c = content[scanIdx];
        if (c === openDelim || c === '{') {
          entryDepthCount++;
        } else if (c === closeDelim || c === '}') {
          entryDepthCount--;
          if (entryDepthCount === 0) {
            break;
          }
        }
        scanIdx++;
      }

      const entryBody = content.slice(entryContentStart, scanIdx);
      i = scanIdx + 1; // move past closing delim

      // Now parse entryBody for fields: name = value, name = "..." # ...
      parseFields(entryBody, rawFields, macros);

      if (!key) {
        key = `entry_${Math.random().toString(36).slice(2, 8)}`;
      }

      const title = cleanLatex(rawFields['title'] || '');
      const authorRaw = rawFields['author'] || rawFields['editor'] || '';
      const authors = splitBibtexAuthors(authorRaw);
      let year = cleanLatex(rawFields['year'] || '');
      if (!year && rawFields['date']) {
        const dateMatch = rawFields['date'].match(/\b(19|20)\d{2}\b/);
        if (dateMatch) year = dateMatch[0];
      }

      const journal = cleanLatex(rawFields['journal'] || rawFields['journaltitle'] || '');
      const booktitle = cleanLatex(rawFields['booktitle'] || '');
      const volume = cleanLatex(rawFields['volume'] || '');
      const number = cleanLatex(rawFields['number'] || rawFields['issue'] || '');
      const pages = cleanLatex(rawFields['pages'] || '');
      const publisher = cleanLatex(rawFields['publisher'] || '');
      let doi = cleanLatex(rawFields['doi'] || '');
      let url = cleanLatex(rawFields['url'] || '');
      let arxiv = cleanLatex(rawFields['arxiv'] || rawFields['eprint'] || '');
      const note = cleanLatex(rawFields['note'] || '');
      const archivePrefix = cleanLatex(rawFields['archiveprefix'] || rawFields['archive-prefix'] || '').toLowerCase();

      // Arxiv extraction logic
      if (!arxiv) {
        if (archivePrefix === 'arxiv' && rawFields['eprint']) {
          arxiv = cleanLatex(rawFields['eprint']);
        } else if (rawFields['eprint']) {
          const ep = cleanLatex(rawFields['eprint']);
          if (/^\d{4}\.\d{4,5}(v\d+)?$/.test(ep) || /^[a-z-]+(\.[A-Z]{2})?\/\d{7}$/.test(ep)) {
            arxiv = ep;
          }
        }
      }
      if (!arxiv && url) {
        const arxivMatch = url.match(/arxiv\.org\/(abs|pdf)\/([a-zA-Z-]+\/\d{7}|\d{4}\.\d{4,5}(v\d+)?)/i);
        if (arxivMatch) {
          arxiv = arxivMatch[2];
        }
      }
      if (arxiv) {
        arxiv = arxiv.replace(/^arXiv:\s*/i, '').trim();
      }

      const entry: BibEntry = {
        key,
        type: entryType as BibEntryType,
        title,
        authors,
        year,
      };

      if (journal) entry.journal = journal;
      if (booktitle) entry.booktitle = booktitle;
      if (volume) entry.volume = volume;
      if (number) entry.number = number;
      if (pages) entry.pages = pages;
      if (publisher) entry.publisher = publisher;
      if (doi) entry.doi = doi;
      if (arxiv) entry.arxiv = arxiv;
      if (url) entry.url = url;
      if (note) entry.note = note;

      entries.set(key, entry);
    } else {
      i++;
    }
  }

  return entries;
}

function parseStringMacro(body: string, macros: Map<string, string>) {
  const eqIdx = body.indexOf('=');
  if (eqIdx === -1) return;
  const name = body.slice(0, eqIdx).trim().toLowerCase();
  let valRaw = body.slice(eqIdx + 1).trim();
  if (valRaw.startsWith('"') && valRaw.endsWith('"')) {
    valRaw = valRaw.slice(1, -1).trim();
  } else if (valRaw.startsWith('{') && valRaw.endsWith('}')) {
    valRaw = valRaw.slice(1, -1).trim();
  }
  macros.set(name, valRaw);
}

function parseFields(body: string, fields: Record<string, string>, macros: Map<string, string>) {
  // Split body by comma, respecting braces and quotes
  let i = 0;
  const len = body.length;

  while (i < len) {
    while (i < len && (/\s/.test(body[i]) || body[i] === ',')) i++;
    if (i >= len) break;

    // Field name
    let nameStart = i;
    while (i < len && body[i] !== '=' && !/\s/.test(body[i]) && body[i] !== ',') {
      i++;
    }
    const fieldName = body.slice(nameStart, i).toLowerCase().trim();

    while (i < len && /\s/.test(body[i])) i++;
    if (i < len && body[i] === '=') {
      i++;
    }
    while (i < len && /\s/.test(body[i])) i++;

    // Value can be delimited by {} or "" or be a bare token/number, potentially concatenated with #
    let valStart = i;
    let valueTokens: string[] = [];
    let currentValToken = '';
    
    let inQuotes = false;
    let braceDepth = 0;

    while (i < len) {
      const c = body[i];
      if (c === '"' && braceDepth === 0) {
        inQuotes = !inQuotes;
        currentValToken += c;
        i++;
      } else if (c === '{' && !inQuotes) {
        braceDepth++;
        currentValToken += c;
        i++;
      } else if (c === '}' && !inQuotes && braceDepth > 0) {
        braceDepth--;
        currentValToken += c;
        i++;
      } else if (c === ',' && !inQuotes && braceDepth === 0) {
        // end of field
        break;
      } else if (c === '#' && !inQuotes && braceDepth === 0) {
        valueTokens.push(currentValToken.trim());
        currentValToken = '';
        i++;
        while (i < len && /\s/.test(body[i])) i++;
      } else {
        currentValToken += c;
        i++;
      }
    }
    if (currentValToken.trim()) {
      valueTokens.push(currentValToken.trim());
    }

    const evaluatedValue = valueTokens
      .map(tok => evaluateValue(tok, macros))
      .join('');

    if (fieldName) {
      fields[fieldName] = evaluatedValue;
    }
  }
}

function evaluateValue(token: string, macros: Map<string, string>): string {
  if (!token) return '';
  let t = token.trim();
  // If quoted: "..."
  if (t.startsWith('"') && t.endsWith('"')) {
    t = t.slice(1, -1).trim();
  } else if (t.startsWith('{') && t.endsWith('}')) {
    t = t.slice(1, -1).trim();
  }
  const lower = t.toLowerCase();
  if (macros.has(lower)) {
    return macros.get(lower)!;
  }
  return t;
}

/**
 * Parses CSL JSON bibliography content.
 */
export function parseCslJson(content: string): Map<string, BibEntry> {
  const entries = new Map<string, BibEntry>();
  let data: any;
  try {
    data = JSON.parse(content);
  } catch (e) {
    return entries;
  }

  let items: any[] = [];
  if (Array.isArray(data)) {
    items = data;
  } else if (data && typeof data === 'object') {
    if (Array.isArray(data.items)) items = data.items;
    else if (Array.isArray(data.references)) items = data.references;
    else items = [data];
  }

  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const key = String(item.id || item.key || `item_${Math.random().toString(36).slice(2, 8)}`);
    const rawType = String(item.type || 'misc').toLowerCase();
    
    let type: BibEntryType = 'misc';
    if (rawType === 'article-journal' || rawType === 'article') type = 'article';
    else if (rawType === 'paper-conference' || rawType === 'inproceedings') type = 'inproceedings';
    else if (rawType === 'chapter' || rawType === 'incollection') type = 'incollection';
    else if (rawType === 'book') type = 'book';
    else if (rawType === 'phdthesis' || rawType === 'thesis') type = 'phdthesis';
    else if (rawType === 'techreport') type = 'techreport';
    else type = rawType;

    const title = cleanLatex(String(item.title || ''));

    const authors: string[] = [];
    const authorField = item.author || item.editor || [];
    if (Array.isArray(authorField)) {
      for (const a of authorField) {
        if (!a) continue;
        if (typeof a === 'string') {
          authors.push(cleanLatex(a));
        } else if (a.literal) {
          authors.push(cleanLatex(String(a.literal)));
        } else {
          const given = a.given ? String(a.given) : '';
          const family = a.family ? String(a.family) : '';
          if (family && given) authors.push(cleanLatex(`${given} ${family}`));
          else if (family) authors.push(cleanLatex(family));
          else if (given) authors.push(cleanLatex(given));
        }
      }
    }

    let year = '';
    if (item.issued) {
      if (Array.isArray(item.issued['date-parts']) && item.issued['date-parts'][0]?.[0]) {
        year = String(item.issued['date-parts'][0][0]);
      } else if (typeof item.issued.literal === 'string') {
        const m = item.issued.literal.match(/\b(19|20)\d{2}\b/);
        if (m) year = m[0];
        else year = item.issued.literal;
      }
    }
    if (!year && item.year) year = String(item.year);

    const containerTitle = cleanLatex(String(item['container-title'] || item.journal || ''));
    const journal = (type === 'article') ? containerTitle : undefined;
    const booktitle = (type === 'inproceedings' || type === 'incollection') ? containerTitle : (!journal ? containerTitle : undefined);

    const volume = item.volume ? String(item.volume) : undefined;
    const number = item.issue ? String(item.issue) : (item.number ? String(item.number) : undefined);
    const pages = item.page ? String(item.page) : (item.pages ? String(item.pages) : undefined);
    const publisher = item.publisher ? cleanLatex(String(item.publisher)) : undefined;
    const doi = item.DOI ? cleanLatex(String(item.DOI)) : (item.doi ? cleanLatex(String(item.doi)) : undefined);
    const url = item.URL ? cleanLatex(String(item.URL)) : (item.url ? cleanLatex(String(item.url)) : undefined);
    const note = item.note ? cleanLatex(String(item.note)) : undefined;

    let arxiv = item.arxiv ? cleanLatex(String(item.arxiv)) : undefined;
    if (!arxiv && url) {
      const am = url.match(/arxiv\.org\/(abs|pdf)\/([a-zA-Z-]+\/\d{7}|\d{4}\.\d{4,5}(v\d+)?)/i);
      if (am) arxiv = am[2];
    }
    if (!arxiv && note) {
      const nm = note.match(/arXiv:\s*([0-9]{4}\.[0-9]{4,5}(?:v\d+)?)/i);
      if (nm) arxiv = nm[1];
    }
    if (arxiv) {
      arxiv = arxiv.replace(/^arXiv:\s*/i, '').trim();
    }

    const entry: BibEntry = {
      key,
      type,
      title,
      authors,
      year: cleanLatex(year),
    };

    if (journal) entry.journal = journal;
    if (booktitle) entry.booktitle = booktitle;
    if (volume) entry.volume = volume;
    if (number) entry.number = number;
    if (pages) entry.pages = pages;
    if (publisher) entry.publisher = publisher;
    if (doi) entry.doi = doi;
    if (arxiv) entry.arxiv = arxiv;
    if (url) entry.url = url;
    if (note) entry.note = note;

    entries.set(key, entry);
  }

  return entries;
}

/**
 * Parses bibliography content based on format ('bib' or 'json').
 */
export function parseBibliography(content: string, format: 'bib' | 'json'): Map<string, BibEntry> {
  if (format === 'json') {
    return parseCslJson(content);
  }
  return parseBibTeX(content);
}

/**
 * Resolves bibliography file path checking candidates in order.
 */
export function resolveBibliographyPath(filePath: string, baseDir?: string): string {
  const searched: string[] = [];

  // 1. filePath directly if path.isAbsolute(filePath)
  if (path.isAbsolute(filePath)) {
    searched.push(filePath);
    if (fs.existsSync(filePath)) return filePath;
  }

  // 2. path.resolve(baseDir, filePath) if baseDir is provided
  if (baseDir) {
    const p = path.resolve(baseDir, filePath);
    searched.push(p);
    if (fs.existsSync(p)) return p;
  }

  // 3. path.resolve(process.cwd(), 'src/data/bibliography', filePath)
  const p3 = path.resolve(process.cwd(), 'src/data/bibliography', filePath);
  searched.push(p3);
  if (fs.existsSync(p3)) return p3;

  // 4. path.resolve(process.cwd(), filePath)
  const p4 = path.resolve(process.cwd(), filePath);
  searched.push(p4);
  if (fs.existsSync(p4)) return p4;

  throw new Error(`Bibliography file not found: '${filePath}'. Searched locations:\n${searched.map(s => ` - ${s}`).join('\n')}`);
}

/**
 * Loads and parses a bibliography file.
 */
export function loadBibliography(filePath: string, baseDir?: string): Map<string, BibEntry> {
  const resolved = resolveBibliographyPath(filePath, baseDir);
  const content = fs.readFileSync(resolved, 'utf-8');
  const ext = path.extname(resolved).toLowerCase();
  
  let format: 'bib' | 'json' = 'bib';
  if (ext === '.json') {
    format = 'json';
  } else {
    const trimmed = content.trim();
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      format = 'json';
    }
  }

  return parseBibliography(content, format);
}
