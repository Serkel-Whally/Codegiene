'use strict';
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
exports.deactivate = exports.activate = void 0;
const vscode = __importStar(require("vscode"));
const codegieneProvider_1 = require("./codegieneProvider");
const codegieneHealthProvider_1 = require("./codegieneHealthProvider");
const codegieneService_1 = require("./codegieneService");
const performanceDashboard_1 = require("./performanceDashboard");
const aiSuggestionsProvider_1 = require("./providers/aiSuggestionsProvider");
const aiConfigManager_1 = require("./config/aiConfigManager");
const aiDocumentationProvider_1 = require("./providers/aiDocumentationProvider");
const aiDocumentationConfigManager_1 = require("./config/aiDocumentationConfigManager");
const aiRefactoringProvider_1 = require("./providers/aiRefactoringProvider");
const aiRefactoringConfigManager_1 = require("./config/aiRefactoringConfigManager");
let codegieneProvider;
let codegieneHealthProvider;
let aiSuggestionsProvider;
let aiConfigManager;
let aiDocumentationProvider;
let aiDocumentationConfigManager;
let aiRefactoringProvider;
let aiRefactoringConfigManager;
function activate(context) {
    console.log('Codegiene extension is now active!');
    // Initialize providers
    codegieneProvider = new codegieneProvider_1.CodegieneProvider();
    codegieneHealthProvider = new codegieneHealthProvider_1.CodegieneHealthProvider();
    aiSuggestionsProvider = new aiSuggestionsProvider_1.AISuggestionsProvider();
    aiConfigManager = aiConfigManager_1.AIConfigManager.getInstance();
    aiDocumentationProvider = new aiDocumentationProvider_1.AIDocumentationProvider();
    aiDocumentationConfigManager = aiDocumentationConfigManager_1.AIDocumentationConfigManager.getInstance();
    aiRefactoringProvider = new aiRefactoringProvider_1.AIRefactoringProvider();
    aiRefactoringConfigManager = aiRefactoringConfigManager_1.AIRefactoringConfigManager.getInstance();
    // Register tree data providers
    const codegieneTreeDataProvider = vscode.window.registerTreeDataProvider('codegieneIssues', codegieneProvider);
    const codegieneHealthTreeDataProvider = vscode.window.registerTreeDataProvider('codegieneHealth', codegieneHealthProvider);
    const aiSuggestionsTreeDataProvider = vscode.window.registerTreeDataProvider('codegieneAISuggestions', aiSuggestionsProvider);
    const aiDocumentationTreeDataProvider = vscode.window.registerTreeDataProvider('codegieneAIDocumentation', aiDocumentationProvider);
    const aiRefactoringTreeDataProvider = vscode.window.registerTreeDataProvider('codegieneAIRefactoring', aiRefactoringProvider);
    // Register commands
    const commands = [
        vscode.commands.registerCommand('codegiene.refresh', () => {
            codegieneProvider.refresh();
            codegieneHealthProvider.refresh();
        }),
        vscode.commands.registerCommand('codegiene.scanWorkspace', async () => {
            const service = new codegieneService_1.CodegieneService();
            try {
                const result = await service.scanWorkspace();
                vscode.window.showInformationMessage(`Workspace scan completed: ${result.issues.length} issues found`);
                codegieneProvider.refresh();
                codegieneHealthProvider.refresh();
            }
            catch (error) {
                vscode.window.showErrorMessage(`Workspace scan failed: ${error}`);
            }
        }),
        vscode.commands.registerCommand('codegiene.scanFile', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('No active editor');
                return;
            }
            const service = new codegieneService_1.CodegieneService();
            try {
                const result = await service.scanFile(editor.document.uri.fsPath);
                vscode.window.showInformationMessage(`File scan completed: ${result.issues.length} issues found`);
                codegieneProvider.refresh();
                codegieneHealthProvider.refresh();
            }
            catch (error) {
                vscode.window.showErrorMessage(`File scan failed: ${error}`);
            }
        }),
        vscode.commands.registerCommand('codegiene.showAnalytics', () => {
            const analyticsDashboard = new performanceDashboard_1.PerformanceDashboard();
            analyticsDashboard.show();
        }),
        vscode.commands.registerCommand('codegiene.exportAnalytics', async () => {
            const analyticsDashboard = new performanceDashboard_1.PerformanceDashboard();
            await analyticsDashboard.exportAnalytics();
        }),
        vscode.commands.registerCommand('codegiene.toggleAutoScan', () => {
            const config = vscode.workspace.getConfiguration('codegiene');
            const currentValue = config.get('autoScan', false);
            config.update('autoScan', !currentValue, vscode.ConfigurationTarget.Workspace);
            vscode.window.showInformationMessage(`Auto-scan ${!currentValue ? 'enabled' : 'disabled'}`);
        }),
        vscode.commands.registerCommand('codegiene.showPerformanceDashboard', () => {
            const dashboard = new performanceDashboard_1.PerformanceDashboard();
            dashboard.show();
        }),
        // AI Analysis Commands
        vscode.commands.registerCommand('codegiene.analyzeCurrentFile', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('No active editor');
                return;
            }
            const document = editor.document;
            const code = document.getText();
            const language = document.languageId;
            const filePath = document.uri.fsPath;
            try {
                await aiSuggestionsProvider.analyzeCode(code, language, filePath);
                vscode.window.showInformationMessage('AI analysis completed! Check the AI Suggestions panel.');
            }
            catch (error) {
                vscode.window.showErrorMessage(`AI analysis failed: ${error}`);
            }
        }),
        vscode.commands.registerCommand('codegiene.analyzeSelection', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('No active editor');
                return;
            }
            const selection = editor.selection;
            if (selection.isEmpty) {
                vscode.window.showWarningMessage('No text selected');
                return;
            }
            const code = editor.document.getText(selection);
            const language = editor.document.languageId;
            const filePath = editor.document.uri.fsPath;
            try {
                await aiSuggestionsProvider.analyzeCode(code, language, filePath);
                vscode.window.showInformationMessage('AI analysis of selection completed!');
            }
            catch (error) {
                vscode.window.showErrorMessage(`AI analysis failed: ${error}`);
            }
        }),
        vscode.commands.registerCommand('codegiene.configureAI', async () => {
            await aiConfigManager.showConfigurationDialog();
        }),
        vscode.commands.registerCommand('codegiene.clearAISuggestions', () => {
            aiSuggestionsProvider.clearSuggestions();
            vscode.window.showInformationMessage('AI suggestions cleared');
        }),
        vscode.commands.registerCommand('codegiene.applySuggestion', async (suggestion) => {
            await aiSuggestionsProvider.applySuggestion(suggestion);
        }),
        vscode.commands.registerCommand('codegiene.copySuggestion', async (suggestion) => {
            await aiSuggestionsProvider.copySuggestion(suggestion);
        }),
        vscode.commands.registerCommand('codegiene.showSuggestionDetails', (suggestion) => {
            // Show suggestion details in a new webview or editor
            const panel = vscode.window.createWebviewPanel('suggestionDetails', `Suggestion: ${suggestion.title}`, vscode.ViewColumn.One, {});
            panel.webview.html = getSuggestionDetailsHtml(suggestion);
        }),
        vscode.commands.registerCommand('codegiene.refreshAISuggestions', () => {
            aiSuggestionsProvider.refresh();
        }),
        // AI Documentation Commands
        vscode.commands.registerCommand('codegiene.generateDocumentation', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('No active editor');
                return;
            }
            const document = editor.document;
            const code = document.getText();
            const language = document.languageId;
            try {
                const docType = await vscode.window.showQuickPick([
                    'function_docs',
                    'class_docs',
                    'api_docs',
                    'inline_comments',
                    'readme',
                    'examples',
                    'tutorial'
                ], {
                    placeHolder: 'Select documentation type'
                });
                if (docType) {
                    await aiDocumentationProvider.generateDocumentation(code, language, docType);
                    vscode.window.showInformationMessage('Documentation generated! Check the AI Documentation panel.');
                }
            }
            catch (error) {
                vscode.window.showErrorMessage(`Documentation generation failed: ${error}`);
            }
        }),
        vscode.commands.registerCommand('codegiene.generateComments', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('No active editor');
                return;
            }
            const document = editor.document;
            const code = document.getText();
            const language = document.languageId;
            try {
                const commentType = await vscode.window.showQuickPick([
                    'inline',
                    'block',
                    'function',
                    'class',
                    'module'
                ], {
                    placeHolder: 'Select comment type'
                });
                if (commentType) {
                    await aiDocumentationProvider.generateComments(code, language, commentType);
                    vscode.window.showInformationMessage('Comments generated! Check the AI Documentation panel.');
                }
            }
            catch (error) {
                vscode.window.showErrorMessage(`Comment generation failed: ${error}`);
            }
        }),
        vscode.commands.registerCommand('codegiene.generateExamples', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('No active editor');
                return;
            }
            const document = editor.document;
            const code = document.getText();
            const language = document.languageId;
            try {
                const exampleType = await vscode.window.showQuickPick([
                    'usage',
                    'test',
                    'integration',
                    'migration',
                    'tutorial'
                ], {
                    placeHolder: 'Select example type'
                });
                if (exampleType) {
                    await aiDocumentationProvider.generateExamples(code, language, exampleType);
                    vscode.window.showInformationMessage('Examples generated! Check the AI Documentation panel.');
                }
            }
            catch (error) {
                vscode.window.showErrorMessage(`Example generation failed: ${error}`);
            }
        }),
        vscode.commands.registerCommand('codegiene.configureDocumentation', async () => {
            await aiDocumentationConfigManager.showConfigurationDialog();
        }),
        vscode.commands.registerCommand('codegiene.clearDocumentation', () => {
            aiDocumentationProvider.clearResults();
            vscode.window.showInformationMessage('AI documentation cleared');
        }),
        vscode.commands.registerCommand('codegiene.refreshDocumentation', () => {
            aiDocumentationProvider.refresh();
        }),
        // AI Refactoring Commands
        vscode.commands.registerCommand('codegiene.generateRefactoringSuggestions', async () => {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('No active editor');
                return;
            }
            const document = editor.document;
            const code = document.getText();
            const language = document.languageId;
            try {
                const refactoringType = await vscode.window.showQuickPick([
                    'extract_method',
                    'extract_class',
                    'extract_variable',
                    'inline_method',
                    'inline_class',
                    'rename',
                    'move_method',
                    'move_class',
                    'split_class',
                    'merge_classes',
                    'simplify_conditional',
                    'remove_duplication',
                    'improve_naming',
                    'optimize_performance',
                    'improve_readability'
                ], {
                    placeHolder: 'Select refactoring type'
                });
                if (refactoringType) {
                    await aiRefactoringProvider.generateRefactoringSuggestions(code, language, refactoringType);
                    vscode.window.showInformationMessage('Refactoring suggestions generated! Check the AI Refactoring panel.');
                }
            }
            catch (error) {
                vscode.window.showErrorMessage(`Refactoring suggestion generation failed: ${error}`);
            }
        }),
        vscode.commands.registerCommand('codegiene.applyRefactoring', async (suggestion) => {
            await aiRefactoringProvider.applyRefactoring(suggestion);
        }),
        vscode.commands.registerCommand('codegiene.copyRefactoredCode', async (suggestion) => {
            await aiRefactoringProvider.copyRefactoredCode(suggestion);
        }),
        vscode.commands.registerCommand('codegiene.configureRefactoring', async () => {
            await aiRefactoringConfigManager.showConfigurationDialog();
        }),
        vscode.commands.registerCommand('codegiene.clearRefactoring', () => {
            aiRefactoringProvider.clearResults();
            vscode.window.showInformationMessage('AI refactoring suggestions cleared');
        }),
        vscode.commands.registerCommand('codegiene.refreshRefactoring', () => {
            aiRefactoringProvider.refresh();
        }),
        vscode.commands.registerCommand('codegiene.applyDocumentation', async (documentation) => {
            await aiDocumentationProvider.applyDocumentation(documentation);
        }),
        vscode.commands.registerCommand('codegiene.applyCommentedCode', async (commentedCode) => {
            await aiDocumentationProvider.applyCommentedCode(commentedCode);
        }),
        vscode.commands.registerCommand('codegiene.applyExamples', async (examples) => {
            await aiDocumentationProvider.applyExamples(examples);
        }),
        vscode.commands.registerCommand('codegiene.copyContent', async (content, type) => {
            await aiDocumentationProvider.copyContent(content, type);
        })
    ];
    // Register all commands
    commands.forEach(command => context.subscriptions.push(command));
    // Register tree data providers
    context.subscriptions.push(codegieneTreeDataProvider, codegieneHealthTreeDataProvider, aiSuggestionsTreeDataProvider);
    // Setup file change listener for auto-scan
    const config = vscode.workspace.getConfiguration('codegiene');
    if (config.get('autoScan', false)) {
        const fileWatcher = vscode.workspace.createFileSystemWatcher('**/*.{py,js,ts,jsx,tsx,java,cpp,c,cs,go,rs,php,rb}');
        fileWatcher.onDidChange(async (uri) => {
            const service = new codegieneService_1.CodegieneService();
            try {
                await service.scanFile(uri.fsPath);
                codegieneProvider.refresh();
                codegieneHealthProvider.refresh();
            }
            catch (error) {
                console.error('Auto-scan failed:', error);
            }
        });
        context.subscriptions.push(fileWatcher);
    }
    // Setup configuration change listener
    vscode.workspace.onDidChangeConfiguration(event => {
        if (event.affectsConfiguration('codegiene')) {
            // Refresh providers when configuration changes
            codegieneProvider.refresh();
            codegieneHealthProvider.refresh();
        }
    });
    // Setup AI configuration change listener
    aiConfigManager.onDidChangeConfiguration(() => {
        // Refresh AI suggestions when AI configuration changes
        aiSuggestionsProvider.refresh();
    });
    // Setup AI documentation configuration change listener
    aiDocumentationConfigManager.onDidChangeConfiguration(() => {
        // Refresh AI documentation when configuration changes
        aiDocumentationProvider.refresh();
    });
    // Setup AI refactoring configuration change listener
    aiRefactoringConfigManager.onDidChangeConfiguration(() => {
        // Refresh AI refactoring when configuration changes
        aiRefactoringProvider.refresh();
    });
    // Initial scan if auto-scan is enabled
    if (config.get('autoScan', false)) {
        vscode.commands.executeCommand('codegiene.scanWorkspace');
    }
}
exports.activate = activate;
function deactivate() {
    if (codegieneProvider) {
        codegieneProvider.dispose();
    }
    if (codegieneHealthProvider) {
        codegieneHealthProvider.dispose();
    }
    if (aiSuggestionsProvider) {
        aiSuggestionsProvider.dispose();
    }
    if (aiConfigManager) {
        aiConfigManager.dispose();
    }
}
exports.deactivate = deactivate;
/**
 * Generate HTML for showing suggestion details
 */
function getSuggestionDetailsHtml(suggestion) {
    return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Suggestion Details</title>
            <style>
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    margin: 20px;
                    background-color: var(--vscode-editor-background);
                    color: var(--vscode-editor-foreground);
                }
                .header {
                    border-bottom: 2px solid var(--vscode-focusBorder);
                    padding-bottom: 15px;
                    margin-bottom: 20px;
                }
                .title {
                    font-size: 24px;
                    font-weight: bold;
                    margin-bottom: 10px;
                }
                .metadata {
                    display: flex;
                    gap: 20px;
                    margin-bottom: 15px;
                }
                .badge {
                    padding: 4px 8px;
                    border-radius: 12px;
                    font-size: 12px;
                    font-weight: bold;
                }
                .type-${suggestion.type} {
                    background-color: var(--vscode-badge-background);
                    color: var(--vscode-badge-foreground);
                }
                .impact-${suggestion.impact} {
                    background-color: ${suggestion.impact === 'high' ? '#ff6b6b' : suggestion.impact === 'medium' ? '#ffd93d' : '#6bcf7f'};
                    color: white;
                }
                .section {
                    margin-bottom: 25px;
                }
                .section-title {
                    font-size: 18px;
                    font-weight: bold;
                    margin-bottom: 10px;
                    color: var(--vscode-textLink-foreground);
                }
                .description {
                    line-height: 1.6;
                    margin-bottom: 15px;
                }
                .code-block {
                    background-color: var(--vscode-textBlockQuote-background);
                    border: 1px solid var(--vscode-textBlockQuote-border);
                    border-radius: 4px;
                    padding: 15px;
                    font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
                    white-space: pre-wrap;
                    overflow-x: auto;
                }
                .tags {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                }
                .tag {
                    background-color: var(--vscode-badge-background);
                    color: var(--vscode-badge-foreground);
                    padding: 2px 8px;
                    border-radius: 10px;
                    font-size: 11px;
                }
                .confidence-bar {
                    width: 100%;
                    height: 20px;
                    background-color: var(--vscode-progressBar-background);
                    border-radius: 10px;
                    overflow: hidden;
                }
                .confidence-fill {
                    height: 100%;
                    background-color: var(--vscode-progressBar-foreground);
                    width: ${suggestion.confidence * 100}%;
                    transition: width 0.3s ease;
                }
            </style>
        </head>
        <body>
            <div class="header">
                <div class="title">${suggestion.title}</div>
                <div class="metadata">
                    <span class="badge type-${suggestion.type}">${suggestion.type}</span>
                    <span class="badge impact-${suggestion.impact}">${suggestion.impact} impact</span>
                    <span class="badge">Priority: ${suggestion.priority}/10</span>
                </div>
            </div>

            <div class="section">
                <div class="section-title">Description</div>
                <div class="description">${suggestion.description}</div>
            </div>

            <div class="section">
                <div class="section-title">Explanation</div>
                <div class="description">${suggestion.explanation}</div>
            </div>

            ${suggestion.code ? `
            <div class="section">
                <div class="section-title">Suggested Code</div>
                <div class="code-block">${suggestion.code}</div>
            </div>
            ` : ''}

            <div class="section">
                <div class="section-title">Confidence</div>
                <div class="confidence-bar">
                    <div class="confidence-fill"></div>
                </div>
                <div style="margin-top: 8px; font-size: 14px;">
                    ${(suggestion.confidence * 100).toFixed(1)}% confidence
                </div>
            </div>

            <div class="section">
                <div class="section-title">Tags</div>
                <div class="tags">
                    ${suggestion.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                </div>
            </div>
        </body>
        </html>
    `;
}
//# sourceMappingURL=extension.js.map