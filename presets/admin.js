/**
 * Preset: bizconnekt-admin (Next.js SaaS admin / subscription billing)
 * Consume with:  "extends": ["eslint-config-bizconnekt/admin"]
 * Differences from app: toDecimalSafe() helper, subscription field regexes,
 * tenantId-from-URL is blocked, exhaustive-deps is off, count regex excludes
 * 'account'. Consumer keeps its own parserOptions.project + overrides.
 */
const base = require('./frontend-base');
const {
  decimalSafety,
  tenantContext,
  frontendTypeSafety,
  permissionKeyLiteral,
  SUBSCRIPTION_NUMBER_FIELDS,
  SUBSCRIPTION_ASSIGN_FIELDS,
} = require('../lib/selectors');

module.exports = {
  ...base,
  rules: {
    ...base.rules,
    'react-hooks/exhaustive-deps': 'off',
    '@next/next/no-img-element': 'off',
    'no-restricted-syntax': [
      'error',
      ...permissionKeyLiteral(),
      ...decimalSafety({
        helper: 'toDecimalSafe()',
        importPath: '@/app/core/utils/subscriptionCalculator',
        numberFields: SUBSCRIPTION_NUMBER_FIELDS,
        assignFields: SUBSCRIPTION_ASSIGN_FIELDS,
        allowToFixed: true,
      }),
      ...tenantContext({ tenantId: true }),
      ...frontendTypeSafety({ countOrExtraGuard: true }),
    ],
  },
};
