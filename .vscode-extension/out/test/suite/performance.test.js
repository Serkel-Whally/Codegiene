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
const assert = __importStar(require("assert"));
const vscode = __importStar(require("vscode"));
const codegieneProvider_1 = require("../../codegieneProvider");
const codegieneService_1 = require("../../codegieneService");
const configManager_1 = require("../../configManager");
suite('Codegiene Performance Test Suite', () => {
    let codegieneProvider;
    let codegieneService;
    let configManager;
    let mockExtensionUri;
    let performanceResults = [];
    suiteSetup(() => {
        mockExtensionUri = vscode.Uri.file(__dirname);
        codegieneProvider = new codegieneProvider_1.CodegieneProvider(mockExtensionUri);
        codegieneService = new codegieneService_1.CodegieneService();
        configManager = configManager_1.ConfigManager.getInstance();
    });
    suiteTeardown(() => {
        // Log performance results
        console.log('\n=== PERFORMANCE TEST RESULTS ===');
        performanceResults.forEach(result => {
            console.log(`${result.name}:`);
            console.log(`  Average Duration: ${result.averageDuration.toFixed(2)}ms`);
            console.log(`  Min Duration: ${result.minDuration.toFixed(2)}ms`);
            console.log(`  Max Duration: ${result.maxDuration.toFixed(2)}ms`);
            console.log(`  Memory Peak: ${(result.memoryPeak / 1024 / 1024).toFixed(2)}MB`);
        });
        console.log('================================\n');
    });
    function measurePerformance(operation, fn) {
        return new Promise(async (resolve) => {
            const startTime = performance.now();
            const startMemory = process.memoryUsage();
            try {
                const result = await fn();
                const endTime = performance.now();
                const endMemory = process.memoryUsage();
                const duration = endTime - startTime;
                const memoryUsage = endMemory.heapUsed - startMemory.heapUsed;
                const metrics = {
                    operation,
                    duration,
                    memoryUsage,
                    timestamp: Date.now()
                };
                resolve({ result, metrics });
            }
            catch (error) {
                const endTime = performance.now();
                const metrics = {
                    operation,
                    duration: endTime - startTime,
                    memoryUsage: 0,
                    timestamp: Date.now()
                };
                resolve({ result: error, metrics });
            }
        });
    }
    function createBenchmark(name, metrics) {
        const durations = metrics.map(m => m.duration);
        const memoryUsages = metrics.map(m => m.memoryUsage);
        return {
            name,
            metrics,
            averageDuration: durations.reduce((a, b) => a + b, 0) / durations.length,
            maxDuration: Math.max(...durations),
            minDuration: Math.min(...durations),
            memoryPeak: Math.max(...memoryUsages)
        };
    }
    suite('Provider Performance Tests', () => {
        test('Should handle large issue sets efficiently', async () => {
            const largeIssues = [];
            const issueCount = 1000;
            // Generate large mock dataset
            for (let i = 0; i < issueCount; i++) {
                largeIssues.push({
                    code: `E${i.toString().padStart(3, '0')}`,
                    message: `Performance test issue ${i}`,
                    severity: ['critical', 'high', 'medium', 'low'][i % 4],
                    file_path: `perf-${i}.py`,
                    line: i + 1,
                    column: (i % 50) + 1,
                    analyzer: ['pylint', 'bandit', 'semgrep', 'complexity'][i % 4]
                });
            }
            const metrics = [];
            // Test multiple updates
            for (let run = 0; run < 5; run++) {
                const { metrics: runMetrics } = await measurePerformance(`Update ${run + 1} with ${issueCount} issues`, () => {
                    codegieneProvider.updateIssues(largeIssues);
                    return true;
                });
                metrics.push(runMetrics);
            }
            const benchmark = createBenchmark('Large Issue Set Updates', metrics);
            performanceResults.push(benchmark);
            // Performance assertions
            assert.ok(benchmark.averageDuration < 1000, `Average update time should be < 1000ms, got ${benchmark.averageDuration.toFixed(2)}ms`);
            assert.ok(benchmark.maxDuration < 2000, `Max update time should be < 2000ms, got ${benchmark.maxDuration.toFixed(2)}ms`);
            console.log(`Large issue set performance: ${benchmark.averageDuration.toFixed(2)}ms average`);
        });
        test('Should handle rapid sequential updates efficiently', async () => {
            const metrics = [];
            const updateCount = 10;
            for (let i = 0; i < updateCount; i++) {
                const mockIssues = [{
                        code: `E${i}`,
                        message: `Rapid update ${i}`,
                        severity: 'medium',
                        file_path: `rapid-${i}.py`,
                        line: i + 1,
                        column: 1,
                        analyzer: 'pylint'
                    }];
                const { metrics: runMetrics } = await measurePerformance(`Rapid update ${i + 1}`, () => {
                    codegieneProvider.updateIssues(mockIssues);
                    return true;
                });
                metrics.push(runMetrics);
            }
            const benchmark = createBenchmark('Rapid Sequential Updates', metrics);
            performanceResults.push(benchmark);
            // Performance assertions
            assert.ok(benchmark.averageDuration < 100, `Average rapid update time should be < 100ms, got ${benchmark.averageDuration.toFixed(2)}ms`);
            console.log(`Rapid updates performance: ${benchmark.averageDuration.toFixed(2)}ms average`);
        });
        test('Should handle tree view rendering efficiently', async () => {
            const mockIssues = Array.from({ length: 500 }, (_, i) => ({
                code: `E${i.toString().padStart(3, '0')}`,
                message: `Tree view test issue ${i}`,
                severity: ['critical', 'high', 'medium', 'low'][i % 4],
                file_path: `tree-${i}.py`,
                line: i + 1,
                column: (i % 50) + 1,
                analyzer: ['pylint', 'bandit', 'semgrep', 'complexity'][i % 4]
            }));
            codegieneProvider.updateIssues(mockIssues);
            const metrics = [];
            // Test multiple tree view operations
            for (let run = 0; run < 3; run++) {
                const { metrics: runMetrics } = await measurePerformance(`Tree view operation ${run + 1}`, async () => {
                    const children = await codegieneProvider.getChildren();
                    assert.ok(Array.isArray(children));
                    return children.length;
                });
                metrics.push(runMetrics);
            }
            const benchmark = createBenchmark('Tree View Rendering', metrics);
            performanceResults.push(benchmark);
            // Performance assertions
            assert.ok(benchmark.averageDuration < 500, `Average tree view operation should be < 500ms, got ${benchmark.averageDuration.toFixed(2)}ms`);
            console.log(`Tree view performance: ${benchmark.averageDuration.toFixed(2)}ms average`);
        });
    });
    suite('Service Performance Tests', () => {
        test('Should handle CLI operations efficiently', async () => {
            const metrics = [];
            // Test CLI availability check performance
            for (let run = 0; run < 5; run++) {
                const { metrics: runMetrics } = await measurePerformance(`CLI availability check ${run + 1}`, () => codegieneService.isCodegieneAvailable());
                metrics.push(runMetrics);
            }
            const benchmark = createBenchmark('CLI Availability Checks', metrics);
            performanceResults.push(benchmark);
            // Performance assertions
            assert.ok(benchmark.averageDuration < 50, `Average CLI check should be < 50ms, got ${benchmark.averageDuration.toFixed(2)}ms`);
            console.log(`CLI checks performance: ${benchmark.averageDuration.toFixed(2)}ms average`);
        });
        test('Should handle output parsing efficiently', async () => {
            const largeOutput = JSON.stringify({
                issues: Array.from({ length: 1000 }, (_, i) => ({
                    code: `E${i.toString().padStart(3, '0')}`,
                    message: `Parsing test issue ${i}`,
                    severity: ['critical', 'high', 'medium', 'low'][i % 4],
                    file_path: `parse-${i}.py`,
                    line: i + 1,
                    column: (i % 50) + 1,
                    analyzer: ['pylint', 'bandit', 'semgrep', 'complexity'][i % 4]
                })),
                health_score: 85,
                duration: 2.5,
                files_analyzed: 100
            });
            const metrics = [];
            // Test multiple parsing operations
            for (let run = 0; run < 5; run++) {
                const { metrics: runMetrics } = await measurePerformance(`Output parsing ${run + 1}`, () => codegieneService.parseCLIOutput(largeOutput));
                metrics.push(runMetrics);
            }
            const benchmark = createBenchmark('CLI Output Parsing', metrics);
            performanceResults.push(benchmark);
            // Performance assertions
            assert.ok(benchmark.averageDuration < 100, `Average parsing time should be < 100ms, got ${benchmark.averageDuration.toFixed(2)}ms`);
            console.log(`Output parsing performance: ${benchmark.averageDuration.toFixed(2)}ms average`);
        });
    });
    suite('Configuration Performance Tests', () => {
        test('Should handle configuration updates efficiently', async () => {
            const metrics = [];
            // Test multiple configuration updates
            for (let run = 0; run < 10; run++) {
                const { metrics: runMetrics } = await measurePerformance(`Config update ${run + 1}`, async () => {
                    await configManager.updateConfig({
                        timeout: 300 + run,
                        maxIssues: 100 + run
                    });
                    return true;
                });
                metrics.push(runMetrics);
            }
            const benchmark = createBenchmark('Configuration Updates', metrics);
            performanceResults.push(benchmark);
            // Performance assertions
            assert.ok(benchmark.averageDuration < 200, `Average config update should be < 200ms, got ${benchmark.averageDuration.toFixed(2)}ms`);
            console.log(`Configuration updates performance: ${benchmark.averageDuration.toFixed(2)}ms average`);
        });
        test('Should handle configuration retrieval efficiently', async () => {
            const metrics = [];
            // Test multiple configuration retrievals
            for (let run = 0; run < 20; run++) {
                const { metrics: runMetrics } = await measurePerformance(`Config retrieval ${run + 1}`, () => configManager.getConfig());
                metrics.push(runMetrics);
            }
            const benchmark = createBenchmark('Configuration Retrieval', metrics);
            performanceResults.push(benchmark);
            // Performance assertions
            assert.ok(benchmark.averageDuration < 10, `Average config retrieval should be < 10ms, got ${benchmark.averageDuration.toFixed(2)}ms`);
            console.log(`Configuration retrieval performance: ${benchmark.averageDuration.toFixed(2)}ms average`);
        });
    });
    suite('Memory Performance Tests', () => {
        test('Should maintain consistent memory usage', async () => {
            const initialMemory = process.memoryUsage();
            const memorySnapshots = [];
            // Perform multiple operations to test memory consistency
            for (let i = 0; i < 100; i++) {
                const mockIssues = [{
                        code: `E${i}`,
                        message: `Memory test issue ${i}`,
                        severity: 'medium',
                        file_path: `memory-${i}.py`,
                        line: i + 1,
                        column: 1,
                        analyzer: 'pylint'
                    }];
                codegieneProvider.updateIssues(mockIssues);
                if (i % 10 === 0) {
                    const currentMemory = process.memoryUsage();
                    memorySnapshots.push(currentMemory.heapUsed);
                }
            }
            const finalMemory = process.memoryUsage();
            const memoryGrowth = finalMemory.heapUsed - initialMemory.heapUsed;
            // Memory assertions
            assert.ok(memoryGrowth < 50 * 1024 * 1024, `Memory growth should be < 50MB, got ${(memoryGrowth / 1024 / 1024).toFixed(2)}MB`);
            console.log(`Memory growth: ${(memoryGrowth / 1024 / 1024).toFixed(2)}MB`);
            // Check for memory leaks (memory should stabilize)
            const recentSnapshots = memorySnapshots.slice(-5);
            const memoryVariance = Math.max(...recentSnapshots) - Math.min(...recentSnapshots);
            assert.ok(memoryVariance < 10 * 1024 * 1024, `Memory should stabilize, variance: ${(memoryVariance / 1024 / 1024).toFixed(2)}MB`);
        });
        test('Should handle garbage collection efficiently', async () => {
            const initialMemory = process.memoryUsage();
            // Create and dispose of many objects
            for (let i = 0; i < 1000; i++) {
                const mockIssues = Array.from({ length: 100 }, (_, j) => ({
                    code: `E${i}-${j}`,
                    message: `GC test issue ${i}-${j}`,
                    severity: 'low',
                    file_path: `gc-${i}-${j}.py`,
                    line: i + 1,
                    column: j + 1,
                    analyzer: 'pylint'
                }));
                codegieneProvider.updateIssues(mockIssues);
                // Force garbage collection if available
                if (global.gc) {
                    global.gc();
                }
            }
            const finalMemory = process.memoryUsage();
            const memoryGrowth = finalMemory.heapUsed - initialMemory.heapUsed;
            // Memory assertions
            assert.ok(memoryGrowth < 100 * 1024 * 1024, `Memory growth after GC should be < 100MB, got ${(memoryGrowth / 1024 / 1024).toFixed(2)}MB`);
            console.log(`Memory growth after GC: ${(memoryGrowth / 1024 / 1024).toFixed(2)}MB`);
        });
    });
    suite('Stress Tests', () => {
        test('Should handle concurrent operations', async () => {
            const concurrentOperations = 10;
            const operationPromises = [];
            for (let i = 0; i < concurrentOperations; i++) {
                const promise = measurePerformance(`Concurrent operation ${i + 1}`, async () => {
                    const mockIssues = [{
                            code: `E${i}`,
                            message: `Concurrent test issue ${i}`,
                            severity: 'high',
                            file_path: `concurrent-${i}.py`,
                            line: i + 1,
                            column: 1,
                            analyzer: 'pylint'
                        }];
                    codegieneProvider.updateIssues(mockIssues);
                    await codegieneProvider.getChildren();
                    return true;
                });
                operationPromises.push(promise.then(result => result.metrics));
            }
            const results = await Promise.all(operationPromises);
            const benchmark = createBenchmark('Concurrent Operations', results);
            performanceResults.push(benchmark);
            // Performance assertions
            assert.ok(benchmark.averageDuration < 500, `Average concurrent operation should be < 500ms, got ${benchmark.averageDuration.toFixed(2)}ms`);
            assert.ok(benchmark.maxDuration < 1000, `Max concurrent operation should be < 1000ms, got ${benchmark.maxDuration.toFixed(2)}ms`);
            console.log(`Concurrent operations performance: ${benchmark.averageDuration.toFixed(2)}ms average`);
        });
        test('Should handle extended operation periods', async () => {
            const operationCount = 1000;
            const metrics = [];
            for (let i = 0; i < operationCount; i++) {
                if (i % 100 === 0) {
                    const { metrics: runMetrics } = await measurePerformance(`Extended operation ${i + 1}`, () => {
                        const mockIssues = [{
                                code: `E${i}`,
                                message: `Extended test issue ${i}`,
                                severity: 'medium',
                                file_path: `extended-${i}.py`,
                                line: i + 1,
                                column: 1,
                                analyzer: 'pylint'
                            }];
                        codegieneProvider.updateIssues(mockIssues);
                        return true;
                    });
                    metrics.push(runMetrics);
                }
                else {
                    // Light operations
                    const mockIssues = [{
                            code: `E${i}`,
                            message: `Light test issue ${i}`,
                            severity: 'low',
                            file_path: `light-${i}.py`,
                            line: i + 1,
                            column: 1,
                            analyzer: 'pylint'
                        }];
                    codegieneProvider.updateIssues(mockIssues);
                }
            }
            const benchmark = createBenchmark('Extended Operations', metrics);
            performanceResults.push(benchmark);
            // Performance assertions
            assert.ok(benchmark.averageDuration < 200, `Average extended operation should be < 200ms, got ${benchmark.averageDuration.toFixed(2)}ms`);
            console.log(`Extended operations performance: ${benchmark.averageDuration.toFixed(2)}ms average`);
        });
    });
    suite('Performance Thresholds', () => {
        test('Should meet all performance requirements', () => {
            // Check if all benchmarks meet requirements
            const failedBenchmarks = performanceResults.filter(benchmark => {
                const requirements = getPerformanceRequirements(benchmark.name);
                return !meetsRequirements(benchmark, requirements);
            });
            if (failedBenchmarks.length > 0) {
                console.error('Failed performance benchmarks:');
                failedBenchmarks.forEach(benchmark => {
                    const requirements = getPerformanceRequirements(benchmark.name);
                    console.error(`  ${benchmark.name}:`);
                    console.error(`    Required: < ${requirements.maxDuration}ms, Got: ${benchmark.averageDuration.toFixed(2)}ms`);
                });
            }
            assert.strictEqual(failedBenchmarks.length, 0, 'All performance benchmarks should meet requirements');
        });
    });
});
function getPerformanceRequirements(benchmarkName) {
    const requirements = {
        'Large Issue Set Updates': { maxDuration: 1000, maxMemory: 100 * 1024 * 1024 },
        'Rapid Sequential Updates': { maxDuration: 100, maxMemory: 50 * 1024 * 1024 },
        'Tree View Rendering': { maxDuration: 500, maxMemory: 75 * 1024 * 1024 },
        'CLI Availability Checks': { maxDuration: 50, maxMemory: 25 * 1024 * 1024 },
        'CLI Output Parsing': { maxDuration: 100, maxMemory: 50 * 1024 * 1024 },
        'Configuration Updates': { maxDuration: 200, maxMemory: 50 * 1024 * 1024 },
        'Configuration Retrieval': { maxDuration: 10, maxMemory: 25 * 1024 * 1024 },
        'Concurrent Operations': { maxDuration: 500, maxMemory: 100 * 1024 * 1024 },
        'Extended Operations': { maxDuration: 200, maxMemory: 75 * 1024 * 1024 }
    };
    return requirements[benchmarkName] || { maxDuration: 1000, maxMemory: 100 * 1024 * 1024 };
}
function meetsRequirements(benchmark, requirements) {
    return benchmark.averageDuration < requirements.maxDuration &&
        benchmark.memoryPeak < requirements.maxMemory;
}
//# sourceMappingURL=performance.test.js.map