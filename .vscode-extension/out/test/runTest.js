"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
const path = __importStar(require("path"));
const test_electron_1 = require("@vscode/test-electron");
async function main() {
    try {
        // Parse command line arguments
        const args = process.argv.slice(2);
        const options = {};
        for (let i = 0; i < args.length; i++) {
            const arg = args[i];
            switch (arg) {
                case '--suite':
                    options.suite = args[++i];
                    break;
                case '--pattern':
                    options.pattern = args[++i];
                    break;
                case '--watch':
                    options.watch = true;
                    break;
                case '--coverage':
                    options.coverage = true;
                    break;
                case '--verbose':
                    options.verbose = true;
                    break;
                case '--help':
                    showHelp();
                    return;
                default:
                    if (arg.startsWith('--')) {
                        console.warn(`Unknown option: ${arg}`);
                    }
            }
        }
        if (options.verbose) {
            console.log('Test Options:', options);
        }
        // The folder containing the Extension Manifest package.json
        const extensionDevelopmentPath = path.resolve(__dirname, '../../');
        // The path to test runner
        const extensionTestsPath = path.resolve(__dirname, './suite');
        // Determine which test files to run based on suite
        let testFiles = [];
        if (options.suite) {
            switch (options.suite.toLowerCase()) {
                case 'unit':
                    testFiles = ['extension.test.ts', 'services.test.ts'];
                    break;
                case 'integration':
                    testFiles = ['extension.test.ts'];
                    break;
                case 'ui':
                    testFiles = ['ui.test.ts'];
                    break;
                case 'performance':
                    testFiles = ['ui.test.ts']; // Performance tests are in UI suite
                    break;
                case 'all':
                    testFiles = ['extension.test.ts', 'services.test.ts', 'ui.test.ts'];
                    break;
                default:
                    console.warn(`Unknown test suite: ${options.suite}`);
                    testFiles = ['extension.test.ts', 'services.test.ts', 'ui.test.ts'];
            }
        }
        else {
            // Default: run all tests
            testFiles = ['extension.test.ts', 'services.test.ts', 'ui.test.ts'];
        }
        if (options.verbose) {
            console.log('Running test files:', testFiles);
        }
        // Set environment variables for tests
        process.env.TEST_SUITE = options.suite || 'all';
        process.env.TEST_PATTERN = options.pattern || '';
        process.env.TEST_WATCH = options.watch ? 'true' : 'false';
        process.env.TEST_COVERAGE = options.coverage ? 'true' : 'false';
        // Download VS Code, unzip it and run the integration test
        await (0, test_electron_1.runTests)({
            extensionDevelopmentPath,
            extensionTestsPath,
            launchArgs: [
                '--disable-extensions',
                '--disable-gpu',
                '--disable-workspace-trust',
                '--disable-telemetry'
            ]
        });
        if (options.verbose) {
            console.log('All tests completed successfully');
        }
    }
    catch (err) {
        console.error('Failed to run tests:', err);
        process.exit(1);
    }
}
function showHelp() {
    console.log(`
Codegiene Extension Test Runner

Usage: npm test [options]

Options:
  --suite <suite>     Test suite to run (unit, integration, ui, performance, all)
  --pattern <pattern> Filter tests by pattern
  --watch            Run tests in watch mode
  --coverage         Run tests with coverage
  --verbose          Enable verbose output
  --help             Show this help message

Examples:
  npm test                           # Run all tests
  npm run test:unit                 # Run unit tests only
  npm run test:integration          # Run integration tests only
  npm run test:ui                   # Run UI tests only
  npm run test:performance          # Run performance tests only
  npm run test:coverage             # Run tests with coverage
  npm run test:watch                # Run tests in watch mode

Test Suites:
  unit         - Service layer and utility tests
  integration  - Extension integration tests
  ui           - User interface component tests
  performance  - Performance and load tests
  all          - All test suites (default)
`);
}
// Handle process signals
process.on('SIGINT', () => {
    console.log('\nTest run interrupted by user');
    process.exit(0);
});
process.on('SIGTERM', () => {
    console.log('\nTest run terminated');
    process.exit(0);
});
// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
    process.exit(1);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});
main();
//# sourceMappingURL=runTest.js.map