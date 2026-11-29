/**
 * Shared ESLint config for Next.js apps.
 * Extends the base config and adds Next.js + React rules.
 */
const base = require('./eslint-base.cjs');

module.exports = {
  ...base,
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'next/core-web-vitals',
    'prettier',
  ],
  settings: {
    react: { version: 'detect' },
  },
  rules: {
    ...base.rules,
    'react/no-unescaped-entities': 'off',
    '@next/next/no-html-link-for-pages': 'off',
  },
};
