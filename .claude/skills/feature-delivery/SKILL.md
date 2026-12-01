---
name: feature-delivery
description: Definition of done for every change to MeterMaestro (code, unit tests, E2E, QA report, FEATURES.md, skills docs, security checks). Use before starting and before finishing any feature, fix or refactor in this repository.
---

# Feature delivery checklist

A change is done only when every applicable item below is true. Say in the final summary which items
were skipped and why.

## 1. Design

- [ ] **Configurable, not hard-coded.** Society-specific values go in settings or profile tables, not
      in code (see the `society-maintenance-billing` skill).
- [ ] **One home per feature.** Add the page to the right portal in `src/config/navigation.ts` and
      don't duplicate it in another portal. Money and billing pages belong under `/finance`; when a
      page moves, keep a redirect at the old address.
- [ ] **Business logic unchanged** unless the task asks for a change. Record behaviour changes in
      `docs/MIGRATION.md`.

## 1b. Performance (every new entity, list endpoint or heavy screen)

- [ ] **Index new foreign keys and `society_id`.** SQL Server does not index foreign keys and
      `ddl-auto=update` only creates indexes declared with `@Table(indexes = @Index(name = "idx_…"))`.
- [ ] **No repository call inside a loop over rows** (N+1). Load related rows for all ids in one
      query (`… where x.id in :ids`, chunked with `utils/Batches`); lazy relations are already
      batched by `hibernate.default_batch_fetch_size=64`. Add the endpoint to
      `QueryEfficiencyIntegrationTest` (statement count must not grow with the data).
- [ ] **Heavy frontend libraries load lazily** (charts via the `trend-chart` / `usage-chart` wrappers,
      PDF via `import()`); keep `/` and `/login` free of them.
- [ ] Judge speed on the production build (`npm run serve`), never on `npm run dev`.

## 2. Security (every new or changed endpoint)

- [ ] `@PreAuthorize` on the method:
  - office and config endpoints: `hasAnyRole('ADMIN','STAFF')`, `@perm.has('…')` (finance,
    module-gated) or `@perm.billing('…')` (maintenance billing, works with accounting off)
  - record endpoints: `@access.canViewBill / canViewUnit / canViewMeter / isSelfOrOffice` (see
    `security/AccessPolicy`)
- [ ] New tenant data implements `TenantOwned` with `@EntityListeners(TenantEntityListener.class)`
      and the `tenantFilter`. The listener stamps the society on insert and refuses another society's
      row on load or update; that refusal is answered 404.
- [ ] Ownership checks for member-owned records (posts, bookings): `SecurityUtils.requireOwnerOrOffice`.
- [ ] Bad input gives a 400 with a readable message, never a 500.
- [ ] Rerun the endpoint audit (each mapping and its guard) and add the new endpoint to
      `AccessControlIntegrationTest` for a resident (403), another society (404) and the role that
      should pass.

## 3. Tests

- [ ] **Backend unit tests** for pure logic (`src/test/java/.../service/billing/*Test` style).
- [ ] **Backend integration tests** over HTTP for flows and permissions (`integration/*IntegrationTest`,
      using `ApiTestSupport`).
- [ ] **Frontend unit tests** (`tests/unit/*.test.ts`, vitest) for helpers, navigation and permission
      rules.
- [ ] **E2E** (`tests/e2e/NN-*.spec.ts`, Playwright) for each user-visible flow, plus an axe check
      (`A11Y-*`) for new screens. Update existing specs when routes or labels change.
- [ ] Run them all on a **fresh database**:
  - backend: `mvn test`. If someone's running backend locks `backend/target`, run from a copy.
  - frontend: `npx tsc --noEmit`, `npx eslint src --max-warnings=0` and `npx vitest run`.
  - E2E: recreate the database, start the backend with `-Dspring-boot.run.profiles=demo`, run
    `npm run seed:demo`, build and start the frontend, then `npx playwright test --project=qa`.
- [ ] Fix failures in code, not by loosening tests. If a test is wrong, explain why it was wrong.

## 4. Documents

- [ ] `docs/QA-REPORT.md`: update the results table (counts per suite), the test matrix rows for new
      tests, and the defects found and fixed (ID, severity, where, symptom, fix).
- [ ] `FEATURES.md`: a short, plain-language entry for each feature (who, where, what). No jargon.
- [ ] `docs/FINANCE.md` / `docs/ARCHITECTURE.md` / `docs/MIGRATION.md`: new tables, columns,
      constraints, permissions, endpoints, changed defaults.
- [ ] Skills: update `.claude/skills/*` when the domain rules or the workflow change. These skills are
      the memory for the next change.
- [ ] No demo videos unless asked.

## 5. Operating rules on this machine

- Never kill processes you did not start (no `taskkill /IM java.exe`). Stop your own by task id or
  verified PID.
- Never run broad deletes. Use a separate QA database, never the user's `MeterMaestroDB`.
- Keep personal data (e-mails, names) out of external requests.
