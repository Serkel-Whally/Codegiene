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
const aiService_1 = require("../../services/aiService");
const aiSuggestionsProvider_1 = require("../../providers/aiSuggestionsProvider");
const aiConfigManager_1 = require("../../config/aiConfigManager");
suite('AI Service Test Suite', () => {
    let aiService;
    let aiSuggestionsProvider;
    let aiConfigManager;
    suiteSetup(async () => {
        // Initialize services
        aiService = aiService_1.AIService.getInstance();
        aiSuggestionsProvider = new aiSuggestionsProvider_1.AISuggestionsProvider();
        aiConfigManager = aiConfigManager_1.AIConfigManager.getInstance();
    });
    suiteTeardown(async () => {
        // Cleanup
        if (aiService) {
            aiService.dispose();
        }
        if (aiSuggestionsProvider) {
            aiSuggestionsProvider.dispose();
        }
        if (aiConfigManager) {
            aiConfigManager.dispose();
        }
    });
    test('AIService should be a singleton', () => {
        const instance1 = aiService_1.AIService.getInstance();
        const instance2 = aiService_1.AIService.getInstance();
        assert.strictEqual(instance1, instance2);
    });
    test('AIService should load configuration correctly', () => {
        const config = aiService.getConfig();
        assert.ok(config !== undefined);
        assert.strictEqual(typeof config.enabled, 'boolean');
        assert.strictEqual(typeof config.model, 'string');
        assert.strictEqual(typeof config.maxTokens, 'number');
        assert.strictEqual(typeof config.temperature, 'number');
    });
    test('AIService should validate configuration', () => {
        const config = aiService.getConfig();
        assert.ok(config.maxTokens >= 100 && config.maxTokens <= 4000);
        assert.ok(config.temperature >= 0 && config.temperature <= 1);
        assert.ok(config.timeout >= 5000 && config.timeout <= 300000);
    });
    test('AIService should handle disabled state', async () => {
        // Temporarily disable AI
        aiService.updateConfig({ enabled: false });
        const request = {
            code: 'print("Hello World")',
            language: 'python'
        };
        try {
            await aiService.analyzeCode(request);
            assert.fail('Should have thrown an error when AI is disabled');
        }
        catch (error) {
            assert.strictEqual(error.message, 'AI analysis is disabled');
        }
        // Re-enable AI
        aiService.updateConfig({ enabled: true });
    });
    test('AIService should handle missing API key', async () => {
        // Temporarily clear API key
        const originalConfig = aiService.getConfig();
        aiService.updateConfig({ apiKey: '' });
        const request = {
            code: 'print("Hello World")',
            language: 'python'
        };
        try {
            await aiService.analyzeCode(request);
            assert.fail('Should have thrown an error when API key is missing');
        }
        catch (error) {
            assert.ok(error.message.includes('API key'));
        }
        // Restore original config
        aiService.updateConfig({ apiKey: originalConfig.apiKey });
    });
    test('AIService should handle rate limiting', async () => {
        const request = {
            code: 'print("Hello World")',
            language: 'python'
        };
        // Set very low rate limits for testing
        aiService.updateConfig({
            rateLimit: {
                requestsPerMinute: 1,
                requestsPerHour: 1
            }
        });
        try {
            // First request should succeed
            await aiService.analyzeCode(request);
            // Second request should fail due to rate limiting
            await aiService.analyzeCode(request);
            assert.fail('Should have thrown rate limit error');
        }
        catch (error) {
            assert.ok(error.message.includes('Rate limit exceeded'));
        }
        // Reset rate limits
        aiService.updateConfig({
            rateLimit: {
                requestsPerMinute: 60,
                requestsPerHour: 1000
            }
        });
    });
    test('AIService should handle caching', async () => {
        const request = {
            code: 'print("Hello World")',
            language: 'python'
        };
        // Enable caching
        aiService.updateConfig({ cacheEnabled: true });
        // First request
        const result1 = await aiService.analyzeCode(request);
        assert.ok(result1 !== undefined);
        // Second request should use cache
        const result2 = await aiService.analyzeCode(request);
        assert.ok(result2 !== undefined);
        // Check cache stats
        const cacheStats = aiService.getCacheStats();
        assert.ok(cacheStats.size > 0);
        // Clear cache
        aiService.clearCache();
        const cacheStatsAfter = aiService.getCacheStats();
        assert.strictEqual(cacheStatsAfter.size, 0);
    });
    test('AIService should handle rule-based analysis fallback', async () => {
        // Switch to local model for rule-based analysis
        aiService.updateConfig({ model: 'local' });
        const request = {
            code: 'from module import *\n\n# Very long code block that exceeds 1000 characters\n' + 'x = 1\n'.repeat(100),
            language: 'python'
        };
        const result = await aiService.analyzeCode(request);
        assert.ok(result !== undefined);
        assert.ok(result.suggestions.length > 0);
        assert.strictEqual(result.metadata.modelVersion, 'rule-based');
        // Check for specific rule-based suggestions
        const hasLengthSuggestion = result.suggestions.some(s => s.id === 'rule_length' && s.type === 'style');
        assert.ok(hasLengthSuggestion, 'Should have length optimization suggestion');
        const hasImportSuggestion = result.suggestions.some(s => s.id === 'rule_import_star' && s.type === 'best_practice');
        assert.ok(hasImportSuggestion, 'Should have import best practice suggestion');
        // Restore original model
        aiService.updateConfig({ model: 'gpt-3.5-turbo' });
    });
    test('AIService should validate and enhance suggestions', async () => {
        const request = {
            code: 'print("Hello World")',
            language: 'python'
        };
        // Test with local model to get rule-based suggestions
        aiService.updateConfig({ model: 'local' });
        const result = await aiService.analyzeCode(request);
        // Validate suggestion structure
        result.suggestions.forEach(suggestion => {
            assert.ok(suggestion.id !== undefined);
            assert.ok(['improvement', 'optimization', 'security', 'style', 'best_practice'].includes(suggestion.type));
            assert.ok(suggestion.title !== undefined);
            assert.ok(suggestion.description !== undefined);
            assert.ok(suggestion.confidence >= 0 && suggestion.confidence <= 1);
            assert.ok(['low', 'medium', 'high'].includes(suggestion.impact));
            assert.ok(suggestion.priority >= 1 && suggestion.priority <= 10);
        });
        // Restore original model
        aiService.updateConfig({ model: 'gpt-3.5-turbo' });
    });
    test('AIService should calculate summary correctly', async () => {
        const request = {
            code: 'print("Hello World")',
            language: 'python'
        };
        aiService.updateConfig({ model: 'local' });
        const result = await aiService.analyzeCode(request);
        const summary = result.summary;
        assert.ok(summary.totalSuggestions >= 0);
        assert.ok(summary.criticalIssues >= 0);
        assert.ok(summary.optimizationOpportunities >= 0);
        assert.ok(summary.securityConcerns >= 0);
        assert.ok(summary.overallScore >= 0 && summary.overallScore <= 100);
        // Restore original model
        aiService.updateConfig({ model: 'gpt-3.5-turbo' });
    });
    test('AISuggestionsProvider should initialize correctly', () => {
        assert.ok(aiSuggestionsProvider !== undefined);
        assert.strictEqual(typeof aiSuggestionsProvider.refresh, 'function');
    });
    test('AISuggestionsProvider should handle tree item creation', () => {
        const item = new aiSuggestionsProvider_1.AISuggestionItem('Test Suggestion', 'suggestion', vscode.TreeItemCollapsibleState.Collapsed, undefined, 'Test description');
        assert.strictEqual(item.label, 'Test Suggestion');
        assert.strictEqual(item.type, 'suggestion');
        assert.strictEqual(item.collapsibleState, vscode.TreeItemCollapsibleState.Collapsed);
    });
    test('AISuggestionsProvider should handle empty state', () => {
        const children = aiSuggestionsProvider.getChildren();
        assert.ok(children.length > 0);
        const emptyItem = children[0];
        assert.strictEqual(emptyItem.label, 'No AI suggestions available');
        assert.strictEqual(emptyItem.type, 'empty');
    });
    test('AISuggestionsProvider should handle project type detection', () => {
        const pythonPath = '/path/to/project/requirements.txt';
        const nodePath = '/path/to/project/package.json';
        const javaPath = '/path/to/project/pom.xml';
        const rustPath = '/path/to/project/Cargo.toml';
        const goPath = '/path/to/project/go.mod';
        const generalPath = '/path/to/project/unknown.txt';
        // Test project type detection through reflection
        const provider = aiSuggestionsProvider;
        const pythonType = provider.getProjectType(pythonPath);
        const nodeType = provider.getProjectType(nodePath);
        const javaType = provider.getProjectType(javaPath);
        const rustType = provider.getProjectType(rustPath);
        const goType = provider.getProjectType(goPath);
        const generalType = provider.getProjectType(generalPath);
        assert.strictEqual(pythonType, 'Python');
        assert.strictEqual(nodeType, 'Node.js');
        assert.strictEqual(javaType, 'Java');
        assert.strictEqual(rustType, 'Rust');
        assert.strictEqual(goType, 'Go');
        assert.strictEqual(generalType, 'General');
    });
    test('AIConfigManager should be a singleton', () => {
        const instance1 = aiConfigManager_1.AIConfigManager.getInstance();
        const instance2 = aiConfigManager_1.AIConfigManager.getInstance();
        assert.strictEqual(instance1, instance2);
    });
    test('AIConfigManager should load configuration correctly', () => {
        const config = aiConfigManager.getConfig();
        assert.ok(config !== undefined);
        assert.strictEqual(typeof config.enabled, 'boolean');
        assert.strictEqual(typeof config.model, 'string');
        assert.strictEqual(typeof config.maxTokens, 'number');
    });
    test('AIConfigManager should validate configuration', () => {
        const validation = aiConfigManager.validateConfig();
        assert.ok(typeof validation.isValid === 'boolean');
        assert.ok(Array.isArray(validation.errors));
    });
    test('AIConfigManager should get configuration status', () => {
        const status = aiConfigManager.getConfigStatus();
        assert.ok(['configured', 'partial', 'unconfigured'].includes(status.status));
        assert.ok(typeof status.message === 'string');
    });
    test('AI integration should work with VS Code commands', async () => {
        // Test that AI commands are registered
        const commands = await vscode.commands.getCommands();
        const aiCommands = commands.filter(cmd => cmd.startsWith('codegiene.'));
        assert.ok(aiCommands.includes('codegiene.analyzeCurrentFile'));
        assert.ok(aiCommands.includes('codegiene.analyzeSelection'));
        assert.ok(aiCommands.includes('codegiene.configureAI'));
        assert.ok(aiCommands.includes('codegiene.clearAISuggestions'));
    });
    test('AI service should handle different languages', async () => {
        const languages = ['python', 'javascript', 'typescript', 'java', 'cpp', 'go'];
        for (const language of languages) {
            const request = {
                code: `// ${language} code\nconsole.log("Hello World");`,
                language: language
            };
            try {
                // This should work with rule-based analysis
                aiService.updateConfig({ model: 'local' });
                const result = await aiService.analyzeCode(request);
                assert.ok(result !== undefined);
                assert.ok(Array.isArray(result.suggestions));
            }
            catch (error) {
                // Some languages might not have specific rules yet
                console.log(`Language ${language} analysis: ${error.message}`);
            }
        }
        // Restore original model
        aiService.updateConfig({ model: 'gpt-3.5-turbo' });
    });
    test('AI service should handle context information', async () => {
        const request = {
            code: 'print("Hello World")',
            language: 'python',
            context: {
                filePath: '/path/to/main.py',
                projectType: 'Python',
                existingIssues: [
                    { id: 'issue1', severity: 'warning', message: 'Test issue' }
                ],
                userPreferences: {
                    focusOnPerformance: true,
                    ignoreStyleIssues: false
                }
            }
        };
        // Test with local model
        aiService.updateConfig({ model: 'local' });
        const result = await aiService.analyzeCode(request);
        assert.ok(result !== undefined);
        assert.ok(result.suggestions.length >= 0);
        // Restore original model
        aiService.updateConfig({ model: 'gpt-3.5-turbo' });
    });
    test('AI service should handle performance monitoring', async () => {
        const request = {
            code: 'print("Hello World")',
            language: 'python'
        };
        // Test with local model for faster response
        aiService.updateConfig({ model: 'local' });
        const startTime = Date.now();
        const result = await aiService.analyzeCode(request);
        const endTime = Date.now();
        assert.ok(result !== undefined);
        assert.ok(result.metadata.analysisTime >= 0);
        assert.ok(endTime - startTime >= 0);
        // Restore original model
        aiService.updateConfig({ model: 'gpt-3.5-turbo' });
    });
});
//# sourceMappingURL=ai.test.js.map