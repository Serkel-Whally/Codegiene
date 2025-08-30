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
exports.AIRefactoringItem = exports.AIRefactoringProvider = void 0;
const vscode = __importStar(require("vscode"));
const aiRefactoringService_1 = require("../services/aiRefactoringService");
class AIRefactoringProvider {
    constructor() {
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.event;
        this.refactoringResult = null;
        this.isLoading = false;
        this.aiRefactoringService = aiRefactoringService_1.AIRefactoringService.getInstance();
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        if (!element) {
            return this.getRootItems();
        }
        switch (element.type) {
            case 'summary':
                return this.getSummaryDetails();
            case 'suggestion':
                return element.suggestion ? this.getSuggestionDetails(element.suggestion) : [];
            default:
                return [];
        }
    }
    getRootItems() {
        if (this.isLoading) {
            return [new AIRefactoringItem('Loading...', 'loading', vscode.TreeItemCollapsibleState.None)];
        }
        if (!this.refactoringResult) {
            return [
                new AIRefactoringItem('No Refactoring Suggestions', 'empty', vscode.TreeItemCollapsibleState.None),
                new AIRefactoringItem('Generate Suggestions', 'action', vscode.TreeItemCollapsibleState.None, undefined, 'generate')
            ];
        }
        const items = [];
        items.push(new AIRefactoringItem(`Summary (${this.refactoringResult.summary.totalSuggestions} suggestions)`, 'summary', vscode.TreeItemCollapsibleState.Collapsed));
        if (this.refactoringResult.suggestions.length > 0) {
            this.refactoringResult.suggestions.forEach(suggestion => {
                items.push(new AIRefactoringItem(suggestion.title, 'suggestion', vscode.TreeItemCollapsibleState.Collapsed, suggestion));
            });
        }
        items.push(new AIRefactoringItem('Clear Results', 'action', vscode.TreeItemCollapsibleState.None, undefined, 'clear'));
        items.push(new AIRefactoringItem('Generate New Suggestions', 'action', vscode.TreeItemCollapsibleState.None, undefined, 'generate'));
        return items;
    }
    getSummaryDetails() {
        if (!this.refactoringResult)
            return [];
        const { summary } = this.refactoringResult;
        return [
            new AIRefactoringItem(`Total Suggestions: ${summary.totalSuggestions}`, 'detail', vscode.TreeItemCollapsibleState.None),
            new AIRefactoringItem(`High Priority: ${summary.highPriorityCount}`, 'detail', vscode.TreeItemCollapsibleState.None),
            new AIRefactoringItem(`Medium Priority: ${summary.mediumPriorityCount}`, 'detail', vscode.TreeItemCollapsibleState.None),
            new AIRefactoringItem(`Low Priority: ${summary.lowPriorityCount}`, 'detail', vscode.TreeItemCollapsibleState.None),
            new AIRefactoringItem(`Overall Impact: ${summary.overallImpact}`, 'detail', vscode.TreeItemCollapsibleState.None),
            new AIRefactoringItem(`Confidence: ${(summary.confidence * 100).toFixed(1)}%`, 'detail', vscode.TreeItemCollapsibleState.None)
        ];
    }
    getSuggestionDetails(suggestion) {
        const items = [];
        items.push(new AIRefactoringItem(`Type: ${suggestion.type}`, 'detail', vscode.TreeItemCollapsibleState.None));
        items.push(new AIRefactoringItem(`Impact: ${suggestion.impact}`, 'detail', vscode.TreeItemCollapsibleState.None));
        items.push(new AIRefactoringItem(`Priority: ${suggestion.priority}/10`, 'detail', vscode.TreeItemCollapsibleState.None));
        items.push(new AIRefactoringItem(`Effort: ${suggestion.estimatedEffort}`, 'detail', vscode.TreeItemCollapsibleState.None));
        items.push(new AIRefactoringItem(`Risk: ${suggestion.risk}`, 'detail', vscode.TreeItemCollapsibleState.None));
        items.push(new AIRefactoringItem(`Confidence: ${(suggestion.confidence * 100).toFixed(1)}%`, 'detail', vscode.TreeItemCollapsibleState.None));
        items.push(new AIRefactoringItem('Description', 'section', vscode.TreeItemCollapsibleState.None));
        items.push(new AIRefactoringItem(suggestion.description, 'text', vscode.TreeItemCollapsibleState.None));
        items.push(new AIRefactoringItem('Explanation', 'section', vscode.TreeItemCollapsibleState.None));
        items.push(new AIRefactoringItem(suggestion.explanation, 'text', vscode.TreeItemCollapsibleState.None));
        if (suggestion.benefits.length > 0) {
            items.push(new AIRefactoringItem('Benefits', 'section', vscode.TreeItemCollapsibleState.None));
            suggestion.benefits.forEach(benefit => {
                items.push(new AIRefactoringItem(`✓ ${benefit}`, 'benefit', vscode.TreeItemCollapsibleState.None));
            });
        }
        if (suggestion.tradeoffs.length > 0) {
            items.push(new AIRefactoringItem('Tradeoffs', 'section', vscode.TreeItemCollapsibleState.None));
            suggestion.tradeoffs.forEach(tradeoff => {
                items.push(new AIRefactoringItem(`⚠ ${tradeoff}`, 'tradeoff', vscode.TreeItemCollapsibleState.None));
            });
        }
        items.push(new AIRefactoringItem('Actions', 'section', vscode.TreeItemCollapsibleState.None));
        items.push(new AIRefactoringItem('Apply Refactoring', 'action', vscode.TreeItemCollapsibleState.None, suggestion, 'apply'));
        items.push(new AIRefactoringItem('Copy Refactored Code', 'action', vscode.TreeItemCollapsibleState.None, suggestion, 'copy'));
        return items;
    }
    async generateRefactoringSuggestions(code, language, refactoringType) {
        this.isLoading = true;
        this.refresh();
        try {
            const request = {
                code,
                language,
                refactoringType: refactoringType
            };
            this.refactoringResult = await this.aiRefactoringService.suggestRefactoring(request);
            vscode.window.showInformationMessage(`Generated ${this.refactoringResult.summary.totalSuggestions} refactoring suggestions!`);
        }
        catch (error) {
            vscode.window.showErrorMessage(`Failed to generate refactoring suggestions: ${error}`);
            this.refactoringResult = null;
        }
        finally {
            this.isLoading = false;
            this.refresh();
        }
    }
    async applyRefactoring(suggestion) {
        try {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('No active editor');
                return;
            }
            const confirmed = await vscode.window.showWarningMessage(`Apply refactoring: ${suggestion.title}?`, { modal: true }, 'Apply', 'Cancel');
            if (confirmed === 'Apply') {
                const document = editor.document;
                const fullText = document.getText();
                const newText = fullText.replace(suggestion.originalCode, suggestion.refactoredCode);
                const edit = new vscode.WorkspaceEdit();
                edit.replace(document.uri, new vscode.Range(0, 0, document.lineCount, 0), newText);
                await vscode.workspace.applyEdit(edit);
                vscode.window.showInformationMessage('Refactoring applied successfully!');
            }
        }
        catch (error) {
            vscode.window.showErrorMessage(`Failed to apply refactoring: ${error}`);
        }
    }
    async copyRefactoredCode(suggestion) {
        try {
            await vscode.env.clipboard.writeText(suggestion.refactoredCode);
            vscode.window.showInformationMessage('Refactored code copied to clipboard');
        }
        catch (error) {
            vscode.window.showErrorMessage(`Failed to copy code: ${error}`);
        }
    }
    clearResults() {
        this.refactoringResult = null;
        this.refresh();
    }
    getCurrentResult() {
        return this.refactoringResult;
    }
    getAvailableRefactoringTypes(language) {
        return this.aiRefactoringService.getAvailableRefactoringTypes(language);
    }
}
exports.AIRefactoringProvider = AIRefactoringProvider;
class AIRefactoringItem extends vscode.TreeItem {
    constructor(label, type, collapsibleState, suggestion, actionType) {
        super(label, collapsibleState);
        this.label = label;
        this.type = type;
        this.collapsibleState = collapsibleState;
        this.suggestion = suggestion;
        this.actionType = actionType;
        this.tooltip = this.getTooltip();
        this.iconPath = this.getIcon();
        this.contextValue = this.getContextValue();
    }
    getTooltip() {
        if (this.suggestion) {
            return `${this.suggestion.title}\n\n${this.suggestion.description}\n\nConfidence: ${(this.suggestion.confidence * 100).toFixed(1)}%\nImpact: ${this.suggestion.impact}\nPriority: ${this.suggestion.priority}/10`;
        }
        return this.label;
    }
    getIcon() {
        switch (this.type) {
            case 'loading':
                return new vscode.ThemeIcon('loading~spin');
            case 'summary':
                return new vscode.ThemeIcon('list-tree');
            case 'suggestion':
                return new vscode.ThemeIcon('lightbulb');
            case 'section':
                return new vscode.ThemeIcon('symbol-class');
            case 'benefit':
                return new vscode.ThemeIcon('check');
            case 'tradeoff':
                return new vscode.ThemeIcon('warning');
            case 'action':
                return new vscode.ThemeIcon('gear');
            default:
                return undefined;
        }
    }
    getContextValue() {
        if (this.type === 'suggestion') {
            return 'refactoringSuggestion';
        }
        if (this.type === 'action' && this.actionType === 'apply') {
            return 'refactoringAction';
        }
        return '';
    }
}
exports.AIRefactoringItem = AIRefactoringItem;
//# sourceMappingURL=aiRefactoringProvider.js.map