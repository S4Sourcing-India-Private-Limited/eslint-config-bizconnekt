# eslint-config-bizconnekt

Single source of truth for Bizconnekt's lint guardrails across **app · admin · backend · ai · mobile**.
Before this package, the same guardrails (`decimal-safety`, tenant-isolation, soft-delete,
type-safety) lived as copy-pasted `no-restricted-syntax` selectors in each repo and had
**drifted** apart. Now a rule is written once here and consumed everywhere.

> Built for backend#2356 (Governance consistency epic backend#2355).

## What's inside

Published to the org's **private GitHub Packages** registry. The full package
name is **`@s4sourcing-india-private-limited/eslint-config-bizconnekt`** — used
verbatim in every snippet below (the scope is mandatory for GitHub Packages).

| Export | Subpath for `extends` | For |
| --- | --- | --- |
| backend preset | `@s4sourcing-india-private-limited/eslint-config-bizconnekt/backend` | bizconnekt-backend (NestJS) |
| app preset | `@s4sourcing-india-private-limited/eslint-config-bizconnekt/app` | bizconnekt-app (Next.js) |
| admin preset | `@s4sourcing-india-private-limited/eslint-config-bizconnekt/admin` | bizconnekt-admin (Next.js) |
| node preset | `@s4sourcing-india-private-limited/eslint-config-bizconnekt/node` | bizconnekt-ai (gateway) |
| mobile preset | `@s4sourcing-india-private-limited/eslint-config-bizconnekt/mobile` | bizconnekt-mob (Expo / React Native) |
| selector library | `require('@s4sourcing-india-private-limited/eslint-config-bizconnekt').selectors` | tests / tooling |
| rule library | `require('@s4sourcing-india-private-limited/eslint-config-bizconnekt').rules` | shared plain-rule fragments |
| prettier configs | `@s4sourcing-india-private-limited/eslint-config-bizconnekt/prettier/{backend,frontend}.json` | shared formatting |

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

This is a **private GitHub Packages** package — installed over HTTPS with a
`read:packages` token (no SSH, no git clone; Renovate tracks real semver).

1. **Point the scope at the GitHub Packages registry** — add an `.npmrc` to the
   consumer repo (commit it; it carries no secret):
   ```ini
   @s4sourcing-india-private-limited:registry=https://npm.pkg.github.com
   ```
   Auth is supplied separately, never committed:
   - **Local dev** — in your `~/.npmrc`:
     `//npm.pkg.github.com/:_authToken=<PAT with read:packages>`
   - **CI (GitHub Actions)** — `actions/setup-node` with
     `registry-url: https://npm.pkg.github.com` + `NODE_AUTH_TOKEN`, or an
     `NPM_READ_TOKEN` org secret. The repo's own `GITHUB_TOKEN` can read the
     package once it's granted access (package → Settings → Manage Actions access).

2. **Add the dependency** (real semver, not a git ref):
   ```jsonc
   // package.json
   "devDependencies": {
     "@s4sourcing-india-private-limited/eslint-config-bizconnekt": "^0.2.1"
   }
   ```

3. **Install the ESLint plugins your preset needs** as devDeps. ESLint (eslintrc
   mode) resolves plugins from the **consumer's** `node_modules`, so a shared
   config cannot supply them — they are declared here as (optional) peers and you
   install the ones for your preset:

   | Preset | Plugins to install (besides `eslint`, `@typescript-eslint/parser`, `@typescript-eslint/eslint-plugin`) |
   | --- | --- |
   | `backend`, `node` | `eslint-plugin-import`, `eslint-plugin-prettier`, `eslint-config-prettier`, `prettier` |
   | `mobile` | the above **+** `eslint-plugin-react`, `eslint-plugin-react-hooks` |
   | `app`, `admin` | `eslint-config-next` (it brings react / react-hooks / import); no standalone prettier plugin |

4. **Replace the repo's `.eslintrc`:**
   ```jsonc
   {
     "extends": ["@s4sourcing-india-private-limited/eslint-config-bizconnekt/backend"],
     "parserOptions": { "project": "tsconfig.json", "tsconfigRootDir": "." },
     "overrides": [ /* keep repo-local file exemptions here */ ]
   }
   ```
   `parserOptions.project` stays in the consumer (paths differ per repo). Repo-local
   `overrides` (e.g. `permissionKeys.ts`, `apiCalls.ts` safeJson exemption, intentional
   `parseFloat` boundary files) also stay in the consumer.

5. **Point prettier at the shared config.** Prettier supports a config file whose
   entire content is a string naming a shareable config — it resolves the string
   as a module and uses its exported options (this is Prettier's documented
   "Sharing configurations"; verified working in bizconnekt-ai):
   ```jsonc
   // .prettierrc.json  (frontends use frontend.json; backend/ai use backend.json)
   "@s4sourcing-india-private-limited/eslint-config-bizconnekt/prettier/frontend.json"
   ```
   If you prefer an explicit object (or your tooling doesn't resolve the string),
   use `prettier.config.cjs` with
   `module.exports = require('@s4sourcing-india-private-limited/eslint-config-bizconnekt/prettier/frontend.json')`.

> **Publishing** is automated: pushing a `vX.Y.Z` tag runs `.github/workflows/publish.yml`,
> which publishes that version to the private registry (the tag must match
> `package.json`'s `version`). Bump the version in a PR, merge, then tag.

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
