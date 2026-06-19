/**
 * eslint-config-bizconnekt
 *
 * Default export exposes the selector + rule libraries + every preset, for
 * tooling/tests.
 * For ESLint `extends`, use the named subpaths instead:
 *   "extends": ["eslint-config-bizconnekt/backend"]   // NestJS backend
 *   "extends": ["eslint-config-bizconnekt/app"]        // Next.js app
 *   "extends": ["eslint-config-bizconnekt/admin"]      // Next.js admin
 *   "extends": ["eslint-config-bizconnekt/node"]       // ai gateway
 *   "extends": ["eslint-config-bizconnekt/mobile"]     // Expo / React Native
 */
module.exports = {
  selectors: require('./lib/selectors'),
  rules: require('./lib/rules'),
  presets: {
    backend: require('./presets/backend'),
    app: require('./presets/app'),
    admin: require('./presets/admin'),
    node: require('./presets/node'),
    mobile: require('./presets/mobile'),
  },
};
