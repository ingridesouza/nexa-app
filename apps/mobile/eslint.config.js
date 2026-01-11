const { FlatCompat } = require('@eslint/eslintrc');

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

module.exports = [
  { ignores: ['eslint.config.js'] },
  ...compat.extends('expo', 'prettier'),
];
