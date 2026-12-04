// HXA · the code check's rules (statute reference/code.md): a line does one thing, fits a screen, a step stays short
const globals = require('/tmp/lint/node_modules/globals');
module.exports = [
  {
    files: ['js/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser, HXA: 'writable' } },
    rules: {
      'max-len': ['error', { code: 140, ignoreStrings: true, ignoreTemplateLiterals: true }],
      'max-statements-per-line': ['error', { max: 1 }],
      'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true, IIFEs: false }],
      'no-unused-vars': 'error', 'no-undef': 'error', eqeqeq: 'error', 'no-var': 'error', 'prefer-const': 'error'
    }
  }
];
