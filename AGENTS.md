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
- `src/data/join.md` & `src/data/join.zh-TW.md`: Recruiting guidelines. Only `join.zh-TW.md` is shown (the Join page is Chinese-only); `join.md` is kept but not rendered.

**Scope Boundary**:
- When the user asks to update academic content (add papers, news, students, grants), modify ONLY files under `src/data/` and `public/assets/`. Do not refactor layouts, CSS, or components unless explicitly requested.

## 3. Zero-Fabrication Policy for Academic Records (CRITICAL)
Academic credibility is non-negotiable. NEVER invent, guess, autocomplete from memory, or extrapolate missing metadata.

- **Prohibited fabrications**: Author names or order, co-first / corresponding author markers, journal/conference names, volume/issue/page numbers, DOIs, URLs, acceptance dates, patent numbers, grant IDs, or award years.
- **Missing data protocol**: If a field is absent from `./raw_inputs/` or user-provided text, omit the optional field or insert a clear placeholder comment (`% TODO: verify DOI` in `.bib`, `# TODO: confirm grant_id` in `.yaml`) and list every missing item in your final response.
- **Preserve exact identifiers**: Never alter existing BibTeX citation keys, DOIs, or patent numbers unless explicitly instructed.
- **Academic tone**: Keep all English copy factual, restrained, and precise. Avoid vague hype words (e.g., "novel", "groundbreaking", "revolutionary", "significantly outperforms") unless verbatim from an official paper title.

## 3a. Content Policies (confirmed by Prof. Hsu, 2026-12-17)
- **Source of truth for numbers**: Career counts (SCI/SSCI papers, theses supervised, patents, grants, reviewer journals) come from the private my-agent repo, `000_Agent/knowledge/research-facts.md`. Keep `src/data/`, the CV generator (`my-agent/400_Project/academic-cv/build_cv.py`), and that file consistent; when they disagree, ask instead of picking one.
- **SCI/SSCI count excludes invited papers**: a bib `note` containing "Invited" is listed with an "Invited Paper (not SCI/SSCI)" badge and is not counted.
- **Lower bounds, not guesses**: When records are incomplete, state a lower bound and the record years (e.g., reviewer service "more than 45 international journals", list labeled "records through 2024"). Raise the number only when new records are added.
- **No student names** anywhere on the public site (alumni, track records, examples). Alumni examples are anonymous: program · journal → employer.
- **Recruiting (`/join`)**: Traditional Chinese only, for students admitted to NYCU College of Artificial Intelligence. Recruit Ph.D. students, M.S. students (一般碩), and industry-program M.S. students (產碩生); no undergraduate projects. Do not state funding amounts, partner companies, GPU resources, quotas, or timelines (students ask the college office or at the interview). Keep the English notice that international students are generally not accepted, including self-funded applicants.
- **Naming**: Chinese college name is 「智慧科學暨綠能學院」; English is "College of Artificial Intelligence". Lab name: 「視覺與智慧學習實驗室（VILL）」. Do not "correct" official names without an official source.
- **Wording**: No hype or salary language (e.g., "high-paying"); describe outcomes factually (positions, companies).
- **Duplication**: Full research text lives on `/research`; the homepage shows one-sentence pillar teasers (`teaser` in `research.yaml`) and links.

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
- **Public CV PDF**: `public/assets/files/Wei-Yen_Hsu_CV.pdf` is generated from `my-agent/400_Project/academic-cv/build_cv.py` (python-docx via `uv`, then `xelatex` twice); regenerate it there and copy the PDF here, never edit it by hand.
- **Line endings**: The repo uses `core.autocrlf=true`; scripted edits must preserve each file's existing CRLF/LF endings.
- **Deploy check**: Pushing to `main` deploys publicly. After a push, wait for the run (`gh run list --limit 1`, `gh run watch <id> --exit-status`), then fetch the live page with a cache-busting query (`?v=N`) to confirm the change.
- **Forbidden Git actions**: NEVER run `git push`, `git push --force`, `git reset --hard`, or `git checkout -- .` without explicit confirmation in the current turn.
