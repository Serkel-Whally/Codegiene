import * as vscode from 'vscode';
import { AIRefactoringService, RefactoringRequest, RefactoringSuggestion, RefactoringResult } from '../services/aiRefactoringService';

export class AIRefactoringProvider implements vscode.TreeDataProvider<AIRefactoringItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<AIRefactoringItem | undefined | null | void> = new vscode.EventEmitter<AIRefactoringItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<AIRefactoringItem | undefined | null | void> = this._onDidChangeTreeData.event;

    private aiRefactoringService: AIRefactoringService;
    private refactoringResult: RefactoringResult | null = null;
    private isLoading = false;

    constructor() {
        this.aiRefactoringService = AIRefactoringService.getInstance();
    }

    public refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    public getTreeItem(element: AIRefactoringItem): vscode.TreeItem {
        return element;
    }

    public getChildren(element?: AIRefactoringItem): AIRefactoringItem[] {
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

    private getRootItems(): AIRefactoringItem[] {
        if (this.isLoading) {
            return [new AIRefactoringItem('Loading...', 'loading', vscode.TreeItemCollapsibleState.None)];
        }

        if (!this.refactoringResult) {
            return [
                new AIRefactoringItem('No Refactoring Suggestions', 'empty', vscode.TreeItemCollapsibleState.None),
                new AIRefactoringItem('Generate Suggestions', 'action', vscode.TreeItemCollapsibleState.None, undefined, 'generate')
            ];
        }

        const items: AIRefactoringItem[] = [];

        items.push(new AIRefactoringItem(
            `Summary (${this.refactoringResult.summary.totalSuggestions} suggestions)`,
            'summary',
            vscode.TreeItemCollapsibleState.Collapsed
        ));

        if (this.refactoringResult.suggestions.length > 0) {
            this.refactoringResult.suggestions.forEach(suggestion => {
                items.push(new AIRefactoringItem(
                    suggestion.title,
                    'suggestion',
                    vscode.TreeItemCollapsibleState.Collapsed,
                    suggestion
                ));
            });
        }

        items.push(new AIRefactoringItem('Clear Results', 'action', vscode.TreeItemCollapsibleState.None, undefined, 'clear'));
        items.push(new AIRefactoringItem('Generate New Suggestions', 'action', vscode.TreeItemCollapsibleState.None, undefined, 'generate'));

        return items;
    }

    private getSummaryDetails(): AIRefactoringItem[] {
        if (!this.refactoringResult) return [];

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

    private getSuggestionDetails(suggestion: RefactoringSuggestion): AIRefactoringItem[] {
        const items: AIRefactoringItem[] = [];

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

    public async generateRefactoringSuggestions(code: string, language: string, refactoringType: string): Promise<void> {
        this.isLoading = true;
        this.refresh();

        try {
            const request: RefactoringRequest = {
                code,
                language,
                refactoringType: refactoringType as any
            };

            this.refactoringResult = await this.aiRefactoringService.suggestRefactoring(request);
            vscode.window.showInformationMessage(`Generated ${this.refactoringResult.summary.totalSuggestions} refactoring suggestions!`);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to generate refactoring suggestions: ${error}`);
            this.refactoringResult = null;
        } finally {
            this.isLoading = false;
            this.refresh();
        }
    }

    public async applyRefactoring(suggestion: RefactoringSuggestion): Promise<void> {
        try {
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('No active editor');
                return;
            }

            const confirmed = await vscode.window.showWarningMessage(
                `Apply refactoring: ${suggestion.title}?`,
                { modal: true },
                'Apply',
                'Cancel'
            );

            if (confirmed === 'Apply') {
                const document = editor.document;
                const fullText = document.getText();
                const newText = fullText.replace(suggestion.originalCode, suggestion.refactoredCode);
                
                const edit = new vscode.WorkspaceEdit();
                edit.replace(
                    document.uri,
                    new vscode.Range(0, 0, document.lineCount, 0),
                    newText
                );
                
                await vscode.workspace.applyEdit(edit);
                vscode.window.showInformationMessage('Refactoring applied successfully!');
            }
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to apply refactoring: ${error}`);
        }
    }

    public async copyRefactoredCode(suggestion: RefactoringSuggestion): Promise<void> {
        try {
            await vscode.env.clipboard.writeText(suggestion.refactoredCode);
            vscode.window.showInformationMessage('Refactored code copied to clipboard');
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to copy code: ${error}`);
        }
    }

    public clearResults(): void {
        this.refactoringResult = null;
        this.refresh();
    }

    public getCurrentResult(): RefactoringResult | null {
        return this.refactoringResult;
    }

    public getAvailableRefactoringTypes(language: string): string[] {
        return this.aiRefactoringService.getAvailableRefactoringTypes(language);
    }
}

export class AIRefactoringItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly type: 'loading' | 'empty' | 'summary' | 'suggestion' | 'detail' | 'section' | 'text' | 'benefit' | 'tradeoff' | 'action',
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly suggestion?: RefactoringSuggestion,
        public readonly actionType?: string
    ) {
        super(label, collapsibleState);

        this.tooltip = this.getTooltip();
        this.iconPath = this.getIcon();
        this.contextValue = this.getContextValue();
    }

    private getTooltip(): string {
        if (this.suggestion) {
            return `${this.suggestion.title}\n\n${this.suggestion.description}\n\nConfidence: ${(this.suggestion.confidence * 100).toFixed(1)}%\nImpact: ${this.suggestion.impact}\nPriority: ${this.suggestion.priority}/10`;
        }
        return this.label;
    }

    private getIcon(): vscode.ThemeIcon | undefined {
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

    private getContextValue(): string {
        if (this.type === 'suggestion') {
            return 'refactoringSuggestion';
        }
        if (this.type === 'action' && this.actionType === 'apply') {
            return 'refactoringAction';
        }
        return '';
    }
}
