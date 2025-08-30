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
exports.AISuggestionItem = exports.AISuggestionsProvider = void 0;
const vscode = __importStar(require("vscode"));
const aiService_1 = require("../services/aiService");
class AISuggestionsProvider {
    constructor() {
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        this.suggestions = [];
        this.analysisResult = null;
        this.isLoading = false;
        this.aiService = aiService_1.AIService.getInstance();
    }
    /**
     * Refresh the tree view
     */
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    /**
     * Get tree item for the given element
     */
    getTreeItem(element) {
        return element;
    }
    /**
     * Get children for the given element
     */
    getChildren(element) {
        if (!element) {
            // Root level - show summary and categories
            return this.getRootItems();
        }
        if (element.type === 'category') {
            // Category level - show suggestions in this category
            return this.getSuggestionsForCategory(element.category);
        }
        if (element.type === 'suggestion') {
            // Suggestion level - show suggestion details
            return this.getSuggestionDetails(element.suggestion);
        }
        return [];
    }
    /**
     * Get root level items
     */
    getRootItems() {
        const items = [];
        if (this.isLoading) {
            items.push(new AISuggestionItem('Loading AI analysis...', 'loading', vscode.TreeItemCollapsibleState.None, undefined, undefined));
            return items;
        }
        if (!this.analysisResult || this.suggestions.length === 0) {
            items.push(new AISuggestionItem('No AI suggestions available', 'empty', vscode.TreeItemCollapsibleState.None, undefined, undefined));
            return items;
        }
        // Add summary item
        const summaryItem = new AISuggestionItem(`Summary (${this.analysisResult.summary.totalSuggestions} suggestions)`, 'summary', vscode.TreeItemCollapsibleState.Collapsed, undefined, undefined);
        summaryItem.description = `Score: ${this.analysisResult.summary.overallScore}/100`;
        summaryItem.iconPath = new vscode.ThemeIcon('info');
        items.push(summaryItem);
        // Add category items
        const categories = this.getUniqueCategories();
        categories.forEach(category => {
            const categorySuggestions = this.suggestions.filter(s => s.category === category);
            const item = new AISuggestionItem(category, 'category', vscode.TreeItemCollapsibleState.Collapsed, undefined, undefined);
            item.description = `${categorySuggestions.length} suggestions`;
            item.iconPath = this.getCategoryIcon(category);
            items.push(item);
        });
        // Add priority-based grouping
        const highPrioritySuggestions = this.suggestions.filter(s => s.priority >= 8);
        if (highPrioritySuggestions.length > 0) {
            const highPriorityItem = new AISuggestionItem('High Priority', 'category', vscode.TreeItemCollapsibleState.Collapsed, undefined, undefined);
            highPriorityItem.description = `${highPrioritySuggestions.length} suggestions`;
            highPriorityItem.iconPath = new vscode.ThemeIcon('warning');
            items.push(highPriorityItem);
        }
        return items;
    }
    /**
     * Get suggestions for a specific category
     */
    getSuggestionsForCategory(category) {
        const categorySuggestions = this.suggestions.filter(s => s.category === category);
        return categorySuggestions.map(suggestion => {
            const item = new AISuggestionItem(suggestion.title, 'suggestion', vscode.TreeItemCollapsibleState.Collapsed, suggestion, undefined);
            item.description = `${suggestion.type} • ${suggestion.impact} impact`;
            item.tooltip = suggestion.description;
            item.iconPath = this.getSuggestionIcon(suggestion);
            return item;
        });
    }
    /**
     * Get suggestion details
     */
    getSuggestionDetails(suggestion) {
        const items = [];
        // Description
        items.push(new AISuggestionItem('Description', 'detail', vscode.TreeItemCollapsibleState.None, undefined, suggestion.description));
        // Explanation
        items.push(new AISuggestionItem('Explanation', 'detail', vscode.TreeItemCollapsibleState.None, undefined, suggestion.explanation));
        // Code
        if (suggestion.code) {
            const codeItem = new AISuggestionItem('Suggested Code', 'detail', vscode.TreeItemCollapsibleState.None, undefined, suggestion.code);
            codeItem.iconPath = new vscode.ThemeIcon('code');
            items.push(codeItem);
        }
        // Metadata
        const metadataItem = new AISuggestionItem('Metadata', 'detail', vscode.TreeItemCollapsibleState.None, undefined, `Confidence: ${(suggestion.confidence * 100).toFixed(1)}% | Priority: ${suggestion.priority}/10 | Tags: ${suggestion.tags.join(', ')}`);
        metadataItem.iconPath = new vscode.ThemeIcon('info');
        items.push(metadataItem);
        return items;
    }
    /**
     * Get unique categories from suggestions
     */
    getUniqueCategories() {
        const categories = [...new Set(this.suggestions.map(s => s.category))];
        return categories.sort();
    }
    /**
     * Get icon for category
     */
    getCategoryIcon(category) {
        switch (category.toLowerCase()) {
            case 'performance':
                return new vscode.ThemeIcon('zap');
            case 'security':
                return new vscode.ThemeIcon('shield');
            case 'readability':
                return new vscode.ThemeIcon('eye');
            case 'maintainability':
                return new vscode.ThemeIcon('tools');
            case 'best practices':
                return new vscode.ThemeIcon('star');
            default:
                return new vscode.ThemeIcon('symbol-class');
        }
    }
    /**
     * Get icon for suggestion
     */
    getSuggestionIcon(suggestion) {
        switch (suggestion.type) {
            case 'improvement':
                return new vscode.ThemeIcon('lightbulb');
            case 'optimization':
                return new vscode.ThemeIcon('zap');
            case 'security':
                return new vscode.ThemeIcon('shield');
            case 'style':
                return new vscode.ThemeIcon('paintcan');
            case 'best_practice':
                return new vscode.ThemeIcon('star');
            default:
                return new vscode.ThemeIcon('symbol-method');
        }
    }
    /**
     * Analyze code and update suggestions
     */
    async analyzeCode(code, language, filePath) {
        this.isLoading = true;
        this.refresh();
        try {
            const result = await this.aiService.analyzeCode({
                code,
                language,
                context: {
                    filePath,
                    projectType: this.getProjectType(filePath),
                    existingIssues: [],
                    userPreferences: {}
                }
            });
            this.analysisResult = result;
            this.suggestions = result.suggestions;
        }
        catch (error) {
            vscode.window.showErrorMessage(`AI analysis failed: ${error}`);
            this.suggestions = [];
            this.analysisResult = null;
        }
        finally {
            this.isLoading = false;
            this.refresh();
        }
    }
    /**
     * Get project type from file path
     */
    getProjectType(filePath) {
        if (!filePath)
            return 'General';
        if (filePath.includes('package.json') || filePath.includes('node_modules')) {
            return 'Node.js';
        }
        if (filePath.includes('requirements.txt') || filePath.includes('pyproject.toml')) {
            return 'Python';
        }
        if (filePath.includes('pom.xml') || filePath.includes('build.gradle')) {
            return 'Java';
        }
        if (filePath.includes('Cargo.toml')) {
            return 'Rust';
        }
        if (filePath.includes('go.mod')) {
            return 'Go';
        }
        return 'General';
    }
    /**
     * Clear all suggestions
     */
    clearSuggestions() {
        this.suggestions = [];
        this.analysisResult = null;
        this.refresh();
    }
    /**
     * Get current suggestions
     */
    getSuggestions() {
        return [...this.suggestions];
    }
    /**
     * Get analysis result
     */
    getAnalysisResult() {
        return this.analysisResult;
    }
    /**
     * Apply a suggestion to the current document
     */
    async applySuggestion(suggestion) {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('No active editor to apply suggestion');
            return;
        }
        if (!suggestion.code) {
            vscode.window.showWarningMessage('No code provided in this suggestion');
            return;
        }
        try {
            // Replace the entire document content with the suggested code
            const fullRange = new vscode.Range(editor.document.positionAt(0), editor.document.positionAt(editor.document.getText().length));
            await editor.edit(editBuilder => {
                editBuilder.replace(fullRange, suggestion.code);
            });
            vscode.window.showInformationMessage(`Applied suggestion: ${suggestion.title}`);
        }
        catch (error) {
            vscode.window.showErrorMessage(`Failed to apply suggestion: ${error}`);
        }
    }
    /**
     * Copy suggestion to clipboard
     */
    async copySuggestion(suggestion) {
        try {
            const content = `Title: ${suggestion.title}\n\nDescription: ${suggestion.description}\n\nExplanation: ${suggestion.explanation}\n\nSuggested Code:\n\`\`\`\n${suggestion.code}\n\`\`\``;
            await vscode.env.clipboard.writeText(content);
            vscode.window.showInformationMessage('Suggestion copied to clipboard');
        }
        catch (error) {
            vscode.window.showErrorMessage(`Failed to copy suggestion: ${error}`);
        }
    }
}
exports.AISuggestionsProvider = AISuggestionsProvider;
class AISuggestionItem extends vscode.TreeItem {
    constructor(label, type, collapsibleState, suggestion, detail) {
        super(label, collapsibleState);
        this.label = label;
        this.type = type;
        this.collapsibleState = collapsibleState;
        this.suggestion = suggestion;
        this.detail = detail;
        this.tooltip = detail || label;
        this.contextValue = type;
        if (type === 'suggestion' && suggestion) {
            this.command = {
                command: 'codegiene.showSuggestionDetails',
                title: 'Show Suggestion Details',
                arguments: [suggestion]
            };
        }
    }
}
exports.AISuggestionItem = AISuggestionItem;
//# sourceMappingURL=aiSuggestionsProvider.js.map