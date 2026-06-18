# Bizconnekt Critical Patterns — the single source of truth

This catalogue enumerates every cross-repo invariant and critical area, and maps each to
**how it is enforced** — so consistency depends on tooling, not on whether the author
(agent or human) remembered to read `CLAUDE.md`.

Every repo's `CLAUDE.md` should link here. Legend for the **Enforced by** column:

- 🟢 **machine** — a lint rule or CI gate fails the build automatically.
- 🟡 **partial** — enforced in some repos / some cases only.
- 🔴 **convention** — documented but relies on author + reviewer (candidate for backend#2363).

> Status as of the governance audit (epic backend#2355). Update this table as sub-issues land.

---

## 1. Financial precision (money never touches IEEE-754)

| Invariant | app | admin | backend | ai | Enforced by |
| --- | --- | --- | --- | --- | --- |
| No `parseFloat()` on money | 🟢¹ | 🟢¹ | 🟢 | 🟢 | `decimal-safety` selector (this package) |
| No `Number(<moneyField>)` | 🟢 | 🟢 | 🟢 | – | `decimal-safety` selector |
| No `+=` on money fields | 🟢 | 🟢 | 🟢 | – | `decimal-safety` selector |
| Use the repo's decimal helper | 🟢 | 🟢 | 🟢 | 🟡 | `toDecimal` / `toDecimalSafe` / `handleDecimal` / `decimal.js` |
| Double-entry balances to zero | – | – | 🔴 | – | `BaseTransactionProcessor.validateTransactionBalance` (runtime) |

¹ frontends allow the display-only escape `parseFloat(x.toFixed(n))`.

## 2. Multi-tenant isolation

| Invariant | app | admin | backend | ai | Enforced by |
| --- | --- | --- | --- | --- | --- |
| No `buId` / `businessUnitId` from URL | 🟢 | 🟢 | – | – | `tenant-context` selector |
| No `tenantId` from URL | – | 🟢 | – | – | `tenant-context` selector (admin) |
| `businessUnitId` derived from session/Redux | 🔴 | 🔴 | 🔴 | – | convention + code review |
| Tool calls run AS the user (no `issystemrole`) | – | – | 🟢 | 🟢 | runtime header denylist + backend guard + unit test |
| Guard stack on every controller endpoint | – | – | 🔴 | 🔴 | convention + review (candidate gate) |

## 3. Soft delete & lifecycle

| Invariant | backend | Enforced by |
| --- | --- | --- |
| No hard-delete (`deleteOne/deleteMany/findByIdAndDelete/findOneAndDelete`) | 🟢 | `soft-delete` selector |
| Status set only via `approvalWorkflowHandler()` | 🔴 | convention |
| No hardcoded status strings (`'Approved'`…) | 🟢 | `status-enum` selector |
| Version check before every update | 🔴 | convention + review |

## 4. Type safety

| Invariant | app/admin | backend | ai | Enforced by |
| --- | --- | --- | --- | --- |
| TypeScript only, strict mode | 🟢 | 🟢 | 🟢 | `tsc --noEmit` in CI |
| No `req: any` / `session?: any` | – | 🟢 | – | backend type-safety selector |
| `?? 0` not `\|\| 0` on counts | 🟢 | – | – | frontend type-safety selector |
| Literal status codes for response checks | 🟢 | – | – | frontend type-safety selector |
| No `@ts-ignore` without justification | 🔴 | 🔴 | 🔴 | convention + review |

## 5. Constants & naming

| Invariant | Repos | Enforced by |
| --- | --- | --- |
| No raw `PER_*` permission strings | app, admin | `permission-key-literal` selector |
| `@AutoIdField()` fields end in `AutoId` | backend | `auto-id-naming` selector |
| No hardcoded URLs / entity names / status | all | 🔴 convention (candidate: backend#2363) |
| `DocumentType` enum over string literals | all | 🔴 convention (candidate: backend#2363) |

## 6. API response hygiene

| Invariant | app | Enforced by |
| --- | --- | --- |
| `safeJson()` over bare `await x.json()` | 🟡 warn | `no-restricted-properties` (flip to error in app#3079) |

## 7. Share surface (one unified `Share` collection)

| Invariant | app | backend | Enforced by |
| --- | --- | --- | --- |
| One `<ShareButton/>`, no parallel share CTAs | 🟢 | – | `share-surface-review.yml` |
| No new share collections / legacy writes | – | 🟢 | `share-surface-review.yml` (REQUEST_CHANGES) |

## 8. External channels (SDK + MCP)

| Invariant | backend | Enforced by |
| --- | --- | --- |
| MCP exposes READ-only tools (AI never writes directly) | 🟢 | `mcp-write-guard.yml` + `scripts/mcp-write-guard.ts` |
| `sdk/openapi.json` never hand-edited / never stale | 🟢 | `openapi-drift.yml` |
| No breaking spec changes | 🟢 | `openapi-contract.yml` (oasdiff) |
| Walker is OpenAPI source of truth (no `@ApiProperty`) | 🔴 | convention (Rule 13) + review |

## 9. AI gateway (bizconnekt-ai)

| Invariant | Enforced by |
| --- | --- |
| WRITE tools never executed — proposal pattern only | 🟢 runtime (`AgentService` returns `WRITE_PROPOSAL`) |
| WRITE proposal validated against backend DTO, fail-closed | 🟢 runtime (`validateProposalWithRetry`) |
| Credential/header denylist stripped on outbound calls | 🟢 runtime + unit test (`backend-call-headers.spec.ts`) |
| Tool registry derived, `allowed-tools.generated.json` never hand-edited | 🟢 `tool-registry-drift.yml` (+ proposed lint guard, ai#80) |
| Internal-secret guard on every endpoint | 🟢 runtime (`InternalAuthGuard`) |

## 10. Process gates (cross-repo)

| Invariant | Status | Tracked by |
| --- | --- | --- |
| Lint runs as a hard gate in every repo | 🟡 (ai had none) | ai#80 |
| husky + lint-staged in every repo | 🟡 (backend/ai missing) | ai#80, backend#2357 |
| commitlint (`Closes #N` + conventional) | 🔴 none | backend#2358 |
| Copilot review is a REQUIRED check | 🔴 convention | backend#2359 (+ #2310) |
| Coverage gate wired into CI | 🟡 partial | backend#2362 |
| CODEOWNERS over critical-area files | 🔴 global only | backend#2361 |
| Branch protection documented in-repo | 🔴 UI-only | backend#2360 |

---

### How to extend
Adding an invariant? (1) implement it in `lib/selectors.js` or a CI gate, (2) wire it into
the preset(s), (3) add a row here with the correct 🟢/🟡/🔴, (4) bump the package version.
Convention-only (🔴) rows are the backlog for **backend#2363** — convert the catchable ones
into 🟢.
