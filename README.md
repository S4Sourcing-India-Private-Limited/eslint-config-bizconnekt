# eslint-config-bizconnekt

Single source of truth for Bizconnekt's lint guardrails across **app · admin · backend · ai · mobile**.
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
| mobile preset | `eslint-config-bizconnekt/mobile` | bizconnekt-mob (Expo / React Native) |
| selector library | `require('eslint-config-bizconnekt').selectors` | tests / tooling |
| rule library | `require('eslint-config-bizconnekt').rules` | shared plain-rule fragments |
| prettier configs | `eslint-config-bizconnekt/prettier/backend.json`, `.../frontend.json` | shared formatting |

## Why presets differ (this is intentional, not drift)

The factories in `lib/selectors.js` parameterise the **real** per-repo differences:

| Concern | backend | app | admin | ai | mob |
| --- | --- | --- | --- | --- | --- |
| decimal helper | `handleDecimal()` | `toDecimal()` | `toDecimalSafe()` | `decimal.js` | `decimal.js` |
| money field regex | base | base | + `monthly\|yearly\|subtotal\|grand` | base | base |
| `parseFloat(x.toFixed())` | ❌ blocked | ✅ allowed | ✅ allowed | ❌ blocked | ✅ allowed |
| `tenantId` from URL | n/a | n/a | ❌ blocked | n/a | n/a |
| soft-delete / status-enum / auto-id | ✅ | – | – | – | – |
| react / react-hooks | – | via `next` | via `next` | – | ✅ explicit |
| `_`-prefix unused-vars ignore | ✅ | off¹ | off¹ | ✅ | ✅ |

¹ frontends keep `no-unused-vars` **off** entirely (progressive type-safety migration), so the ignore pattern doesn't apply there.

## Consuming it

1. Add the dependency. Use the **HTTPS** git URL — `git+ssh` would make an SSH
   key a hard requirement in every install environment (CI runners, Renovate,
   fresh dev machines). HTTPS reuses the ambient git credential helper / token,
   which is far more commonly provisioned (and is Renovate-native):
   ```jsonc
   // package.json
   "devDependencies": {
     "eslint-config-bizconnekt": "git+https://github.com/S4Sourcing-India-Private-Limited/eslint-config-bizconnekt.git#v0.2.0"
   }
   ```
   These are **private** repos, so HTTPS still needs a read credential — on
   GitHub Actions configure it once via
   `git config --global url."https://x-access-token:${TOKEN}@github.com/".insteadOf "https://github.com/"`
   with a PAT that can read this repo. The durable end-state is publishing to the
   **GitHub Packages npm registry** (removes the git clone entirely, and lets
   Renovate track real semver) — tracked under backend#2356.

   > Switching a consumer from `git+ssh` → `git+https` changes the resolved URL,
   > so **regenerate the lockfile** (`yarn install` / `npm install`) in the same
   > commit, or `--frozen-lockfile` / `npm ci` will fail on the mismatch.

   **Plugins are bundled.** This package ships the ESLint plugins its presets
   load (`eslint-plugin-import`, `eslint-plugin-react`, `eslint-plugin-react-hooks`,
   `eslint-plugin-prettier`, `eslint-config-prettier`) as its own `dependencies`,
   so `extends` can't fail with "Failed to load plugin". A consumer only needs to
   provide the **version-sensitive peers**: `eslint`, `@typescript-eslint/parser`,
   `@typescript-eslint/eslint-plugin` (align with your TypeScript version), plus
   `prettier`, and — for the `app`/`admin` presets only — `eslint-config-next`.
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

Edit `lib/selectors.js` for a `no-restricted-syntax` selector (or add a factory), or
`lib/rules.js` for an ordinary shared rule config (e.g. the `_`-prefix
`no-unused-vars` ignore). Wire it into the relevant preset(s), run `npm test`, bump
the version, and let consumers pick it up. **One place. No more drift.**
See `CRITICAL_PATTERNS.md` for the full catalogue of invariants and how each is enforced.
