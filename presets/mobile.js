/**
 * Preset: bizconnekt-mob (Expo / React Native)
 * Consume with:  "extends": ["eslint-config-bizconnekt/mobile"]
 *
 * Like the ai gateway, this repo shipped with NO ESLint config — no lint gate
 * at all. It shares the UNIVERSAL guardrails (decimal-safety via decimal.js,
 * import hygiene, console discipline, `_`-prefix unused-vars) and adds React +
 * React-Hooks coverage for RN components.
 *
 * It intentionally does NOT pull the Next.js-web-specific selectors the app/
 * admin presets use (the buId/tenantId `searchParams` guard, permission-key
 * literal, count `?? 0` guards) — those target web-router/redux-path patterns
 * that don't exist in this Expo app. Revisit if mob grows equivalent patterns.
 *
 * decimal.js is already a direct dependency here. `allowToFixed: true` because
 * mob is a display-heavy UI app — parseFloat(x.toFixed(n)) for formatting is
 * permitted, the same escape the app/admin presets allow.
 *
 * Consumer still sets parserOptions.project + tsconfigRootDir locally and may
 * keep its own `overrides`.
 */
const { decimalSafety } = require('../lib/selectors');
const { unusedVarsUnderscore } = require('../lib/rules');

module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: { ecmaFeatures: { jsx: true }, sourceType: 'module' },
  plugins: ['@typescript-eslint', 'import', 'react', 'react-hooks'],
  extends: [
    'plugin:@typescript-eslint/recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'plugin:prettier/recommended',
  ],
  settings: { react: { version: 'detect' } },
  // RN/Expo runtime is NOT Node — do NOT enable `node: true`, or process /
  // __dirname / require would look valid in app source and mask bundler issues
  // (flagged in PR review). Node-only config files (metro.config.js,
  // babel.config.js, app.config.js) should carry a file-scoped
  // `env: { node: true }` override in the consumer's .eslintrc.
  env: { es2021: true },
  globals: { __DEV__: 'readonly' },
  rules: {
    '@typescript-eslint/no-unused-vars': unusedVarsUnderscore,
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'off',
    // New JSX transform (Expo/RN) — no need to import React, no PropTypes (TS).
    'react/react-in-jsx-scope': 'off',
    'react/prop-types': 'off',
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
        allowToFixed: true,
      }),
    ],
  },
};
