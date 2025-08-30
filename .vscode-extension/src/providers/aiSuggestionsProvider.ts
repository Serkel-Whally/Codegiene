import * as vscode from 'vscode';
import { AIService, CodeSuggestion, CodeAnalysisResult } from '../services/aiService';

export class AISuggestionsProvider implements vscode.TreeDataProvider<AISuggestionItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<AISuggestionItem | undefined | null | void> = new vscode.EventEmitter<AISuggestionItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<AISuggestionItem | undefined | null | void> = this._onDidChangeTreeData.event;

    private aiService: AIService;
    private suggestions: CodeSuggestion[] = [];
    private analysisResult: CodeAnalysisResult | null = null;
    private isLoading = false;

    constructor() {
        this.aiService = AIService.getInstance();
    }

    /**
     * Refresh the tree view
     */
    public refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    /**
     * Get tree item for the given element
     */
    public getTreeItem(element: AISuggestionItem): vscode.TreeItem {
        return element;
    }

    /**
     * Get children for the given element
     */
    public getChildren(element?: AISuggestionItem): vscode.TreeItem[] {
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
    private getRootItems(): vscode.TreeItem[] {
        const items: vscode.TreeItem[] = [];

        if (this.isLoading) {
            items.push(new AISuggestionItem(
                'Loading AI analysis...',
                'loading',
                vscode.TreeItemCollapsibleState.None,
                undefined,
                undefined
            ));
            return items;
        }

        if (!this.analysisResult || this.suggestions.length === 0) {
            items.push(new AISuggestionItem(
                'No AI suggestions available',
                'empty',
                vscode.TreeItemCollapsibleState.None,
                undefined,
                undefined
            ));
            return items;
        }

        // Add summary item
        const summaryItem = new AISuggestionItem(
            `Summary (${this.analysisResult.summary.totalSuggestions} suggestions)`,
            'summary',
            vscode.TreeItemCollapsibleState.Collapsed,
            undefined,
            undefined
        );
        summaryItem.description = `Score: ${this.analysisResult.summary.overallScore}/100`;
        summaryItem.iconPath = new vscode.ThemeIcon('info');
        items.push(summaryItem);

        // Add category items
        const categories = this.getUniqueCategories();
        categories.forEach(category => {
            const categorySuggestions = this.suggestions.filter(s => s.category === category);
            const item = new AISuggestionItem(
                category,
                'category',
                vscode.TreeItemCollapsibleState.Collapsed,
                undefined,
                undefined
            );
            item.description = `${categorySuggestions.length} suggestions`;
            item.iconPath = this.getCategoryIcon(category);
            items.push(item);
        });

        // Add priority-based grouping
        const highPrioritySuggestions = this.suggestions.filter(s => s.priority >= 8);
        if (highPrioritySuggestions.length > 0) {
            const highPriorityItem = new AISuggestionItem(
                'High Priority',
                'category',
                vscode.TreeItemCollapsibleState.Collapsed,
                undefined,
                undefined
            );
            highPriorityItem.description = `${highPrioritySuggestions.length} suggestions`;
            highPriorityItem.iconPath = new vscode.ThemeIcon('warning');
            items.push(highPriorityItem);
        }

        return items;
    }

    /**
     * Get suggestions for a specific category
     */
    private getSuggestionsForCategory(category: string): AISuggestionItem[] {
        const categorySuggestions = this.suggestions.filter(s => s.category === category);
        
        return categorySuggestions.map(suggestion => {
            const item = new AISuggestionItem(
                suggestion.title,
                'suggestion',
                vscode.TreeItemCollapsibleState.Collapsed,
                suggestion,
                undefined
            );
            
            item.description = `${suggestion.type} • ${suggestion.impact} impact`;
            item.tooltip = suggestion.description;
            item.iconPath = this.getSuggestionIcon(suggestion);
            
            return item;
        });
    }

    /**
     * Get suggestion details
     */
    private getSuggestionDetails(suggestion: CodeSuggestion): AISuggestionItem[] {
        const items: AISuggestionItem[] = [];

        // Description
        items.push(new AISuggestionItem(
            'Description',
            'detail',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            suggestion.description
        ));

        // Explanation
        items.push(new AISuggestionItem(
            'Explanation',
            'detail',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            suggestion.explanation
        ));

        // Code
        if (suggestion.code) {
            const codeItem = new AISuggestionItem(
                'Suggested Code',
                'detail',
                vscode.TreeItemCollapsibleState.None,
                undefined,
                suggestion.code
            );
            codeItem.iconPath = new vscode.ThemeIcon('code');
            items.push(codeItem);
        }

        // Metadata
        const metadataItem = new AISuggestionItem(
            'Metadata',
            'detail',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            `Confidence: ${(suggestion.confidence * 100).toFixed(1)}% | Priority: ${suggestion.priority}/10 | Tags: ${suggestion.tags.join(', ')}`
        );
        metadataItem.iconPath = new vscode.ThemeIcon('info');
        items.push(metadataItem);

        return items;
    }

    /**
     * Get unique categories from suggestions
     */
    private getUniqueCategories(): string[] {
        const categories = [...new Set(this.suggestions.map(s => s.category))];
        return categories.sort();
    }

    /**
     * Get icon for category
     */
    private getCategoryIcon(category: string): vscode.ThemeIcon {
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
    private getSuggestionIcon(suggestion: CodeSuggestion): vscode.ThemeIcon {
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
    public async analyzeCode(code: string, language: string, filePath?: string): Promise<void> {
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
        } catch (error) {
            vscode.window.showErrorMessage(`AI analysis failed: ${error}`);
            this.suggestions = [];
            this.analysisResult = null;
        } finally {
            this.isLoading = false;
            this.refresh();
        }
    }

    /**
     * Get project type from file path
     */
    private getProjectType(filePath?: string): string {
        if (!filePath) return 'General';
        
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
    public clearSuggestions(): void {
        this.suggestions = [];
        this.analysisResult = null;
        this.refresh();
    }

    /**
     * Get current suggestions
     */
    public getSuggestions(): CodeSuggestion[] {
        return [...this.suggestions];
    }

    /**
     * Get analysis result
     */
    public getAnalysisResult(): CodeAnalysisResult | null {
        return this.analysisResult;
    }

    /**
     * Apply a suggestion to the current document
     */
    public async applySuggestion(suggestion: CodeSuggestion): Promise<void> {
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
            const fullRange = new vscode.Range(
                editor.document.positionAt(0),
                editor.document.positionAt(editor.document.getText().length)
            );
            
            await editor.edit(editBuilder => {
                editBuilder.replace(fullRange, suggestion.code);
            });

            vscode.window.showInformationMessage(`Applied suggestion: ${suggestion.title}`);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to apply suggestion: ${error}`);
        }
    }

    /**
     * Copy suggestion to clipboard
     */
    public async copySuggestion(suggestion: CodeSuggestion): Promise<void> {
        try {
            const content = `Title: ${suggestion.title}\n\nDescription: ${suggestion.description}\n\nExplanation: ${suggestion.explanation}\n\nSuggested Code:\n\`\`\`\n${suggestion.code}\n\`\`\``;
            await vscode.env.clipboard.writeText(content);
            vscode.window.showInformationMessage('Suggestion copied to clipboard');
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to copy suggestion: ${error}`);
        }
    }
}

export class AISuggestionItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly type: 'loading' | 'empty' | 'summary' | 'category' | 'suggestion' | 'detail',
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly suggestion?: CodeSuggestion,
        public readonly detail?: string
    ) {
        super(label, collapsibleState);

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
