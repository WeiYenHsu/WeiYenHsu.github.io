import { useEffect, useMemo, useState } from 'preact/hooks';
import type { PublicationEntry } from '../lib/bibtex';
import type { BookItem, PatentItem } from '../lib/data';

interface Props {
  publications: PublicationEntry[];
  books: BookItem[];
  patents: PatentItem[];
}

type CategoryTab = 'All' | 'Journal' | 'Conference' | 'Books' | 'Patents';

const TOPIC_OPTIONS = [
  { id: 'all', label: 'All Topics' },
  { id: 'image-restoration', label: 'Image Restoration' },
  { id: 'visual-recognition', label: 'Visual Detection & Affective' },
  { id: 'bci-biomedical', label: 'BCI & Biomedical AI' },
] as const;

function HighlightAuthor({ author }: { author: string }) {
  if (author.trim().toLowerCase() === 'wei-yen hsu') {
    return (
      <strong class="font-bold" style={{ color: 'var(--color-heading)' }}>
        {author}
      </strong>
    );
  }
  return <span>{author}</span>;
}

export default function PublicationsExplorer({ publications, books, patents }: Props) {
  const [activeTab, setActiveTab] = useState<CategoryTab>('All');
  const [query, setQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedOnly, setSelectedOnly] = useState(false);
  const [nstcOnly, setNstcOnly] = useState(false);
  const [patentCountry, setPatentCountry] = useState<'all' | 'US' | 'Taiwan'>('all');
  const [activeBibtex, setActiveBibtex] = useState<PublicationEntry | null>(null);
  const [copied, setCopied] = useState(false);

  // Sync initial filters from URL query string (e.g. /publications?topic=image-restoration)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const topicParam = params.get('topic');
    const tabParam = params.get('tab');
    const selParam = params.get('selected');
    if (topicParam && TOPIC_OPTIONS.some((t) => t.id === topicParam)) {
      setSelectedTopic(topicParam);
    }
    if (
      tabParam &&
      (['All', 'Journal', 'Conference', 'Books', 'Patents'] as const).includes(
        tabParam as CategoryTab,
      )
    ) {
      setActiveTab(tabParam as CategoryTab);
    }
    if (selParam === 'true') {
      setSelectedOnly(true);
    }
  }, []);

  // Close BibTeX modal on Escape
  useEffect(() => {
    if (!activeBibtex) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveBibtex(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeBibtex]);

  const journalCount = useMemo(
    () => publications.filter((p) => p.category === 'Journal').length,
    [publications],
  );
  const conferenceCount = useMemo(
    () => publications.filter((p) => p.category === 'Conference').length,
    [publications],
  );

  const availableYears = useMemo(() => {
    const yrs = new Set<number>();
    if (activeTab === 'Patents') {
      patents.forEach((p) => yrs.add(p.year));
    } else {
      publications.forEach((p) => {
        if (activeTab === 'All' || activeTab === p.category) {
          yrs.add(p.year);
        }
      });
      if (activeTab === 'All') {
        patents.forEach((p) => yrs.add(p.year));
      }
    }
    return Array.from(yrs).sort((a, b) => b - a);
  }, [publications, patents, activeTab]);

  const qLower = query.trim().toLowerCase();

  const filteredPublications = useMemo(() => {
    if (activeTab === 'Books' || activeTab === 'Patents') return [];
    return publications.filter((item) => {
      if (activeTab !== 'All' && item.category !== activeTab) return false;
      if (selectedYear !== 'all' && String(item.year) !== selectedYear) return false;
      if (selectedTopic !== 'all' && !item.topics.includes(selectedTopic)) return false;
      if (selectedOnly && !item.selected) return false;
      if (nstcOnly && !item.nstcRecommended) return false;
      if (qLower) {
        const haystack = [
          item.title,
          item.authorDisplay,
          item.venue,
          item.venueShort,
          String(item.year),
          item.doi ?? '',
          item.note ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(qLower)) return false;
      }
      return true;
    });
  }, [publications, activeTab, selectedYear, selectedTopic, selectedOnly, nstcOnly, qLower]);

  const filteredBooks = useMemo(() => {
    if (activeTab !== 'Books' && activeTab !== 'All') return [];
    // Hide books on 'All' unless user specifically typed a query or didn't set paper-only filters
    if (activeTab === 'All' && (selectedYear !== 'all' || selectedTopic !== 'all' || selectedOnly || nstcOnly)) {
      return [];
    }
    return books.filter((b) => {
      if (!qLower) return true;
      return [b.title, b.book_title ?? '', b.authors, b.editors, b.publisher, b.isbn]
        .join(' ')
        .toLowerCase()
        .includes(qLower);
    });
  }, [books, activeTab, selectedYear, selectedTopic, selectedOnly, nstcOnly, qLower]);

  const filteredPatents = useMemo(() => {
    if (activeTab !== 'Patents' && activeTab !== 'All') return [];
    if (activeTab === 'All' && (selectedTopic !== 'all' || selectedOnly || nstcOnly)) {
      return [];
    }
    return patents.filter((p) => {
      if (selectedYear !== 'all' && String(p.year) !== selectedYear) return false;
      if (activeTab === 'Patents' && patentCountry !== 'all' && p.country !== patentCountry) {
        return false;
      }
      if (!qLower) return true;
      return [p.title, p.title_zh ?? '', p.inventors ?? '', p.number, p.country, String(p.year)]
        .join(' ')
        .toLowerCase()
        .includes(qLower);
    });
  }, [patents, activeTab, selectedYear, selectedTopic, selectedOnly, nstcOnly, patentCountry, qLower]);

  const hasActiveFilters =
    query.trim() !== '' ||
    selectedYear !== 'all' ||
    selectedTopic !== 'all' ||
    selectedOnly ||
    nstcOnly ||
    patentCountry !== 'all';

  function resetFilters() {
    setQuery('');
    setSelectedYear('all');
    setSelectedTopic('all');
    setSelectedOnly(false);
    setNstcOnly(false);
    setPatentCountry('all');
  }

  async function copyBibtex(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const tabs: { id: CategoryTab; label: string; count: number }[] = [
    { id: 'All', label: 'All', count: publications.length + books.length + patents.length },
    { id: 'Journal', label: 'Journal', count: journalCount },
    { id: 'Conference', label: 'Conference', count: conferenceCount },
    { id: 'Books', label: 'Books & Chapters', count: books.length },
    { id: 'Patents', label: 'Patents', count: patents.length },
  ];

  const isPaperTab = activeTab === 'All' || activeTab === 'Journal' || activeTab === 'Conference';

  return (
    <div class="space-y-8">
      {/* Category Tabs */}
      <div
        class="flex flex-wrap gap-2 pb-4 border-b"
        style={{ borderColor: 'var(--color-border)' }}
        role="tablist"
        aria-label="Publication categories"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveTab(tab.id);
                setSelectedYear('all');
              }}
              class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full text-sm font-bold cursor-pointer transition-colors"
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--color-primary)',
                      color: 'var(--color-on-primary)',
                      border: '1.5px solid var(--color-primary)',
                    }
                  : {
                      backgroundColor: 'var(--color-surface)',
                      color: 'var(--color-heading)',
                      border: '1.5px solid var(--color-border)',
                    }
              }
            >
              <span>{tab.label}</span>
              <span
                class="text-xs px-2 py-0.5 rounded-full font-semibold"
                style={
                  isActive
                    ? { backgroundColor: 'var(--color-accent)', color: 'var(--color-on-accent)' }
                    : { backgroundColor: 'var(--color-bg)', color: 'var(--color-text-muted)' }
                }
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter Controls */}
      <div
        class="academic-card space-y-4"
        style={{ backgroundColor: 'var(--color-surface)' }}
      >
        <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div class="md:col-span-6">
            <label
              for="pub-search"
              class="block text-sm font-bold mb-1.5"
              style={{ color: 'var(--color-heading)' }}
            >
              Search title, author, venue, or patent number
            </label>
            <input
              id="pub-search"
              type="search"
              value={query}
              onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
              placeholder="e.g., TPAMI, wavelet, super-resolution, EEG, I881783..."
              class="w-full rounded-lg px-3 py-2.5 text-sm"
              style={{
                backgroundColor: 'var(--color-bg)',
                color: 'var(--color-text)',
                border: '1.5px solid var(--color-input-border)',
              }}
            />
          </div>

          <div class="md:col-span-3">
            <label
              for="pub-year"
              class="block text-sm font-bold mb-1.5"
              style={{ color: 'var(--color-heading)' }}
            >
              Year
            </label>
            <select
              id="pub-year"
              value={selectedYear}
              onChange={(e) => setSelectedYear((e.target as HTMLSelectElement).value)}
              disabled={activeTab === 'Books'}
              class="w-full rounded-lg px-3 py-2.5 text-sm"
              style={{
                backgroundColor: 'var(--color-bg)',
                color: 'var(--color-text)',
                border: '1.5px solid var(--color-input-border)',
              }}
            >
              <option value="all">All Years</option>
              {availableYears.map((yr) => (
                <option key={yr} value={String(yr)}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <div class="md:col-span-3 flex items-center justify-start md:justify-end">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                class="btn-pill btn-pill-outline text-sm w-full md:w-auto"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Topic & Quick Toggles for Papers */}
        {isPaperTab && (
          <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
            <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by research topic">
              {TOPIC_OPTIONS.map((topic) => {
                const active = selectedTopic === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedTopic(topic.id)}
                    class="min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--color-accent)',
                            color: 'var(--color-on-accent)',
                            border: '1px solid var(--color-accent)',
                          }
                        : {
                            backgroundColor: 'var(--color-bg)',
                            color: 'var(--color-text)',
                            border: '1px solid var(--color-border)',
                          }
                    }
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>

            <div class="flex flex-wrap items-center gap-4">
              <label class="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer min-h-[38px]" style={{ color: 'var(--color-heading)' }}>
                <input
                  type="checkbox"
                  checked={selectedOnly}
                  onChange={(e) => setSelectedOnly((e.target as HTMLInputElement).checked)}
                  class="w-4 h-4 accent-[#8A6A1F]"
                />
                <span>Selected Only</span>
              </label>

              <label class="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer min-h-[38px]" style={{ color: 'var(--color-heading)' }}>
                <input
                  type="checkbox"
                  checked={nstcOnly}
                  onChange={(e) => setNstcOnly((e.target as HTMLInputElement).checked)}
                  class="w-4 h-4 accent-[#8A6A1F]"
                />
                <span>NSTC Recommended (國科會推薦)</span>
              </label>
            </div>
          </div>
        )}

        {/* Country filter for Patents */}
        {activeTab === 'Patents' && (
          <div class="flex flex-wrap items-center gap-2 pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
            <span class="text-xs font-bold mr-1" style={{ color: 'var(--color-text-muted)' }}>
              Jurisdiction:
            </span>
            {(['all', 'US', 'Taiwan'] as const).map((c) => {
              const active = patentCountry === c;
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPatentCountry(c)}
                  class="min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--color-accent)',
                          color: 'var(--color-on-accent)',
                          border: '1px solid var(--color-accent)',
                        }
                      : {
                          backgroundColor: 'var(--color-bg)',
                          color: 'var(--color-text)',
                          border: '1px solid var(--color-border)',
                        }
                  }
                >
                  {c === 'all' ? 'All (25)' : c === 'US' ? 'U.S. Patents (6)' : 'Taiwan Patents (19)'}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Results Count Summary */}
      <p class="text-sm font-semibold" style={{ color: 'var(--color-text-muted)' }}>
        Showing{' '}
        {isPaperTab && `${filteredPublications.length} paper${filteredPublications.length === 1 ? '' : 's'}`}
        {activeTab === 'All' &&
          filteredBooks.length > 0 &&
          `, ${filteredBooks.length} book/chapter${filteredBooks.length === 1 ? '' : 's'}`}
        {activeTab === 'All' &&
          filteredPatents.length > 0 &&
          `, ${filteredPatents.length} patent${filteredPatents.length === 1 ? '' : 's'}`}
        {activeTab === 'Books' && `${filteredBooks.length} book / book chapter${filteredBooks.length === 1 ? '' : 's'}`}
        {activeTab === 'Patents' && `${filteredPatents.length} invention patent${filteredPatents.length === 1 ? '' : 's'}`}
      </p>

      {/* Journal & Conference List */}
      {isPaperTab && filteredPublications.length > 0 && (
        <section aria-label="Papers list" class="space-y-4">
          {filteredPublications.map((pub) => (
            <article key={pub.key} class="academic-card academic-card-interactive">
              <div class="flex flex-wrap items-center gap-2 mb-2">
                <span
                  class="text-xs font-bold px-2.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--color-primary)',
                    color: 'var(--color-on-primary)',
                  }}
                >
                  {pub.venueShort} ({pub.year})
                </span>
                <span
                  class="text-xs font-semibold px-2.5 py-0.5 rounded-full border"
                  style={{
                    borderColor: 'var(--color-border)',
                    color: 'var(--color-text-muted)',
                  }}
                >
                  {pub.category}
                </span>
                {pub.selected && (
                  <span class="badge-status badge-warning">Selected</span>
                )}
                {pub.nstcRecommended && (
                  <span class="badge-status badge-info">NSTC Recommended (國科會推薦)</span>
                )}
                {pub.nycuFeatured && (
                  <span class="badge-status badge-success">NYCU Featured Paper</span>
                )}
                {pub.invited && (
                  <span
                    class="badge-status"
                    style={{ border: '1px solid var(--color-border)', color: 'var(--color-text-muted)' }}
                  >
                    Invited Paper (not SCI/SSCI)
                  </span>
                )}
              </div>

              <h3 class="text-base sm:text-lg font-bold mb-1.5" style={{ color: 'var(--color-heading)' }}>
                {pub.title}
              </h3>

              <p class="text-sm mb-1.5" style={{ color: 'var(--color-text)' }}>
                {pub.authors.map((a, idx) => (
                  <span key={`${pub.key}-a-${idx}`}>
                    {idx > 0 && ', '}
                    <HighlightAuthor author={a} />
                  </span>
                ))}
              </p>

              <p class="text-sm mb-3" style={{ color: 'var(--color-text-muted)' }}>
                <span class="font-medium">{pub.venue}</span>
                {pub.volume && `, vol. ${pub.volume}`}
                {pub.number && `, no. ${pub.number}`}
                {pub.pages && `, pp. ${pub.pages}`}
                {pub.address && `, ${pub.address}`}
                {pub.month ? `, ${pub.month} ${pub.year}` : `, ${pub.year}`}
                {(() => {
                  // NSTC / NYCU / Invited notes already appear as badges; show only the rest (e.g. article number).
                  const extra = (pub.note ?? '')
                    .split(';')
                    .map((part) => part.trim())
                    .filter((part) => part && !/^NSTC|NYCU|invited/i.test(part))
                    .join('; ');
                  return extra ? ` (${extra})` : '';
                })()}.
              </p>

              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCopied(false);
                    setActiveBibtex(pub);
                  }}
                  class="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition-colors"
                  style={{
                    borderColor: 'var(--color-border)',
                    backgroundColor: 'var(--color-bg)',
                    color: 'var(--color-heading)',
                  }}
                >
                  <span class="font-mono-code">[BibTeX]</span>
                </button>

                {pub.doi && (
                  <a
                    href={`https://doi.org/${pub.doi}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full text-xs font-bold border no-underline"
                    style={{
                      borderColor: 'var(--color-border)',
                      backgroundColor: 'var(--color-bg)',
                      color: 'var(--color-link)',
                    }}
                  >
                    <span class="font-mono-code">DOI: {pub.doi}</span>
                  </a>
                )}
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Books & Chapters */}
      {(activeTab === 'Books' || (activeTab === 'All' && filteredBooks.length > 0)) && (
        <section aria-label="Books and Book Chapters" class="space-y-4">
          {activeTab === 'All' && (
            <h2 class="text-xl font-bold pt-4" style={{ color: 'var(--color-heading)' }}>
              Books &amp; Book Chapters
            </h2>
          )}
          <div class="grid grid-cols-1 gap-4">
            {filteredBooks.map((book, idx) => (
              <article key={`book-${idx}`} class="academic-card">
                <div class="flex flex-wrap items-center gap-2 mb-2">
                  <span class="badge-status badge-info">{book.type}</span>
                  <span class="text-xs font-mono-code" style={{ color: 'var(--color-text-muted)' }}>
                    ISBN: {book.isbn}
                  </span>
                </div>
                <h3 class="text-base font-bold mb-1" style={{ color: 'var(--color-heading)' }}>
                  {book.title}
                </h3>
                <p class="text-sm mb-1" style={{ color: 'var(--color-text)' }}>
                  {book.authors}
                </p>
                <p class="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  {book.book_title ? `In: ${book.book_title}. ` : ''}
                  Edited by {book.editors}, {book.publisher}
                  {book.pages ? `, pp. ${book.pages}` : ''}.
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Patents */}
      {(activeTab === 'Patents' || (activeTab === 'All' && filteredPatents.length > 0)) && (
        <section aria-label="Invention Patents" class="space-y-4">
          {activeTab === 'All' && (
            <h2 class="text-xl font-bold pt-4" style={{ color: 'var(--color-heading)' }}>
              Invention Patents (25)
            </h2>
          )}
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPatents.map((patent) => (
              <article key={patent.number} class="academic-card">
                <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div class="flex items-center gap-2">
                    <span
                      class="text-xs font-bold px-2.5 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          patent.country === 'US' ? 'var(--color-primary)' : 'var(--color-accent)',
                        color:
                          patent.country === 'US'
                            ? 'var(--color-on-primary)'
                            : 'var(--color-on-accent)',
                      }}
                    >
                      {patent.country === 'US' ? 'U.S. Patent' : 'Taiwan Patent'}
                    </span>
                    <span class="badge-status badge-success">{patent.status}</span>
                  </div>
                  <span class="text-xs font-bold" style={{ color: 'var(--color-text-muted)' }}>
                    {patent.date ?? patent.year}
                  </span>
                </div>
                <h3 class="text-base font-bold mb-1" style={{ color: 'var(--color-heading)' }}>
                  {patent.title}
                </h3>
                {patent.title_zh && (
                  <p class="text-sm mb-1" style={{ color: 'var(--color-text-muted)' }}>
                    {patent.title_zh}
                  </p>
                )}
                {patent.inventors && (
                  <p class="text-sm mb-1.5" style={{ color: 'var(--color-text)' }}>
                    Inventors: {patent.inventors}
                  </p>
                )}
                <p class="text-xs font-mono-code" style={{ color: 'var(--color-text-muted)' }}>
                  No. {patent.number}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Empty State */}
      {filteredPublications.length === 0 &&
        filteredBooks.length === 0 &&
        filteredPatents.length === 0 && (
          <div class="academic-card text-center py-10">
            <p class="font-bold text-base mb-2" style={{ color: 'var(--color-heading)' }}>
              No matching records found
            </p>
            <p class="text-sm mb-4" style={{ color: 'var(--color-text-muted)' }}>
              Try clearing some filters or searching with a broader keyword.
            </p>
            <button type="button" onClick={resetFilters} class="btn-pill btn-pill-outline text-sm">
              Reset All Filters
            </button>
          </div>
        )}

      {/* BibTeX Copy Modal */}
      {activeBibtex && (
        <div
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(11, 20, 38, 0.72)' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="bibtex-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveBibtex(null);
          }}
        >
          <div
            class="w-full max-w-2xl rounded-xl border p-6 space-y-4"
            style={{
              backgroundColor: 'var(--color-bg)',
              borderColor: 'var(--color-border)',
            }}
          >
            <div class="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="bibtex-modal-title"
                  class="text-lg font-bold"
                  style={{ color: 'var(--color-heading)' }}
                >
                  BibTeX Citation
                </h3>
                <p class="text-xs mt-1" style={{ color: 'var(--color-text-muted)' }}>
                  {activeBibtex.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveBibtex(null)}
                aria-label="Close BibTeX dialog"
                class="min-w-[40px] min-h-[40px] rounded-full border font-bold text-sm cursor-pointer"
                style={{
                  borderColor: 'var(--color-border)',
                  backgroundColor: 'var(--color-surface)',
                  color: 'var(--color-heading)',
                }}
              >
                Close
              </button>
            </div>

            <pre
              class="font-mono-code text-xs sm:text-sm p-4 rounded-lg border overflow-x-auto leading-relaxed"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border)',
                color: 'var(--color-text)',
              }}
            >
              <code>{activeBibtex.bibtex}</code>
            </pre>

            <div class="flex items-center justify-between gap-3">
              {copied ? (
                <span class="badge-status badge-success">Copied to clipboard</span>
              ) : (
                <span class="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                  Press Esc or click outside to close
                </span>
              )}
              <button
                type="button"
                onClick={() => copyBibtex(activeBibtex.bibtex)}
                class="btn-pill btn-pill-accent text-sm"
              >
                {copied ? 'Copied' : 'Copy BibTeX'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
