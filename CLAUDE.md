@AGENTS.md

# Claude Code–Specific Guidelines

## Primary Role in This Repo
In this multi-agent workspace, Claude Code is primarily used for:
1. Data ingestion and validation scripts (`scripts/`) converting raw CVs or Google Scholar exports into `src/data/`.
2. Bulk updates to `publications.bib`, `patents.yaml`, `grants.yaml`, and `service.yaml`.
3. Academic English / Traditional Chinese copyediting and structural TypeScript refactoring.

## Execution Rules
- **Dry-run before bulk overwrites**: Before overwriting `src/data/publications.bib` or any YAML file with more than 10 entries, output a concise summary of added, modified, and flagged (`TODO`) records for user confirmation.
- **BibTeX integrity**: When writing or editing `publications.bib`, preserve valid LaTeX escaping, verify unique citation keys, and confirm no duplicate titles exist across entries.
- **Cross-tool boundary**: Do NOT modify `.agents/rules/` unless the user explicitly asks to update Antigravity rules.
- **Visual E2E checks**: Verify layout in a real browser before claiming it: run `npm run build`, then the `academic-site-preview` launch config (`npm run preview`, port 4321, serves `dist/`) in the app's built-in browser, at desktop (1280) and mobile (375) widths. If no browser tool is available, do not claim visual verification; state that build checks passed and layout awaits browser verification.
- **Verify on the live site what the preview cannot show**: The built-in preview does not scroll to cross-page anchors (e.g., `/research#…`); confirm those, and any caching-sensitive change, on https://weiyenhsu.github.io/ after deploy (in Chrome).
