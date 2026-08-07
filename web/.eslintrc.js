module.exports = {
  env: {
    browser: true,
    es2021: true,
  },
  extends: [
    'plugin:react/recommended',
    'standard-with-typescript',
    'plugin:prettier/recommended',
  ],
  overrides: [],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    project: ['../tsconfig.json'],
    tsconfigRootDir: __dirname,
  },
  plugins: ['react'],
  settings: {
    version: 'detect',
  },
  ignorePatterns: ['.eslintrc.js'],
  rules: {
    '@typescript-eslint/strict-boolean-expressions': 'off',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/no-misused-promises': 'off',
    '@typescript-eslint/restrict-template-expressions': 'off',
    '@typescript-eslint/prefer-nullish-coalescing': 'off', // requires `strictNullChecks`.
    // eventually fix + enabled by updating @typescript-eslint:
    '@typescript-eslint/consistent-type-imports': 'off',
    '@typescript-eslint/no-unsafe-argument': 'off',
    '@typescript-eslint/no-confusing-void-expression': 'off',
    '@typescript-eslint/await-thenable': 'off',
    '@typescript-eslint/consistent-indexed-object-style': 'off',
    '@typescript-eslint/ban-types': 'off',
  },
};
