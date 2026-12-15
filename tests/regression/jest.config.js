module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: './',
  testMatch: ['**/__tests__/**/*.test.ts'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', { tsconfig: { rootDir: '.' } }],
  },
  collectCoverageFrom: ['../../backend/**/*.py'],
  coverageDirectory: '../../coverage',
  verbose: true,
};
