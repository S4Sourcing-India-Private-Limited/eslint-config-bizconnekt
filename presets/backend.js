/**
 * Preset: bizconnekt-backend (NestJS)
 * Consume with:  "extends": ["eslint-config-bizconnekt/backend"]
 * The consumer must still set parserOptions.project + tsconfigRootDir locally
 * (paths differ per repo) and may keep its own `overrides`.
 */
const {
  decimalSafety,
  backendTypeSafety,
  softDelete,
  statusEnum,
  autoIdNaming,
} = require('../lib/selectors');
const { unusedVarsUnderscore } = require('../lib/rules');

module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: { sourceType: 'module' },
  plugins: ['@typescript-eslint', 'import'],
  extends: ['plugin:@typescript-eslint/recommended', 'plugin:prettier/recommended'],
  env: { node: true, jest: true },
  rules: {
    '@typescript-eslint/no-unused-vars': unusedVarsUnderscore,
    '@typescript-eslint/interface-name-prefix': 'off',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'off',
    'import/no-cycle': ['error', { maxDepth: 10 }],
    'import/no-duplicates': 'error',
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    // gradual any-migration — flip to 'error' after Phase 3
    '@typescript-eslint/no-unsafe-assignment': 'warn',
    '@typescript-eslint/no-unsafe-member-access': 'warn',
    '@typescript-eslint/no-unsafe-call': 'warn',
    'no-restricted-syntax': [
      'error',
      ...decimalSafety({
        helper: 'handleDecimal()',
        importPath: 'src/common/utils/decimal.util',
        allowToFixed: false,
      }),
      ...backendTypeSafety(),
      ...softDelete(),
      ...statusEnum(),
      ...autoIdNaming(),
    ],
  },
};
