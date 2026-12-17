import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import yaml from 'js-yaml';
import { marked } from 'marked';

export interface SiteData {
  lab_name: string;
  lab_short: string;
  lab_name_zh: string;
  site_title: string;
  description: string;
  last_updated: string;
  og_image?: string;
  cv_pdf?: string;
  pi: {
    name: string;
    name_zh: string;
    title: string;
    title_zh: string;
    honorific: string;
    department: string;
    department_zh: string;
    university: string;
    university_zh: string;
    portrait: string;
    tagline: string;
    bio_short?: string;
    bio_paragraphs: string[];
  };
  contact: {
    email: string;
    phone: string;
    office: string;
    address: string;
    address_zh: string;
  };
  links: { label: string; url: string }[];
  metrics: { value: string; label: string; period: string }[];
}

export interface ResearchData {
  pillars: {
    id: string;
    tag: string;
    title: string;
    title_zh: string;
    /** One-sentence version for the homepage card; full summary lives on /research. */
    teaser?: string;
    summary: string;
    keywords: string[];
    representative_venues: string[];
    highlights: string[];
  }[];
  series_chain: {
    intro: string;
    steps: {
      step: number;
      problem: string;
      paper: string;
      venue: string;
      year: number;
      cite_key: string;
      summary: string;
    }[];
  };
}

export interface NewsItem {
  date: string;
  category: string;
  text: string;
}

export interface BookItem {
  type: 'Book' | 'Book Chapter';
  authors: string;
  title: string;
  book_title?: string;
  editors: string;
  publisher: string;
  pages?: string;
  isbn: string;
}

export interface PatentItem {
  title: string;
  title_zh?: string;
  inventors?: string;
  country: 'US' | 'Taiwan';
  number: string;
  year: number;
  date?: string;
  status: string;
}

export interface GrantItem {
  title: string;
  title_zh?: string;
  agency: string;
  grant_id: string;
  role: string;
  period: string;
  active?: boolean;
}

export interface PeopleData {
  pi: {
    name: string;
    name_zh: string;
    role: string;
    affiliation: string;
    email: string;
    phone: string;
    office: string;
    portrait: string;
    education: { degree: string; institution: string; period: string }[];
    career: { role: string; institution: string; period: string }[];
    external_roles: { role: string; organization: string; period: string }[];
  };
  current_members: {
    phd: { name: string; year?: string; topic?: string }[];
    ms: { name: string; year?: string; topic?: string }[];
    undergrad: { name: string; year?: string; topic?: string }[];
  };
  alumni_summary: string;
  alumni_summary_zh?: string;
  alumni_track_record: {
    title: string;
    title_zh: string;
    tagline: string;
    body: string;
    body_zh: string;
  };
  join_programs: {
    title: string;
    title_zh: string;
    body: string;
    body_zh: string;
  }[];
  alumni_highlights: {
    publication: string;
    placement: string;
    note?: string;
    note_zh?: string;
  }[];
  alumni_employers: string[];
  student_competitions: {
    year: number;
    award: string;
    organizer: string;
    role: string;
  }[];
}

export interface ServiceData {
  honors: { year: string; title: string; detail: string }[];
  editorial: { journal: string; role: string; period: string; note?: string }[];
  memberships: { role: string; detail: string }[];
  reviewer_summary?: string;
  reviewer_highlights?: string[];
  /** Years the recorded list covers, e.g. "2008–2024". */
  reviewer_records?: string;
  reviewer_records_through?: string;
  reviewer_note?: string;
  reviewer_note_zh?: string;
  reviewers: string[];
  courses: {
    code?: string;
    title: string;
    title_zh?: string;
    term?: string;
    term_zh?: string;
    level?: string;
    level_zh?: string;
  }[];
}

function readYaml<T>(filename: string): T {
  const filePath = resolve(process.cwd(), 'src', 'data', filename);
  const raw = readFileSync(filePath, 'utf-8');
  return yaml.load(raw) as T;
}

export function loadSiteData(): SiteData {
  return readYaml<SiteData>('site.yaml');
}

export function loadResearchData(): ResearchData {
  return readYaml<ResearchData>('research.yaml');
}

export function loadNews(): NewsItem[] {
  return readYaml<NewsItem[]>('news.yaml');
}

export function loadBooks(): BookItem[] {
  return readYaml<BookItem[]>('books.yaml');
}

export function loadPatents(): PatentItem[] {
  return readYaml<PatentItem[]>('patents.yaml');
}

export function loadGrants(): GrantItem[] {
  return readYaml<GrantItem[]>('grants.yaml');
}

export function loadPeople(): PeopleData {
  return readYaml<PeopleData>('people.yaml');
}

export function loadService(): ServiceData {
  return readYaml<ServiceData>('service.yaml');
}

export function loadJoinHtml(): { enHtml: string; zhHtml: string } {
  const enRaw = readFileSync(resolve(process.cwd(), 'src', 'data', 'join.md'), 'utf-8');
  const zhRaw = readFileSync(resolve(process.cwd(), 'src', 'data', 'join.zh-TW.md'), 'utf-8');
  return {
    enHtml: marked.parse(enRaw, { async: false }) as string,
    zhHtml: marked.parse(zhRaw, { async: false }) as string,
  };
}
