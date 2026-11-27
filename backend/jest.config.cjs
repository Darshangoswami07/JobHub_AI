/** Jest runs the HTTP-level API tests only; Vitest keeps the existing unit/DB suite. */
module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/api/**/*.test.js"],
  globalSetup: "<rootDir>/tests/api/globalSetup.cjs",
  globalTeardown: "<rootDir>/tests/api/globalTeardown.cjs",
  maxWorkers: 1,
  testTimeout: 30000,
  collectCoverageFrom: [
    "app.js",
    "controllers/user.controller.js",
    "controllers/job.controller.js",
    "controllers_new/resumeCheckController.js",
    "middlewares/*.js",
    "services/aiService.js",
  ],
  coverageDirectory: "coverage/jest",
};
