# eslint-config-bizconnekt

Single source of truth for Bizconnekt's lint guardrails across **app · admin · backend · ai · mobile**.
Before this package, the same guardrails (`decimal-safety`, tenant-isolation, soft-delete,
type-safety) lived as copy-pasted `no-restricted-syntax` selectors in each repo and had
**drifted** apart. Now a rule is written once here and consumed everywhere.

> Built for backend#2356 (Governance consistency epic backend#2355).

## What's inside

Consumed straight from this **public** repo as a `git+https` dependency — no
registry, no auth, no SSH (see "Consuming it").

| Export | Subpath for `extends` | For |
| --- | --- | --- |
| backend preset | `eslint-config-bizconnekt/backend` | bizconnekt-backend (NestJS) |
| app preset | `eslint-config-bizconnekt/app` | bizconnekt-app (Next.js) |
| admin preset | `eslint-config-bizconnekt/admin` | bizconnekt-admin (Next.js) |
| node preset | `eslint-config-bizconnekt/node` | bizconnekt-ai (gateway) |
| mobile preset | `eslint-config-bizconnekt/mobile` | bizconnekt-mob (Expo / React Native) |
| selector library | `require('eslint-config-bizconnekt').selectors` | tests / tooling |
| rule library | `require('eslint-config-bizconnekt').rules` | shared plain-rule fragments |
| prettier configs | `eslint-config-bizconnekt/prettier/{backend,frontend}.json` | shared formatting |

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

This repo is **public**, so it installs over **anonymous HTTPS** — no SSH key, no
token, no registry, in every environment (CI, dev, Renovate).

1. **Add the dependency**, pinned to a tag:
   ```jsonc
   // package.json
   "devDependencies": {
     "eslint-config-bizconnekt": "git+https://github.com/S4Sourcing-India-Private-Limited/eslint-config-bizconnekt.git#v0.3.0"
   }
   ```
   > **npm note:** npm rewrites the lockfile `resolved` URL to `git+ssh` regardless
   > of the `git+https` spec. Since the repo is public, an SSH-less environment can
   > rewrite it back transparently with a one-time git config (no credential needed):
   > `git config --global url."https://github.com/".insteadOf "ssh://git@github.com/"`.
   > yarn preserves `git+https` in `yarn.lock`, so yarn repos need nothing.

2. **Install the ESLint plugins your preset needs** as devDeps. ESLint (eslintrc
   mode) resolves plugins from the **consumer's** `node_modules`, so a shared
   config cannot supply them — they are declared here as (optional) peers and you
   install the ones for your preset:

   | Preset | Plugins to install (besides `eslint`, `@typescript-eslint/parser`, `@typescript-eslint/eslint-plugin`) |
   | --- | --- |
   | `backend`, `node` | `eslint-plugin-import`, `eslint-plugin-prettier`, `eslint-config-prettier`, `prettier` |
   | `mobile` | the above **+** `eslint-plugin-react`, `eslint-plugin-react-hooks` |
   | `app`, `admin` | `eslint-config-next` (it brings react / react-hooks / import); no standalone prettier plugin |

3. **Replace the repo's `.eslintrc`:**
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

4. **Point prettier at the shared config.** Prettier supports a config file whose
   entire content is a string naming a shareable config — it resolves the string
   as a module and uses its exported options (Prettier's documented "Sharing
   configurations"; verified working in bizconnekt-ai):
   ```jsonc
   // .prettierrc.json  (frontends use frontend.json; backend/ai use backend.json)
   "eslint-config-bizconnekt/prettier/frontend.json"
   ```
   If you prefer an explicit object (or your tooling doesn't resolve the string),
   use `prettier.config.cjs` with
   `module.exports = require('eslint-config-bizconnekt/prettier/frontend.json')`.

> **Releasing:** bump `version` in a PR, merge, then push a matching `vX.Y.Z` tag.
> Consumers move their `#vX.Y.Z` pin when they want the new version.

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
