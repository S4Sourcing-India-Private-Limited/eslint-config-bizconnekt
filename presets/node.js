/**
 * Preset: bizconnekt-ai (NestJS agent gateway)
 * Consume with:  "extends": ["eslint-config-bizconnekt/node"]
 *
 * This is the repo that had NO ESLint config at all, so its CI `lint` step
 * silently skipped (see ai#80). This preset gives it real coverage:
 *   - decimal.js for money math (per copilot-instructions)
 *   - import hygiene + console discipline
 *
 * NOTE: credential/header safety (the issystemrole + x-internal-secret denylist
 * stripping in buildBackendCallHeaders) is enforced at RUNTIME + by an existing
 * unit test, not by a selector. Keep that test green; do not rely on lint for it.
 */
const { decimalSafety } = require('../lib/selectors');
const { unusedVarsUnderscore } = require('../lib/rules');

module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: { sourceType: 'module' },
  plugins: ['@typescript-eslint', 'import'],
  extends: ['plugin:@typescript-eslint/recommended', 'plugin:prettier/recommended'],
  env: { node: true, jest: true },
  rules: {
    '@typescript-eslint/no-unused-vars': unusedVarsUnderscore,
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'off',
    'import/no-cycle': ['error', { maxDepth: 10 }],
    'import/no-duplicates': 'error',
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    '@typescript-eslint/no-unsafe-assignment': 'warn',
    '@typescript-eslint/no-unsafe-member-access': 'warn',
    '@typescript-eslint/no-unsafe-call': 'warn',
    'no-restricted-syntax': [
      'error',
      ...decimalSafety({
        helper: 'Decimal.js',
        importPath: 'decimal.js',
        allowToFixed: false,
      }),
    ],
  },
};
