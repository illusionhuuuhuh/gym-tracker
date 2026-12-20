import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'test-results/', 'playwright-report/', '_site/'] },
  js.configs.recommended,
  {
    // App code: classic browser scripts that share one global scope (see index.html for load order).
    // Functions are called from inline HTML handlers, so cross-file globals and "unused" functions are expected.
    files: ['js/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'script', globals: { ...globals.browser } },
    rules: {
      'no-undef': 'off',
      'no-unused-vars': 'off',
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-var': 'error',
      'prefer-const': 'off', // variables are often reassigned from another file
      'eqeqeq': ['error', 'smart'],
      'no-implied-eval': 'error',
      'no-eval': 'error'
    }
  },
  { files: ['sw.js'], languageOptions: { sourceType: 'script', globals: { ...globals.serviceworker } } },
  { files: ['scripts/**', '*.config.*', 'eslint.config.mjs'], languageOptions: { sourceType: 'module', globals: { ...globals.node } } },
  {
    // Tests: code inside page.evaluate() runs in the browser and calls the app's global functions.
    files: ['tests/**'],
    languageOptions: { sourceType: 'module', globals: { ...globals.node, ...globals.browser } },
    rules: { 'no-undef': 'off' }
  }
];
