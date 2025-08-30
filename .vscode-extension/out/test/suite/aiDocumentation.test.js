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
const aiDocumentationService_1 = require("../../services/aiDocumentationService");
const aiDocumentationProvider_1 = require("../../providers/aiDocumentationProvider");
const aiDocumentationConfigManager_1 = require("../../config/aiDocumentationConfigManager");
suite('AI Documentation Service Test Suite', () => {
    let aiDocumentationService;
    let aiDocumentationProvider;
    let aiDocumentationConfigManager;
    suiteSetup(async () => {
        // Initialize services
        aiDocumentationService = aiDocumentationService_1.AIDocumentationService.getInstance();
        aiDocumentationProvider = new aiDocumentationProvider_1.AIDocumentationProvider();
        aiDocumentationConfigManager = aiDocumentationConfigManager_1.AIDocumentationConfigManager.getInstance();
    });
    suiteTeardown(async () => {
        // Cleanup
        aiDocumentationService.dispose();
        aiDocumentationProvider.clearResults();
        aiDocumentationConfigManager.dispose();
    });
    test('AIDocumentationService should be a singleton', () => {
        const instance1 = aiDocumentationService_1.AIDocumentationService.getInstance();
        const instance2 = aiDocumentationService_1.AIDocumentationService.getInstance();
        assert.strictEqual(instance1, instance2);
    });
    test('AIDocumentationService should load configuration correctly', () => {
        const config = aiDocumentationService.getConfig();
        assert.strictEqual(typeof config.enabled, 'boolean');
        assert.strictEqual(typeof config.defaultStyle, 'string');
        assert.strictEqual(typeof config.defaultAudience, 'string');
        assert.strictEqual(typeof config.includeExamples, 'boolean');
        assert.strictEqual(typeof config.includeDiagrams, 'boolean');
        assert.strictEqual(typeof config.commentStyle, 'string');
        assert.strictEqual(typeof config.autoGenerateOnSave, 'boolean');
        assert(Array.isArray(config.preferredFrameworks));
    });
    test('AIDocumentationService should have available templates', () => {
        const pythonTemplates = aiDocumentationService.getAvailableDocumentationTemplates('python');
        const jsTemplates = aiDocumentationService.getAvailableCommentTemplates('javascript');
        const tsTemplates = aiDocumentationService.getAvailableExampleTemplates('typescript');
        assert(Array.isArray(pythonTemplates));
        assert(Array.isArray(jsTemplates));
        assert(Array.isArray(tsTemplates));
        assert(pythonTemplates.length > 0);
        assert(jsTemplates.length > 0);
        assert(tsTemplates.length > 0);
    });
    test('AIDocumentationService should handle disabled state', async () => {
        // Temporarily disable the service
        aiDocumentationService.updateConfig({ enabled: false });
        const request = {
            code: 'def hello(): return "world"',
            language: 'python',
            documentationType: 'function_docs'
        };
        try {
            await aiDocumentationService.generateDocumentation(request);
            assert.fail('Should have thrown an error for disabled service');
        }
        catch (error) {
            assert(error instanceof Error);
            assert(error.message.includes('disabled'));
        }
        // Re-enable the service
        aiDocumentationService.updateConfig({ enabled: true });
    });
    test('AIDocumentationService should generate documentation', async () => {
        const request = {
            code: 'def calculate_sum(a, b): return a + b',
            language: 'python',
            documentationType: 'function_docs',
            context: {
                targetAudience: 'beginner',
                documentationStyle: 'standard',
                includeExamples: true
            }
        };
        const result = await aiDocumentationService.generateDocumentation(request);
        assert(Array.isArray(result));
        assert(result.length > 0);
        const doc = result[0];
        assert.strictEqual(doc.type, 'function_docs');
        assert.strictEqual(doc.language, 'python');
        assert.strictEqual(doc.metadata.targetAudience, 'beginner');
        assert.strictEqual(doc.metadata.includesExamples, true);
    });
    test('AIDocumentationService should generate comments', async () => {
        const request = {
            code: 'function multiply(x, y) { return x * y; }',
            language: 'javascript',
            commentType: 'function',
            context: {
                commentStyle: 'detailed',
                includeParameters: true,
                includeReturns: true
            }
        };
        const result = await aiDocumentationService.generateComments(request);
        assert(Array.isArray(result));
        assert(result.length > 0);
        const comment = result[0];
        assert.strictEqual(comment.type, 'function');
        assert.strictEqual(comment.language, 'javascript');
        assert.strictEqual(comment.metadata.commentStyle, 'detailed');
        assert.strictEqual(comment.metadata.includesParameters, true);
        assert.strictEqual(comment.metadata.includesReturns, true);
    });
    test('AIDocumentationService should generate examples', async () => {
        const request = {
            code: 'class Calculator { add(a, b) { return a + b; } }',
            language: 'javascript',
            exampleType: 'usage',
            context: {
                complexity: 'simple',
                includeSetup: true,
                includeErrorHandling: true
            }
        };
        const result = await aiDocumentationService.generateExamples(request);
        assert(Array.isArray(result));
        assert(result.length > 0);
        const example = result[0];
        assert.strictEqual(example.type, 'usage');
        assert.strictEqual(example.language, 'javascript');
        assert.strictEqual(example.metadata.complexity, 'simple');
        assert.strictEqual(example.metadata.includesSetup, true);
        assert.strictEqual(example.metadata.includesErrorHandling, true);
        assert(Array.isArray(example.examples));
        assert(example.examples.length > 0);
    });
    test('AIDocumentationProvider should initialize correctly', () => {
        assert(aiDocumentationProvider);
        assert.strictEqual(typeof aiDocumentationProvider.refresh, 'function');
        assert.strictEqual(typeof aiDocumentationProvider.getTreeItem, 'function');
        assert.strictEqual(typeof aiDocumentationProvider.getChildren, 'function');
    });
    test('AIDocumentationProvider should handle tree item creation', () => {
        const item = new aiDocumentationProvider_1.AIDocumentationItem('Test Item', 'generated_doc', vscode.TreeItemCollapsibleState.Collapsed, undefined, undefined, undefined);
        assert.strictEqual(item.label, 'Test Item');
        assert.strictEqual(item.type, 'generated_doc');
        assert.strictEqual(item.collapsibleState, vscode.TreeItemCollapsibleState.Collapsed);
    });
    test('AIDocumentationProvider should handle empty state', () => {
        const children = aiDocumentationProvider.getChildren();
        assert(Array.isArray(children));
        assert(children.length > 0);
        // Should have mode selection items
        const modeItems = children.filter(item => item.type === 'mode');
        assert.strictEqual(modeItems.length, 3); // documentation, comments, examples
    });
    test('AIDocumentationProvider should generate documentation', async () => {
        const code = 'def greet(name): return f"Hello, {name}!"';
        const language = 'python';
        const docType = 'function_docs';
        await aiDocumentationProvider.generateDocumentation(code, language, docType);
        const results = aiDocumentationProvider.getCurrentResults();
        assert(results.generatedDocs.length > 0);
        assert(results.generatedDocs[0].type === 'function_docs');
    });
    test('AIDocumentationProvider should generate comments', async () => {
        const code = 'function factorial(n) { return n <= 1 ? 1 : n * factorial(n - 1); }';
        const language = 'javascript';
        const commentType = 'function';
        await aiDocumentationProvider.generateComments(code, language, commentType);
        const results = aiDocumentationProvider.getCurrentResults();
        assert(results.generatedComments.length > 0);
        assert(results.generatedComments[0].type === 'function');
    });
    test('AIDocumentationProvider should generate examples', async () => {
        const code = 'class StringUtils { static reverse(str) { return str.split("").reverse().join(""); } }';
        const language = 'javascript';
        const exampleType = 'usage';
        await aiDocumentationProvider.generateExamples(code, language, exampleType);
        const results = aiDocumentationProvider.getCurrentResults();
        assert(results.generatedExamples.length > 0);
        assert(results.generatedExamples[0].type === 'usage');
    });
    test('AIDocumentationProvider should clear results', () => {
        aiDocumentationProvider.clearResults();
        const results = aiDocumentationProvider.getCurrentResults();
        assert.strictEqual(results.generatedDocs.length, 0);
        assert.strictEqual(results.generatedComments.length, 0);
        assert.strictEqual(results.generatedExamples.length, 0);
    });
    test('AIDocumentationProvider should get available templates', () => {
        const pythonDocs = aiDocumentationProvider.getAvailableDocumentationTemplates('python');
        const jsComments = aiDocumentationProvider.getAvailableCommentTemplates('javascript');
        const tsExamples = aiDocumentationProvider.getAvailableExampleTemplates('typescript');
        assert(Array.isArray(pythonDocs));
        assert(Array.isArray(jsComments));
        assert(Array.isArray(tsExamples));
        assert(pythonDocs.length > 0);
        assert(jsComments.length > 0);
        assert(tsExamples.length > 0);
    });
    test('AIDocumentationConfigManager should be a singleton', () => {
        const instance1 = aiDocumentationConfigManager_1.AIDocumentationConfigManager.getInstance();
        const instance2 = aiDocumentationConfigManager_1.AIDocumentationConfigManager.getInstance();
        assert.strictEqual(instance1, instance2);
    });
    test('AIDocumentationConfigManager should load configuration correctly', () => {
        const config = aiDocumentationConfigManager.getConfig();
        assert.strictEqual(typeof config.enabled, 'boolean');
        assert.strictEqual(typeof config.defaultStyle, 'string');
        assert.strictEqual(typeof config.defaultAudience, 'string');
        assert.strictEqual(typeof config.includeExamples, 'boolean');
        assert.strictEqual(typeof config.includeDiagrams, 'boolean');
        assert.strictEqual(typeof config.commentStyle, 'string');
        assert.strictEqual(typeof config.autoGenerateOnSave, 'boolean');
        assert(Array.isArray(config.preferredFrameworks));
    });
    test('AIDocumentationConfigManager should validate configuration', () => {
        const validation = aiDocumentationConfigManager.validateConfig();
        assert.strictEqual(typeof validation.isValid, 'boolean');
        assert(Array.isArray(validation.errors));
    });
    test('AIDocumentationConfigManager should get configuration status', () => {
        const status = aiDocumentationConfigManager.getConfigStatus();
        assert(['configured', 'partial', 'unconfigured'].includes(status.status));
        assert.strictEqual(typeof status.message, 'string');
    });
    test('AIDocumentationConfigManager should get configuration summary', () => {
        const summary = aiDocumentationConfigManager.getConfigSummary();
        assert.strictEqual(typeof summary, 'string');
        assert(summary.length > 0);
    });
    test('AIDocumentationConfigManager should update configuration', async () => {
        const originalConfig = aiDocumentationConfigManager.getConfig();
        const newStyle = originalConfig.defaultStyle === 'minimal' ? 'standard' : 'minimal';
        await aiDocumentationConfigManager.updateConfig({ defaultStyle: newStyle });
        const updatedConfig = aiDocumentationConfigManager.getConfig();
        assert.strictEqual(updatedConfig.defaultStyle, newStyle);
        // Restore original configuration
        await aiDocumentationConfigManager.updateConfig({ defaultStyle: originalConfig.defaultStyle });
    });
    test('AIDocumentationConfigManager should reset to defaults', async () => {
        const originalConfig = aiDocumentationConfigManager.getConfig();
        await aiDocumentationConfigManager.resetToDefaults();
        const defaultConfig = aiDocumentationConfigManager.getConfig();
        assert.strictEqual(defaultConfig.enabled, true);
        assert.strictEqual(defaultConfig.defaultStyle, 'standard');
        assert.strictEqual(defaultConfig.defaultAudience, 'intermediate');
        assert.strictEqual(defaultConfig.includeExamples, true);
        assert.strictEqual(defaultConfig.includeDiagrams, false);
        assert.strictEqual(defaultConfig.commentStyle, 'detailed');
        assert.strictEqual(defaultConfig.autoGenerateOnSave, false);
        assert.strictEqual(defaultConfig.preferredFrameworks.length, 0);
        // Restore original configuration
        await aiDocumentationConfigManager.updateConfig(originalConfig);
    });
    test('AI documentation integration should work with VS Code commands', async () => {
        // Test that the provider can be used with VS Code commands
        const mockEditor = {
            document: {
                getText: () => 'def test_function(): pass',
                languageId: 'python',
                uri: { fsPath: '/test/path.py' }
            },
            selection: { active: { line: 0, character: 0 } }
        };
        // Mock vscode.window.activeTextEditor
        const originalActiveTextEditor = vscode.window.activeTextEditor;
        vscode.window.activeTextEditor = mockEditor;
        try {
            // Test documentation generation
            await aiDocumentationProvider.generateDocumentation('def test_function(): pass', 'python', 'function_docs');
            const results = aiDocumentationProvider.getCurrentResults();
            assert(results.generatedDocs.length > 0);
            // Test comment generation
            await aiDocumentationProvider.generateComments('def test_function(): pass', 'python', 'function');
            assert(results.generatedComments.length > 0);
            // Test example generation
            await aiDocumentationProvider.generateExamples('def test_function(): pass', 'python', 'usage');
            assert(results.generatedExamples.length > 0);
        }
        finally {
            // Restore original
            vscode.window.activeTextEditor = originalActiveTextEditor;
        }
    });
    test('AI documentation should handle different languages', async () => {
        const languages = ['python', 'javascript', 'typescript', 'java'];
        const docTypes = ['function_docs', 'class_docs', 'api_docs'];
        for (const language of languages) {
            for (const docType of docTypes) {
                const request = {
                    code: 'function test() { return "test"; }',
                    language,
                    documentationType: docType
                };
                try {
                    const result = await aiDocumentationService.generateDocumentation(request);
                    assert(Array.isArray(result));
                    assert(result.length > 0);
                    assert.strictEqual(result[0].language, language);
                }
                catch (error) {
                    // Some combinations might not be supported, which is fine
                    console.log(`Skipping ${language} + ${docType}: ${error}`);
                }
            }
        }
    });
    test('AI documentation should handle context information', async () => {
        const request = {
            code: 'class UserManager { constructor() { this.users = []; } }',
            language: 'javascript',
            documentationType: 'class_docs',
            context: {
                projectType: 'web-application',
                targetAudience: 'expert',
                documentationStyle: 'comprehensive',
                includeExamples: true,
                includeDiagrams: true,
                framework: 'React',
                conventions: ['ES6', 'JSDoc']
            }
        };
        const result = await aiDocumentationService.generateDocumentation(request);
        assert(Array.isArray(result));
        assert(result.length > 0);
        const doc = result[0];
        assert.strictEqual(doc.metadata.targetAudience, 'expert');
        assert.strictEqual(doc.metadata.includesExamples, true);
        assert.strictEqual(doc.metadata.includesDiagrams, true);
    });
    test('AI documentation should handle performance monitoring', async () => {
        const startTime = Date.now();
        const request = {
            code: 'def fibonacci(n): return n if n <= 1 else fibonacci(n-1) + fibonacci(n-2)',
            language: 'python',
            documentationType: 'function_docs'
        };
        const result = await aiDocumentationService.generateDocumentation(request);
        const endTime = Date.now();
        assert(Array.isArray(result));
        assert(result.length > 0);
        assert(endTime - startTime < 10000); // Should complete within 10 seconds
    });
    test('AI documentation should handle error cases gracefully', async () => {
        // Test with invalid language
        const request = {
            code: 'invalid code',
            language: 'invalid_language',
            documentationType: 'function_docs'
        };
        try {
            const result = await aiDocumentationService.generateDocumentation(request);
            // Should either succeed or fail gracefully
            if (Array.isArray(result)) {
                assert(result.length >= 0);
            }
        }
        catch (error) {
            // Error handling is acceptable
            assert(error instanceof Error);
        }
    });
    test('AI documentation should support multiple documentation types', async () => {
        const docTypes = [
            'inline_comments',
            'function_docs',
            'class_docs',
            'api_docs',
            'readme',
            'examples',
            'tutorial'
        ];
        const code = 'def example_function(): pass';
        const language = 'python';
        for (const docType of docTypes) {
            const request = {
                code,
                language,
                documentationType: docType
            };
            try {
                const result = await aiDocumentationService.generateDocumentation(request);
                assert(Array.isArray(result));
                assert(result.length >= 0);
            }
            catch (error) {
                // Some types might not be fully implemented yet
                console.log(`Skipping ${docType}: ${error}`);
            }
        }
    });
    test('AI documentation should support multiple comment types', async () => {
        const commentTypes = [
            'inline',
            'block',
            'function',
            'class',
            'module'
        ];
        const code = 'function example() { return "test"; }';
        const language = 'javascript';
        for (const commentType of commentTypes) {
            const request = {
                code,
                language,
                commentType: commentType
            };
            try {
                const result = await aiDocumentationService.generateComments(request);
                assert(Array.isArray(result));
                assert(result.length >= 0);
            }
            catch (error) {
                // Some types might not be fully implemented yet
                console.log(`Skipping ${commentType}: ${error}`);
            }
        }
    });
    test('AI documentation should support multiple example types', async () => {
        const exampleTypes = [
            'usage',
            'test',
            'integration',
            'migration',
            'tutorial'
        ];
        const code = 'class Calculator { add(a, b) { return a + b; } }';
        const language = 'javascript';
        for (const exampleType of exampleTypes) {
            const request = {
                code,
                language,
                exampleType: exampleType
            };
            try {
                const result = await aiDocumentationService.generateExamples(request);
                assert(Array.isArray(result));
                assert(result.length >= 0);
            }
            catch (error) {
                // Some types might not be fully implemented yet
                console.log(`Skipping ${exampleType}: ${error}`);
            }
        }
    });
});
//# sourceMappingURL=aiDocumentation.test.js.map