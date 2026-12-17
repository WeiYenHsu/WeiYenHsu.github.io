import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface PublicationEntry {
  key: string;
  entryType: 'article' | 'inproceedings';
  category: 'Journal' | 'Conference';
  authors: string[];
  authorDisplay: string;
  title: string;
  venue: string;
  venueShort: string;
  year: number;
  month?: string;
  volume?: string;
  number?: string;
  pages?: string;
  address?: string;
  doi?: string;
  isbn?: string;
  selected: boolean;
  topics: string[];
  note?: string;
  nstcRecommended: boolean;
  nycuFeatured: boolean;
  /** Invited journal paper, listed but not counted as SCI/SSCI (bib `note` contains "Invited"). */
  invited: boolean;
  bibtex: string;
}

const STANDARD_EXPORT_FIELDS = [
  'author',
  'title',
  'journal',
  'booktitle',
  'year',
  'month',
  'volume',
  'number',
  'pages',
  'address',
  'doi',
  'isbn',
  'url',
] as const;

function cleanLatex(val: string): string {
  return val
    .replace(/\\&/g, '&')
    .replace(/--/g, '–')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildCanonicalBibtex(
  entryType: string,
  key: string,
  fields: Record<string, string>,
): string {
  const lines: string[] = [`@${entryType}{${key},`];
  for (const field of STANDARD_EXPORT_FIELDS) {
    const val = fields[field];
    if (val) {
      lines.push(`  ${field} = {${val}},`);
    }
  }
  if (lines.length > 1) {
    lines[lines.length - 1] = lines[lines.length - 1].replace(/,$/, '');
  }
  lines.push('}');
  return lines.join('\n');
}

function parseEntryBody(body: string): Record<string, string> {
  const fields: Record<string, string> = {};
  let i = 0;
  const len = body.length;

  while (i < len) {
    while (i < len && /[\s,]/.test(body[i])) i++;
    if (i >= len) break;

    const eqIdx = body.indexOf('=', i);
    if (eqIdx === -1) break;
    const fieldName = body.slice(i, eqIdx).trim().toLowerCase();
    i = eqIdx + 1;

    while (i < len && /\s/.test(body[i])) i++;
    if (i >= len) break;

    let value = '';
    if (body[i] === '{') {
      let depth = 0;
      const start = i + 1;
      while (i < len) {
        if (body[i] === '\\' && i + 1 < len) {
          i += 2;
          continue;
        }
        if (body[i] === '{') depth++;
        else if (body[i] === '}') {
          depth--;
          if (depth === 0) {
            value = body.slice(start, i);
            i++;
            break;
          }
        }
        i++;
      }
    } else if (body[i] === '"') {
      i++;
      const start = i;
      while (i < len) {
        if (body[i] === '\\' && i + 1 < len) {
          i += 2;
          continue;
        }
        if (body[i] === '"') {
          value = body.slice(start, i);
          i++;
          break;
        }
        i++;
      }
    } else {
      const start = i;
      while (i < len && body[i] !== ',') i++;
      value = body.slice(start, i);
    }

    if (fieldName) {
      fields[fieldName] = value.trim();
    }
  }

  return fields;
}

export function loadPublications(): PublicationEntry[] {
  const bibPath = resolve(process.cwd(), 'src', 'data', 'publications.bib');
  const raw = readFileSync(bibPath, 'utf-8');
  const entries: PublicationEntry[] = [];

  let i = 0;
  const len = raw.length;
  while (i < len) {
    const atIdx = raw.indexOf('@', i);
    if (atIdx === -1) break;

    // Skip comment lines starting with %
    const lineStart = raw.lastIndexOf('\n', atIdx) + 1;
    if (raw.slice(lineStart, atIdx).trim().startsWith('%')) {
      i = atIdx + 1;
      continue;
    }

    const braceIdx = raw.indexOf('{', atIdx);
    if (braceIdx === -1) break;
    const entryType = raw.slice(atIdx + 1, braceIdx).trim().toLowerCase();

    let depth = 0;
    let endIdx = braceIdx;
    while (endIdx < len) {
      const ch = raw[endIdx];
      if (ch === '\\' && endIdx + 1 < len) {
        endIdx += 2;
        continue;
      }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) break;
      }
      endIdx++;
    }

    const inner = raw.slice(braceIdx + 1, endIdx);
    i = endIdx + 1;

    if (entryType === 'comment' || entryType === 'preamble' || entryType === 'string') {
      continue;
    }

    const commaIdx = inner.indexOf(',');
    if (commaIdx === -1) continue;
    const key = inner.slice(0, commaIdx).trim();
    const fields = parseEntryBody(inner.slice(commaIdx + 1));

    const authorsRaw = fields.author ?? '';
    const authors = authorsRaw
      .split(/\s+and\s+/i)
      .map((a) => cleanLatex(a))
      .filter(Boolean);

    const venue = cleanLatex(fields.journal || fields.booktitle || '');
    const note = fields.note ? cleanLatex(fields.note) : undefined;
    const topics = (fields.topic ?? '')
      .split(/[,;]/)
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const normalizedType: 'article' | 'inproceedings' =
      entryType === 'inproceedings' ? 'inproceedings' : 'article';

    entries.push({
      key,
      entryType: normalizedType,
      category: normalizedType === 'article' ? 'Journal' : 'Conference',
      authors,
      authorDisplay: authors.join(', '),
      title: cleanLatex(fields.title ?? ''),
      venue,
      venueShort: cleanLatex(fields.venue_short || venue),
      year: Number.parseInt(fields.year ?? '0', 10),
      month: fields.month ? cleanLatex(fields.month) : undefined,
      volume: fields.volume ? cleanLatex(fields.volume) : undefined,
      number: fields.number ? cleanLatex(fields.number) : undefined,
      pages: fields.pages ? cleanLatex(fields.pages) : undefined,
      address: fields.address ? cleanLatex(fields.address) : undefined,
      doi: fields.doi ? fields.doi.trim() : undefined,
      isbn: fields.isbn ? cleanLatex(fields.isbn) : undefined,
      selected: (fields.selected ?? '').toLowerCase() === 'true',
      topics,
      note,
      nstcRecommended: Boolean(note && note.includes('NSTC Recommended')),
      nycuFeatured: Boolean(note && note.includes('NYCU')),
      invited: Boolean(note && /invited/i.test(note)),
      bibtex: buildCanonicalBibtex(normalizedType, key, fields),
    });
  }

  return entries;
}
