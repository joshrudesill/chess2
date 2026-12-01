const nextJest = require("next/jest");

const createJestConfig = nextJest({ dir: "./" });

/** @type {import('jest').Config} */
const customJestConfig = {
  testEnvironment: "jest-environment-jsdom",
  testMatch: ["<rootDir>/__tests__/**/*.test.js"],
  moduleNameMapper: {
    // The real socket module opens a socket.io connection on import;
    // replace any relative "../socket" style import with a jest mock.
    "^(\\.\\./)+socket$": "<rootDir>/test-utils/socketMock.js",
  },
};

module.exports = createJestConfig(customJestConfig);
