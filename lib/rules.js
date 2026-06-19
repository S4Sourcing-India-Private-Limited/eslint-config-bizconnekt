/**
 * eslint-config-bizconnekt — shared plain-rule fragments
 *
 * Home for ordinary rule configs that must stay identical across presets
 * (unlike ./selectors, which is specifically for `no-restricted-syntax`
 * selector factories). Reference these from a preset's `rules` block so the
 * config stays single-source — change it here, every consumer picks it up.
 */

/**
 * `@typescript-eslint/no-unused-vars` tuned to honor the repo-wide `_`-prefix
 * convention for intentionally-unused symbols: mock/stub params that must match
 * a real function's shape, destructure-omit (`const { _drop, ...rest } = x`),
 * and unused catch bindings. `@typescript-eslint/recommended` ships this rule as
 * an error, so without the ignore pattern it flags every deliberate `_foo`.
 *
 * Server-side presets (backend, node) opt in. The frontend presets keep
 * no-unused-vars OFF (progressive type-safety migration), so they don't use it.
 */
const unusedVarsUnderscore = [
  'error',
  {
    argsIgnorePattern: '^_',
    varsIgnorePattern: '^_',
    caughtErrorsIgnorePattern: '^_',
  },
];

module.exports = { unusedVarsUnderscore };
