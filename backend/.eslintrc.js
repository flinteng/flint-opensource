module.exports = {
  parser: '@typescript-eslint/parser',
  parserOptions: {
    project: '../tsconfig.json',
    tsconfigRootDir: __dirname,
    sourceType: 'module',
  },
  plugins: ['@typescript-eslint/eslint-plugin'],
  extends: [
    'plugin:@typescript-eslint/recommended',
    'standard-with-typescript',
    'plugin:prettier/recommended',
  ],
  root: true,
  env: {
    node: true,
    jest: true,
  },
  ignorePatterns: ['.eslintrc.js'],
  rules: {
    '@typescript-eslint/interface-name-prefix': 'off',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-explicit-any': 'off',
    '@typescript-eslint/strict-boolean-expressions': 'off',
    'no-empty': 'off', // replaced by @typescript-eslint/no-empty-function.
    "@typescript-eslint/no-restricted-imports": ["error", {
      name: "@nestjs/bull",
      importNames: ['Process'],
      message: "Use ProcessTraced from '@backend/common/bull'"
    }],
    // eventually fix + enabled by updating @typescript-eslint:
    '@typescript-eslint/consistent-type-imports': 'off',
    '@typescript-eslint/no-unsafe-argument': 'off',
    // eventually fix these problems:
    '@typescript-eslint/promise-function-async': 'off',
    '@typescript-eslint/restrict-template-expressions': 'off',
    '@typescript-eslint/no-floating-promises': 'off',
    'eqeqeq': 'off',
    '@typescript-eslint/consistent-type-assertions': 'off',
    '@typescript-eslint/restrict-plus-operands': 'off',
    '@typescript-eslint/prefer-nullish-coalescing': 'off', // requires `strictNullChecks`.
    '@typescript-eslint/await-thenable': 'off',
    '@typescript-eslint/no-confusing-void-expression': 'off',
    '@typescript-eslint/class-literal-property-style': 'off',
  },
};
