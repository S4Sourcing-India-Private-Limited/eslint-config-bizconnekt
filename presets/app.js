/**
 * Preset: bizconnekt-app (Next.js ERP transaction surface)
 * Consume with:  "extends": ["eslint-config-bizconnekt/app"]
 * Consumer keeps its own parserOptions.project + file-scoped `overrides`
 * (permissionKeys.ts, apiCalls.ts safeJson exemption, import/no-cycle waivers).
 */
const base = require('./frontend-base');
const {
  decimalSafety,
  tenantContext,
  frontendTypeSafety,
  permissionKeyLiteral,
} = require('../lib/selectors');

module.exports = {
  ...base,
  rules: {
    ...base.rules,
    'react-hooks/exhaustive-deps': 'warn',
    'no-restricted-syntax': [
      'error',
      ...permissionKeyLiteral(),
      ...decimalSafety({
        helper: 'toDecimal()',
        importPath: '@/app/core/financial',
        allowToFixed: true,
      }),
      ...tenantContext({ tenantId: false }),
      ...frontendTypeSafety({ countOrExtraGuard: false }),
    ],
    // safeJson migration — WARN until the ~139 callsites move; flip to 'error'
    // (tracked in app#3079). Exempted in apiCalls.ts/apiSlice.ts via overrides.
    'no-restricted-properties': [
      'warn',
      {
        property: 'json',
        message:
          "[api-safety] Bare `await x.json()` throws on empty bodies (204, dropped connection, proxy down). Use `safeJson(x)` from '@/app/core/utils/apiCalls' instead.",
      },
    ],
  },
};
