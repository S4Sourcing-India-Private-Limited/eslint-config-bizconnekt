/**
 * eslint-config-bizconnekt — selector library
 *
 * Single source of truth for the `no-restricted-syntax` selectors that were
 * previously copy-pasted (and had drifted) across bizconnekt-app,
 * bizconnekt-admin and bizconnekt-backend. Each factory returns an array of
 * `{ selector, message }` objects ready to spread into a preset's
 * `no-restricted-syntax` rule.
 *
 * Differences that are REAL (not drift) are expressed as factory options:
 *   - the decimal helper a repo uses (handleDecimal / toDecimal / toDecimalSafe)
 *   - the monetary field-name regex (admin adds monthly|yearly|subtotal|grand)
 *   - whether `parseFloat(x.toFixed(n))` is allowed (frontends: yes, backend: no)
 *   - whether `tenantId` is read from the URL (admin: blocked; app: n/a)
 */

// ── Monetary field-name fragments (regex bodies, no slashes) ────────────────
const MONEY_NUMBER_FIELDS =
  '[Aa]mount|[Pp]rice|[Cc]ost|[Tt]ax|[Tt]otal|[Bb]alance|[Rr]ate|[Pp]ayment|[Dd]iscount|cgst|sgst|igst|tds|tcs|[Ss]alary|[Pp]ending|[Cc]redit|[Dd]ebit';

const MONEY_ASSIGN_FIELDS =
  '[Aa]mount|[Tt]ax|cgst|sgst|igst|tds|tcs|[Tt]otal|[Bb]alance|[Ss]alary|[Cc]redit|[Dd]ebit';

// admin / subscription billing adds these to the Number() guard
const SUBSCRIPTION_NUMBER_FIELDS =
  '[Aa]mount|[Pp]rice|[Cc]ost|[Tt]ax|[Tt]otal|[Bb]alance|[Rr]ate|[Pp]ayment|[Dd]iscount|monthly|yearly|[Ss]ubtotal|grand|cgst|sgst|igst|tds|tcs';

const SUBSCRIPTION_ASSIGN_FIELDS =
  '[Aa]mount|[Tt]ax|[Tt]otal|[Bb]alance|[Ss]ubtotal|cgst|sgst|igst|tds|tcs';

/**
 * Decimal-precision guard: parseFloat / Number(money) / += money.
 * @param {object} o
 * @param {string} o.helper      e.g. 'handleDecimal()' | 'toDecimal()' | 'toDecimalSafe()'
 * @param {string} o.importPath  module the helper comes from
 * @param {string} [o.numberFields] regex body for the Number() guard
 * @param {string} [o.assignFields] regex body for the += guard
 * @param {boolean} [o.allowToFixed] permit parseFloat(x.toFixed(n)) for display
 */
function decimalSafety({
  helper,
  importPath,
  numberFields = MONEY_NUMBER_FIELDS,
  assignFields = MONEY_ASSIGN_FIELDS,
  allowToFixed = false,
}) {
  const parseFloatSelector = allowToFixed
    ? "CallExpression[callee.name='parseFloat']:not(:has(CallExpression[callee.property.name='toFixed']))"
    : "CallExpression[callee.name='parseFloat']";
  return [
    {
      selector: parseFloatSelector,
      message: `[decimal-safety] parseFloat() degrades financial precision. Use ${helper} from '${importPath}' instead.${
        allowToFixed ? ' Only parseFloat(x.toFixed(n)) is allowed for display formatting.' : ''
      }`,
    },
    {
      selector: `CallExpression[callee.name='Number'] > MemberExpression.arguments[property.name=/${numberFields}/]`,
      message: `[decimal-safety] Number() on a monetary field loses precision. Use ${helper} from '${importPath}' instead.`,
    },
    {
      selector: `AssignmentExpression[operator='+='] > MemberExpression.left[property.name=/${assignFields}/]`,
      message: `[decimal-safety] += on a monetary property accumulates IEEE-754 errors. Use ${helper}.plus() and re-assign.`,
    },
  ];
}

/**
 * Tenant-isolation guard: never read tenant context from the URL.
 * @param {object} [o]
 * @param {boolean} [o.tenantId] also block searchParams.get('tenantId') (admin)
 */
function tenantContext({ tenantId = false } = {}) {
  const rules = [
    {
      selector:
        "CallExpression[callee.object.name='searchParams'][callee.property.name='get'] > Literal[value='buId']",
      message:
        '[security] Never read buId from URL params. Use useSelector(getUserBuId) instead to prevent tenant data leaks.',
    },
    {
      selector:
        "CallExpression[callee.object.name='searchParams'][callee.property.name='get'] > Literal[value='businessUnitId']",
      message:
        '[security] Never read businessUnitId from URL params. Use useSelector(getUserBuId) instead to prevent tenant data leaks.',
    },
  ];
  if (tenantId) {
    rules.push({
      selector:
        "CallExpression[callee.object.name='searchParams'][callee.property.name='get'] > Literal[value='tenantId']",
      message:
        '[security] Never read tenantId from URL params. Use useSelector(getTenantId) instead to prevent tenant data leaks.',
    });
  }
  return rules;
}

/** Frontend type-safety guards (count ?? 0, literal status codes, count setters). */
function frontendTypeSafety({ countOrExtraGuard = false } = {}) {
  // admin variant excludes 'account' from the count regex and anchors the name
  const countSelector = countOrExtraGuard
    ? "LogicalExpression[operator='||'] > MemberExpression.left[property.name=/^(.*[Cc]ount|totalCount|pageCount|rowCount)$/]:not([property.name=/account/i])"
    : "LogicalExpression[operator='||'] > MemberExpression.left[property.name=/count|totalCount|pageCount/]";
  return [
    {
      selector: countSelector,
      message:
        "[type-safety] Use nullish coalescing (?? 0) instead of logical OR (|| 0) for numeric count fields. '|| 0' treats 0 as falsy, corrupting zero-value counts.",
    },
    {
      selector:
        "BinaryExpression[operator='==='] MemberExpression[object.name='numberConstants'][property.name=/TWO_HUNDRED|FOUR_HUNDRED|FIVE_HUNDRED/]",
      message:
        "[type-safety] Use literal status codes (200, 400, 500) instead of numberConstants for API response checks. TypeScript can't narrow discriminated unions with variable values.",
    },
    {
      selector:
        "CallExpression[callee.property.name=/setPageCount|setTotalPages|setCount/] > MemberExpression.arguments[property.name=/count|totalCount/]:not([parent.parent.operator='??'])",
      message:
        '[type-safety] Add nullish coalescing fallback (?? 0) when setting count/page fields. API responses may have undefined count values.',
    },
  ];
}

/** Frontend permission-key literal guard (no raw 'PER_*' strings). */
function permissionKeyLiteral() {
  return [
    {
      selector: 'Literal[value=/^PER_[A-Z_]+$/]',
      message:
        "Avoid raw 'PER_*' strings. Use PERMISSION_KEYS.PER_XXX imported from '@/app/core/constants/permissionKeys'.",
    },
  ];
}

/** Backend type-safety guards (req: any, session?: any). */
function backendTypeSafety() {
  return [
    {
      selector:
        'MethodDefinition[value.params] > :matches(Identifier[name="req"]):has(TSTypeAnnotation > TSAnyKeyword)',
      message:
        "[type-safety] Use 'AuthenticatedRequest' instead of 'req: any'. Import from 'src/common/types/authenticated-request.type'.",
    },
    {
      selector:
        'MethodDefinition[value.params] > :matches(Identifier[name="session"]):has(TSTypeAnnotation > TSAnyKeyword)',
      message: "[type-safety] Use 'ClientSession' instead of 'session?: any'. Import from 'mongoose'.",
    },
  ];
}

/** Backend soft-delete guard (no hard delete methods). */
function softDelete() {
  return [
    {
      selector:
        "CallExpression[callee.property.name=/^(deleteOne|deleteMany|findByIdAndDelete|findOneAndDelete)$/]",
      message:
        '[soft-delete] Hard delete methods are forbidden. Use model.softDelete() instead. See CLAUDE.md: Soft Delete Only.',
    },
  ];
}

/** Backend status-enum guard (no hardcoded status string literals). */
function statusEnum() {
  return [
    {
      selector:
        "BinaryExpression[operator='==='] > Literal[value=/^(Approved|Rejected|Draft|Pending|Pending Approval|Paid|Partial|Sent|Cancelled|Voided)$/]",
      message:
        "[constants] Use DocumentStatus enum instead of hardcoded status strings. Import from 'src/common/enums/document-status.enum'.",
    },
  ];
}

/**
 * Backend @AutoIdField() naming convention. The legacy allow-list grandfathers
 * fields that predate the convention — do NOT extend it; rename the field.
 */
function autoIdNaming() {
  return [
    {
      selector:
        "PropertyDefinition[key.name!=/^(.*AutoId|supplierId|customerId|itemId|followUpId|leadId|enquiryId|dcId|quoteId|purchaseOrderId|salesOrderId|expense|bill|invoice)$/]:has(Decorator > CallExpression[callee.name='AutoIdField'])",
      message:
        "[auto-id-naming] DTO fields decorated with @AutoIdField() must end in 'AutoId' (e.g. grnAutoId, salesReturnAutoId). Rename the field; do not extend the legacy allow-list.",
    },
  ];
}

module.exports = {
  // field fragments (exported so presets/tests can reference them)
  MONEY_NUMBER_FIELDS,
  MONEY_ASSIGN_FIELDS,
  SUBSCRIPTION_NUMBER_FIELDS,
  SUBSCRIPTION_ASSIGN_FIELDS,
  // factories
  decimalSafety,
  tenantContext,
  frontendTypeSafety,
  permissionKeyLiteral,
  backendTypeSafety,
  softDelete,
  statusEnum,
  autoIdNaming,
};
