---
trigger: model_decision
description: "Apply when creating or modifying Astro layouts, Tailwind styles, React islands, responsive UI, or running browser visual verification."
---

# Antigravity Frontend & Browser Verification Rules

## Implementation Plan Gate
- For any multi-file UI change, new page, or interactive component, present an **Implementation Plan** (files to touch, visual design tokens, data dependencies) and wait for user approval before editing code.

## Visual & Design Constraints
- Maintain a clean, restrained academic aesthetic (high readability, clear visual hierarchy, Inter / Source Serif 4 / JetBrains Mono typography, subtle slate/navy accents).
- Avoid SaaS clichés (neon glows, heavy gradients, unnecessary scroll animations).
- Support Light Mode (default) and persistent Dark Mode without theme flash on reload.

## Mandatory Browser Subagent Verification
After `npm run build` succeeds on any UI or layout change, start the local preview server and verify with the Browser Subagent:
1. **Responsive check**: Inspect Desktop (`1440x900`) and Mobile (`390x844`) across affected routes for horizontal overflow, broken tables, or clipped navigation.
2. **Interactive check**: On `/publications`, test category tabs, keyword search, year/topic filter, `Selected Only` toggle, and `[BibTeX]` copy modal. On `/join`, test the EN / ZH-TW toggle.
3. **Runtime health**: Confirm zero browser console errors and zero HTTP 404 asset/link errors.
4. **Walkthrough report**: Summarize verified viewports, remaining `TODO` items, and any visual fixes made.

## Cross-tool Boundary
- Do NOT edit `CLAUDE.md` unless explicitly requested by the user.
