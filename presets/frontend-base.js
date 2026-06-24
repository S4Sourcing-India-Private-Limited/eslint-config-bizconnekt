/**
 * Shared Next.js frontend base (app + admin). Not consumed directly — app.js
 * and admin.js build on it. Holds the rules that are identical across both
 * frontends so they can never drift apart again.
 */
module.exports = {
  parser: '@typescript-eslint/parser',
  // `plugin:prettier/recommended` last so it wins formatting conflicts. This
  // brings app/admin in line with backend/node/mobile (which already run
  // prettier-in-eslint), unifying enforcement. Style is sourced from each
  // consumer's own .prettierrc.json (frontend tier: semi:false, printWidth 120
  // — see prettier/frontend.json), so no semicolon flip. Requires the consumer
  // to have `eslint-plugin-prettier` installed (optional peer dep).
  extends: [
    'next/core-web-vitals',
    'plugin:@typescript-eslint/recommended',
    'plugin:prettier/recommended',
  ],
  plugins: ['@typescript-eslint'],
  rules: {
    // ── Disabled (progressive type-safety migration — warn-only later) ──
    '@typescript-eslint/no-unused-vars': 'off',
    '@typescript-eslint/no-explicit-any': 'off',
    '@typescript-eslint/no-unsafe-assignment': 'off',
    '@typescript-eslint/no-unsafe-member-access': 'off',
    '@typescript-eslint/no-unsafe-call': 'off',
    '@typescript-eslint/no-unsafe-return': 'off',
    '@typescript-eslint/no-unused-expressions': 'off',
    '@typescript-eslint/prefer-nullish-coalescing': 'off',
    'prefer-const': 'off',
  },
};
