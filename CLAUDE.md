# MeterMaestro: notes for Claude

- Before any change, follow `.claude/skills/feature-delivery/SKILL.md`, the definition of done: code,
  tests, QA report, FEATURES.md and skills.
- For anything about maintenance bills (charges, numbering, interest, GST, layout, onboarding a society
  from its Excel or sample bill), use `.claude/skills/society-maintenance-billing/SKILL.md`. Billing
  is configuration-driven; never hard-code a society's rules.
- Layout:
  - `backend/`: Spring Boot 4, SQL Server.
  - `src/`: Next.js 16 portals (`/admin`, `/staff`, `/finance`, `/user`).
  - `tests/unit`: vitest.
  - `tests/e2e`: Playwright.
- Docs:
  - `docs/`: architecture, finance, migration, QA report.
  - `FEATURES.md`: plain-language feature guide.
