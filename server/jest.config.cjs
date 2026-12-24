const path = require('node:path');
process.env.MONGOMS_DOWNLOAD_DIR = path.join(__dirname, 'node_modules/.cache/mongodb-memory-server');
module.exports = {
  globalSetup: '<rootDir>/tests/prepareDatabase.cjs',
  testEnvironment: 'node',
  roots: ['<rootDir>/.test-dist/tests'],
  testMatch: ['**/*.test.js'],
  testTimeout: 60000,
  clearMocks: true
};
