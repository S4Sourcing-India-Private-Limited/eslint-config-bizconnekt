/**
 * eslint-config-bizconnekt
 *
 * Default export exposes the selector library + every preset, for tooling/tests.
 * For ESLint `extends`, use the named subpaths instead:
 *   "extends": ["eslint-config-bizconnekt/backend"]   // NestJS backend
 *   "extends": ["eslint-config-bizconnekt/app"]        // Next.js app
 *   "extends": ["eslint-config-bizconnekt/admin"]      // Next.js admin
 *   "extends": ["eslint-config-bizconnekt/node"]       // ai gateway
 */
module.exports = {
  selectors: require('./lib/selectors'),
  presets: {
    backend: require('./presets/backend'),
    app: require('./presets/app'),
    admin: require('./presets/admin'),
    node: require('./presets/node'),
  },
};
