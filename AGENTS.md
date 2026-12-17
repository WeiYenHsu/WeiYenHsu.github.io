# Project Rules: Academic Personal & Lab Website

## 1. Tech Stack & Runtime
- **Framework**: Astro (static output) + TypeScript + Tailwind CSS.
- **Interactivity**: Minimal React/Preact islands ONLY for `/publications` filtering/BibTeX modal and research visual comparison sliders. Keep all other pages zero-JS static HTML.
- **Environment**: Windows native (Node.js / PowerShell). Do not introduce Ruby, Docker, or Linux-only shell commands into scripts or build steps.
- **Deployment**: GitHub Pages via `.github/workflows/deploy.yml`.

## 2. Strict Data–Presentation Separation
All academic content MUST live exclusively inside `src/data/`. Never hardcode publications, patents, grants, team members, news, or bio text inside `.astro`, `.tsx`, or layout files.

- `src/data/site.yaml`: Lab identity, PI profile, office, email, academic links.
- `src/data/news.yaml`: Chronological announcements (`date`, `category`, `text`).
- `src/data/research.yaml`: Core research pillars and topic tag definitions.
- `src/data/publications.bib`: Single master BibTeX for all Journal and Conference papers.
  - Allowed custom fields: `selected`, `topic`, `venue_short`, `pdf`, `code`, `project`, `thumb`, `note`.
- `src/data/patents.yaml`: Invention patents (`title`, `country`, `number`, `year`, `status`).
- `src/data/grants.yaml`: Funded projects (`title`, `agency`, `grant_id`, `role`, `period`).
- `src/data/people.yaml`: PI career timeline, current PhD/MS students, alumni.
- `src/data/service.yaml`: Editorial roles, society memberships, honors/awards, courses.
- `src/data/join.md` & `src/data/join.zh-TW.md`: Recruiting guidelines (EN & ZH-TW).

**Scope Boundary**:
- When the user asks to update academic content (add papers, news, students, grants), modify ONLY files under `src/data/` and `public/assets/`. Do not refactor layouts, CSS, or components unless explicitly requested.

## 3. Zero-Fabrication Policy for Academic Records (CRITICAL)
Academic credibility is non-negotiable. NEVER invent, guess, autocomplete from memory, or extrapolate missing metadata.

- **Prohibited fabrications**: Author names or order, co-first / corresponding author markers, journal/conference names, volume/issue/page numbers, DOIs, URLs, acceptance dates, patent numbers, grant IDs, or award years.
- **Missing data protocol**: If a field is absent from `./raw_inputs/` or user-provided text, omit the optional field or insert a clear placeholder comment (`% TODO: verify DOI` in `.bib`, `# TODO: confirm grant_id` in `.yaml`) and list every missing item in your final response.
- **Preserve exact identifiers**: Never alter existing BibTeX citation keys, DOIs, or patent numbers unless explicitly instructed.
- **Academic tone**: Keep all English copy factual, restrained, and precise. Avoid vague hype words (e.g., "novel", "groundbreaking", "revolutionary", "significantly outperforms") unless verbatim from an official paper title.

## 4. Private Inputs & Sensitive Files
- `./raw_inputs/` contains raw CVs, private manuscripts, and unedited photos. Treat it as **read-only** and NEVER stage, commit, or copy raw CV files into `public/`.
- Only explicitly approved public assets (optimized portraits, teaser figures, public CV PDF) may be placed in `public/`.

## 5. Build Verification & Git Workflow
- **Mandatory build check**: Run `npm run build` after any code or `src/data/` change. Fix all TypeScript, Astro, and BibTeX parsing errors before reporting completion.
- **Data validation gate**: `npm run build` automatically runs `scripts/validate_data.py` via `prebuild`. Never bypass `prebuild` or weaken validator rules to silence an error; fix the underlying file in `src/data/` instead.
- **Schema sync**: If a new custom BibTeX field or YAML file is intentionally added, update `ALLOWED_BIBTEX_FIELDS` or schema rules in `scripts/validate_data.py` in the same commit.
- **Clean state for cross-agent handoff**: Check `git status` before starting a task. If unrelated uncommitted changes exist, ask the user before modifying overlapping files.
- **Commit policy**:
  - Use Conventional Commits: `content(data): ...`, `feat(ui): ...`, `fix(bib): ...`, `chore(deps): ...`.
  - Keep `src/data/` updates and UI/code changes in separate commits whenever possible.
  - Only run `git commit` when explicitly requested by the user (or after summarizing `git diff --stat`).
- **Forbidden Git actions**: NEVER run `git push`, `git push --force`, `git reset --hard`, or `git checkout -- .` without explicit confirmation in the current turn.
