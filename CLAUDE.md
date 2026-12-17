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
- **Visual E2E checks**: If Playwright/Chrome MCP is not active, do not claim visual layout verification was performed; state clearly that build/type checks passed and UI layout awaits browser verification (e.g., via Antigravity or local preview).
