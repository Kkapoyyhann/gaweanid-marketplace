module.exports = {
  root: true,
  extends: [require.resolve('@gaweanid/config/eslint'), 'plugin:react/recommended'],
  plugins: ['react'],
  settings: { react: { version: 'detect' } },
  rules: {
    'react/react-in-jsx-scope': 'off',
    'react/prop-types': 'off',
    'react/no-unescaped-entities': 'off',
  },
};
