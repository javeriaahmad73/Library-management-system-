import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'rosewood_library/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
