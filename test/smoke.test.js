/* Minimal dependency-free smoke test: validates presets load and compose the
 * expected guardrails. Run with `node test/smoke.test.js` (or `npm test`). */
const assert = require('assert');
const pkg = require('..');

let pass = 0;
function check(name, fn) {
  fn();
  pass += 1;
  console.log(`  ok  ${name}`);
}

function nrs(preset) {
  const rule = preset.rules['no-restricted-syntax'];
  assert(Array.isArray(rule) && rule[0] === 'error', 'no-restricted-syntax must be an error array');
  return rule.slice(1);
}
const text = (selectors) => selectors.map((s) => s.message).join('\n');

const { backend, app, admin, node, mobile } = pkg.presets;

check('all five presets load', () => {
  [backend, app, admin, node, mobile].forEach((p) => assert(p && p.rules, 'preset missing rules'));
});

check('backend: decimal=handleDecimal + soft-delete + status-enum + auto-id', () => {
  const t = text(nrs(backend));
  assert(t.includes('handleDecimal()'), 'backend should use handleDecimal()');
  assert(t.includes('[soft-delete]'), 'backend should block hard deletes');
  assert(t.includes('DocumentStatus enum'), 'backend should enforce status enum');
  assert(t.includes('[auto-id-naming]'), 'backend should enforce AutoId naming');
  assert(!t.includes('searchParams'), 'backend should NOT have frontend tenant guard');
});

check('app: decimal=toDecimal + buId/businessUnitId guard, no tenantId guard', () => {
  const t = text(nrs(app));
  assert(t.includes('toDecimal()'), 'app should use toDecimal()');
  assert(t.includes("read buId from URL"), 'app should block buId from URL');
  assert(!t.includes('read tenantId from URL'), 'app should NOT block tenantId (admin-only)');
  assert(app.rules['no-restricted-properties'], 'app should keep safeJson guard');
});

check('admin: decimal=toDecimalSafe + subscription fields + tenantId guard', () => {
  const t = text(nrs(admin));
  assert(t.includes('toDecimalSafe()'), 'admin should use toDecimalSafe()');
  assert(t.includes('read tenantId from URL'), 'admin should block tenantId from URL');
  const numberRule = nrs(admin).find((s) => s.selector.includes("callee.name='Number'"));
  assert(/monthly|yearly|grand/.test(numberRule.selector), 'admin Number() guard should include subscription fields');
});

check('node (ai): decimal.js guard, no frontend/backend-only rules', () => {
  const t = text(nrs(node));
  assert(t.includes('decimal.js'), 'ai should point at decimal.js');
  assert(!t.includes('[soft-delete]'), 'ai has no DB → no soft-delete rule');
  assert(!t.includes('searchParams'), 'ai is not a frontend');
});

check('parseFloat: frontends allow toFixed escape, backend/ai do not', () => {
  const hasFixedEscape = (p) => nrs(p).some((s) => s.selector.includes("callee.name='parseFloat'") && s.selector.includes('toFixed'));
  assert(hasFixedEscape(app) && hasFixedEscape(admin), 'frontends allow parseFloat(x.toFixed(n))');
  assert(!hasFixedEscape(backend) && !hasFixedEscape(node), 'backend/ai forbid parseFloat entirely');
});

check('mobile (mob): decimal.js guard with toFixed display-escape + react/hooks, no web-only rules', () => {
  const t = text(nrs(mobile));
  assert(t.includes('decimal.js'), 'mob should point at decimal.js');
  assert(nrs(mobile).some((s) => s.selector.includes("callee.name='parseFloat'") && s.selector.includes('toFixed')), 'mob is a UI app — allows parseFloat(x.toFixed(n)) for display');
  assert(!t.includes('searchParams'), 'mob is not a Next.js web app — no searchParams tenant guard');
  assert(!t.includes('[soft-delete]'), 'mob has no DB → no soft-delete rule');
  assert(mobile.plugins.includes('react') && mobile.plugins.includes('react-hooks'), 'mob needs react + react-hooks coverage');
  assert(mobile.rules['react/react-in-jsx-scope'] === 'off', 'mob uses the new JSX transform');
});

check('unused-vars: backend/ai/mob honor the `_`-prefix ignore; frontends keep it off', () => {
  [backend, node, mobile].forEach((p) => {
    const rule = p.rules['@typescript-eslint/no-unused-vars'];
    assert(Array.isArray(rule) && rule[0] === 'error', 'server/mobile presets enable no-unused-vars as error');
    assert(rule[1].argsIgnorePattern === '^_' && rule[1].varsIgnorePattern === '^_' && rule[1].caughtErrorsIgnorePattern === '^_', '`_`-prefix ignore must cover args, vars, and caught errors');
    // shared single source — every opted-in preset references the SAME rule object
    assert(rule === pkg.rules.unusedVarsUnderscore, 'preset should use the shared rule export, not a copy');
  });
  [app, admin].forEach((p) => assert(p.rules['@typescript-eslint/no-unused-vars'] === 'off', 'frontends keep no-unused-vars off (progressive migration)'));
});

console.log(`\n${pass} checks passed.`);
