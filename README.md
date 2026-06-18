# eslint-config-bizconnekt

Single source of truth for Bizconnekt's lint guardrails across **app · admin · backend · ai**.
Before this package, the same guardrails (`decimal-safety`, tenant-isolation, soft-delete,
type-safety) lived as copy-pasted `no-restricted-syntax` selectors in each repo and had
**drifted** apart. Now a rule is written once here and consumed everywhere.

> Built for backend#2356 (Governance consistency epic backend#2355).

## What's inside

| Export | Subpath for `extends` | For |
| --- | --- | --- |
| backend preset | `eslint-config-bizconnekt/backend` | bizconnekt-backend (NestJS) |
| app preset | `eslint-config-bizconnekt/app` | bizconnekt-app (Next.js) |
| admin preset | `eslint-config-bizconnekt/admin` | bizconnekt-admin (Next.js) |
| node preset | `eslint-config-bizconnekt/node` | bizconnekt-ai (gateway) |
| selector library | `require('eslint-config-bizconnekt').selectors` | tests / tooling |
| prettier configs | `eslint-config-bizconnekt/prettier/backend.json`, `.../frontend.json` | shared formatting |

## Why presets differ (this is intentional, not drift)

The factories in `lib/selectors.js` parameterise the **real** per-repo differences:

| Concern | backend | app | admin | ai |
| --- | --- | --- | --- | --- |
| decimal helper | `handleDecimal()` | `toDecimal()` | `toDecimalSafe()` | `decimal.js` |
| money field regex | base | base | + `monthly\|yearly\|subtotal\|grand` | base |
| `parseFloat(x.toFixed())` | ❌ blocked | ✅ allowed | ✅ allowed | ❌ blocked |
| `tenantId` from URL | n/a | n/a | ❌ blocked | n/a |
| soft-delete / status-enum / auto-id | ✅ | – | – | – |

## Consuming it

1. Add the dependency (home repo / publish mechanism TBD — see backend#2356):
   ```jsonc
   // package.json
   "devDependencies": {
     "eslint-config-bizconnekt": "git+ssh://git@github.com:S4Sourcing-India-Private-Limited/eslint-config-bizconnekt.git#v0.1.0"
   }
   ```
2. Replace the repo's `.eslintrc`:
   ```jsonc
   {
     "extends": ["eslint-config-bizconnekt/backend"],
     "parserOptions": { "project": "tsconfig.json", "tsconfigRootDir": "." },
     "overrides": [ /* keep repo-local file exemptions here */ ]
   }
   ```
   `parserOptions.project` stays in the consumer (paths differ per repo). Repo-local
   `overrides` (e.g. `permissionKeys.ts`, `apiCalls.ts` safeJson exemption, intentional
   `parseFloat` boundary files) also stay in the consumer.
3. Point prettier at the shared config:
   ```jsonc
   // .prettierrc.json  (frontends)
   "eslint-config-bizconnekt/prettier/frontend.json"
   ```

## Test

```bash
npm test          # dependency-free smoke test (presets load + compose)
```
Selector validity + fire/quiet behaviour are exercised against a real ESLint instance
during adoption in each repo's CI.

## Adding or changing a rule

Edit `lib/selectors.js` (or add a factory), wire it into the relevant preset(s), run
`npm test`, bump the version, and let consumers pick it up. **One place. No more drift.**
See `CRITICAL_PATTERNS.md` for the full catalogue of invariants and how each is enforced.
