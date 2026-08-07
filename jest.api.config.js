/** @type {import('ts-jest/dist/types').InitialOptionsTsJest} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  moduleFileExtensions: ['js', 'ts', 'tsx'],
  rootDir: '.',
  testRegex: '.test.ts$',
  transform: {
    '^.+\\.ts$': 'ts-jest',
    '^.+\\.tsx$': 'ts-jest',
  },
  moduleNameMapper: {
    '^@backend(.*)$': '<rootDir>/backend$1',
    '^@shared(.*)$': '<rootDir>/shared$1',
    '^@web(.*)$': '<rootDir>/web$1',
  },
};
