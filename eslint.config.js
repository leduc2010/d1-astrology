// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'server/*'],
  },
  {
    // rn-ads is a git dependency installed from source (no lib/): Metro, tsc and jest read src/
    // through its "react-native" condition; tsc already proves the import resolves.
    rules: { 'import/no-unresolved': ['error', { ignore: ['^rn-ads(/|$)'] }] },
  },
]);
