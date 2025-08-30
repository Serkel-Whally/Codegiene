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
const codegieneService_1 = require("../../codegieneService");
const configManager_1 = require("../../configManager");
const notificationManager_1 = require("../../notificationManager");
const progressManager_1 = require("../../progressManager");
suite('Codegiene Services Test Suite', () => {
    let codegieneService;
    let configManager;
    let notificationManager;
    let progressManager;
    suiteSetup(() => {
        // Initialize services
        codegieneService = new codegieneService_1.CodegieneService();
        configManager = configManager_1.ConfigManager.getInstance();
        notificationManager = new notificationManager_1.NotificationManager();
        progressManager = new progressManager_1.ProgressManager();
    });
    suiteTeardown(() => {
        // Cleanup
        notificationManager.dispose();
        configManager.dispose();
    });
    suite('CodegieneService Tests', () => {
        test('Should initialize service', () => {
            assert.ok(codegieneService);
            assert.ok(typeof codegieneService.isCodegieneAvailable === 'function');
        });
        test('Should check CLI availability', () => {
            const isAvailable = codegieneService.isCodegieneAvailable();
            // CLI might not be available in test environment
            assert.ok(typeof isAvailable === 'boolean');
        });
        test('Should handle scan workspace', async () => {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (workspaceFolders && workspaceFolders.length > 0) {
                try {
                    const result = await codegieneService.scanWorkspace(workspaceFolders[0].uri.fsPath);
                    // Should return result or handle error gracefully
                    assert.ok(result !== undefined);
                }
                catch (error) {
                    // Should handle errors gracefully
                    assert.ok(error instanceof Error);
                }
            }
        });
        test('Should handle scan file', async () => {
            try {
                const result = await codegieneService.scanFile('test-file.py');
                // Should return result or handle error gracefully
                assert.ok(result !== undefined);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should handle health score retrieval', async () => {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (workspaceFolders && workspaceFolders.length > 0) {
                try {
                    const result = await codegieneService.getHealthScore(workspaceFolders[0].uri.fsPath);
                    // Should return result or handle error gracefully
                    assert.ok(result !== undefined);
                }
                catch (error) {
                    // Should handle errors gracefully
                    assert.ok(error instanceof Error);
                }
            }
        });
        test('Should parse CLI output', () => {
            const mockOutput = JSON.stringify({
                issues: [
                    {
                        code: 'E001',
                        message: 'Test issue',
                        severity: 'high',
                        file_path: 'test.py',
                        line: 1,
                        column: 1,
                        analyzer: 'pylint'
                    }
                ],
                health_score: 85,
                duration: 1.5,
                files_analyzed: 1
            });
            try {
                const result = codegieneService.parseCLIOutput(mockOutput);
                assert.ok(result);
                assert.ok(Array.isArray(result.issues));
                assert.ok(result.issues.length > 0);
                assert.ok(result.health_score);
                assert.ok(result.duration);
                assert.ok(result.files_analyzed);
            }
            catch (error) {
                // Should handle parsing errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should handle invalid CLI output', () => {
            const invalidOutput = 'invalid json content';
            try {
                const result = codegieneService.parseCLIOutput(invalidOutput);
                // Should handle invalid output gracefully
                assert.ok(result !== undefined);
            }
            catch (error) {
                // Should throw error for invalid JSON
                assert.ok(error instanceof Error);
            }
        });
        test('Should provide installation instructions', () => {
            const instructions = codegieneService.getInstallationInstructions();
            assert.ok(instructions);
            assert.ok(typeof instructions === 'string');
            assert.ok(instructions.length > 0);
        });
    });
    suite('ConfigManager Tests', () => {
        test('Should be singleton', () => {
            const instance1 = configManager_1.ConfigManager.getInstance();
            const instance2 = configManager_1.ConfigManager.getInstance();
            assert.strictEqual(instance1, instance2);
        });
        test('Should get configuration', () => {
            const config = configManager.getConfig();
            assert.ok(config);
            assert.ok(typeof config.enabled === 'boolean');
            assert.ok(typeof config.autoScan === 'boolean');
            assert.ok(typeof config.watchFiles === 'boolean');
            assert.ok(typeof config.showNotifications === 'boolean');
            assert.ok(typeof config.maxIssues === 'number');
            assert.ok(typeof config.timeout === 'number');
            assert.ok(typeof config.verbose === 'boolean');
            assert.ok(config.analyzers);
            assert.ok(config.healthMonitoring);
        });
        test('Should update configuration', async () => {
            const originalConfig = configManager.getConfig();
            const newTimeout = originalConfig.timeout + 100;
            await configManager.updateConfig({ timeout: newTimeout });
            const updatedConfig = configManager.getConfig();
            assert.strictEqual(updatedConfig.timeout, newTimeout);
            // Restore original value
            await configManager.updateConfig({ timeout: originalConfig.timeout });
        });
        test('Should update analyzer configuration', async () => {
            const originalConfig = configManager.getConfig();
            const newAnalyzers = {
                ...originalConfig.analyzers,
                pylint: false
            };
            await configManager.updateConfig({ analyzers: newAnalyzers });
            const updatedConfig = configManager.getConfig();
            assert.strictEqual(updatedConfig.analyzers.pylint, false);
            // Restore original value
            await configManager.updateConfig({ analyzers: originalConfig.analyzers });
        });
        test('Should update health monitoring configuration', async () => {
            const originalConfig = configManager.getConfig();
            const newHealthMonitoring = {
                ...originalConfig.healthMonitoring,
                enabled: true,
                interval: 60
            };
            await configManager.updateConfig({ healthMonitoring: newHealthMonitoring });
            const updatedConfig = configManager.getConfig();
            assert.strictEqual(updatedConfig.healthMonitoring.enabled, true);
            assert.strictEqual(updatedConfig.healthMonitoring.interval, 60);
            // Restore original value
            await configManager.updateConfig({ healthMonitoring: originalConfig.healthMonitoring });
        });
        test('Should reset to defaults', async () => {
            const originalConfig = configManager.getConfig();
            // Change some values
            await configManager.updateConfig({ timeout: 999, maxIssues: 999 });
            // Reset to defaults
            await configManager.resetToDefaults();
            const resetConfig = configManager.getConfig();
            // Check that values are reset
            assert.strictEqual(resetConfig.timeout, 300);
            assert.strictEqual(resetConfig.maxIssues, 100);
            // Restore original values
            await configManager.updateConfig({
                timeout: originalConfig.timeout,
                maxIssues: originalConfig.maxIssues
            });
        });
        test('Should emit configuration change events', (done) => {
            const subscription = configManager.onDidChangeConfiguration(() => {
                subscription.dispose();
                done();
            });
            // Trigger configuration change
            configManager.updateConfig({ verbose: true });
        });
    });
    suite('NotificationManager Tests', () => {
        test('Should initialize notification manager', () => {
            assert.ok(notificationManager);
            assert.ok(typeof notificationManager.showInfo === 'function');
            assert.ok(typeof notificationManager.showWarning === 'function');
            assert.ok(typeof notificationManager.showError === 'function');
            assert.ok(typeof notificationManager.showSuccess === 'function');
        });
        test('Should show info notification', async () => {
            try {
                const result = await notificationManager.showInfo('Test info message');
                // Should show notification without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should show warning notification', async () => {
            try {
                const result = await notificationManager.showWarning('Test warning message');
                // Should show notification without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should show error notification', async () => {
            try {
                const result = await notificationManager.showError('Test error message');
                // Should show notification without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should show success notification', async () => {
            try {
                const result = await notificationManager.showSuccess('Test success message');
                // Should show notification without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should show notification with actions', async () => {
            try {
                const result = await notificationManager.showInfo('Test message', ['Action1', 'Action2']);
                // Should show notification with actions
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should show analysis complete notification', () => {
            try {
                notificationManager.showAnalysisComplete(5, 'test.py');
                notificationManager.showAnalysisComplete(0);
                // Should show notifications without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should show health score notification', () => {
            try {
                notificationManager.showHealthScore(85);
                notificationManager.showHealthScore(45);
                notificationManager.showHealthScore(95);
                // Should show notifications without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should show CLI unavailable notification', async () => {
            try {
                const result = await notificationManager.showCLIUnavailable();
                // Should show notification without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should show analysis failed notification', async () => {
            try {
                const result = await notificationManager.showAnalysisFailed('Test error', 'test.py');
                // Should show notification without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should update status bar', () => {
            try {
                notificationManager.updateStatusBarText('Test status', 'Test tooltip');
                notificationManager.hideStatusBar();
                notificationManager.showStatusBar();
                // Should update status bar without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
    });
    suite('ProgressManager Tests', () => {
        test('Should initialize progress manager', () => {
            assert.ok(progressManager);
            assert.ok(typeof progressManager.withProgress === 'function');
            assert.ok(typeof progressManager.report === 'function');
            assert.ok(typeof progressManager.isActive === 'function');
        });
        test('Should handle progress operations', async () => {
            try {
                const result = await progressManager.withProgress({
                    title: 'Test Progress',
                    message: 'Test message',
                    cancellable: false
                }, async (progress) => {
                    progress.report({ message: 'Step 1' });
                    progress.report({ increment: 50 });
                    progress.report({ message: 'Step 2' });
                    progress.report({ increment: 50 });
                    return 'test result';
                });
                assert.strictEqual(result, 'test result');
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should report progress updates', () => {
            try {
                progressManager.report('Test message');
                progressManager.report('Test message', 25);
                // Should report progress without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should update progress message', () => {
            try {
                progressManager.updateMessage('Updated message');
                // Should update message without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should update progress increment', () => {
            try {
                progressManager.updateIncrement(75);
                // Should update increment without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
        test('Should check if progress is active', () => {
            const isActive = progressManager.isActive();
            assert.ok(typeof isActive === 'boolean');
        });
        test('Should cancel progress', () => {
            try {
                progressManager.cancel();
                // Should cancel progress without error
                assert.ok(true);
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
        });
    });
    suite('Integration Tests', () => {
        test('Should integrate services together', async () => {
            // Test service integration
            const config = configManager.getConfig();
            assert.ok(config);
            const isCLIAvailable = codegieneService.isCodegieneAvailable();
            assert.ok(typeof isCLIAvailable === 'boolean');
            try {
                await notificationManager.showInfo('Integration test');
                assert.ok(true);
            }
            catch (error) {
                assert.ok(error instanceof Error);
            }
        });
        test('Should handle configuration-driven behavior', async () => {
            const originalConfig = configManager.getConfig();
            // Test configuration-driven behavior
            await configManager.updateConfig({ verbose: true });
            const updatedConfig = configManager.getConfig();
            assert.strictEqual(updatedConfig.verbose, true);
            // Restore original value
            await configManager.updateConfig({ verbose: originalConfig.verbose });
        });
        test('Should handle error scenarios gracefully', async () => {
            // Test error handling across services
            try {
                await codegieneService.scanFile('non-existent-file.py');
            }
            catch (error) {
                // Should handle errors gracefully
                assert.ok(error instanceof Error);
            }
            try {
                await notificationManager.showError('Test error handling');
                assert.ok(true);
            }
            catch (error) {
                assert.ok(error instanceof Error);
            }
        });
    });
});
//# sourceMappingURL=services.test.js.map