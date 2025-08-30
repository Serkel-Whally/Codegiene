import * as vscode from 'vscode';
import { AICodeGenerationService, CodeGenerationRequest, CodeRefactoringRequest, CodeCompletionRequest, GeneratedCode, RefactoredCode, CodeCompletion } from '../services/aiCodeGenerationService';

export class AICodeGenerationProvider implements vscode.TreeDataProvider<AICodeGenerationItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<AICodeGenerationItem | undefined | null | void> = new vscode.EventEmitter<AICodeGenerationItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<AICodeGenerationItem | undefined | null | void> = this._onDidChangeTreeData.event;

    private aiCodeGenerationService: AICodeGenerationService;
    private generatedCode: GeneratedCode[] = [];
    private refactoredCode: RefactoredCode[] = [];
    private completions: CodeCompletion[] = [];
    private isLoading = false;
    private currentMode: 'generation' | 'refactoring' | 'completion' = 'generation';

    constructor() {
        this.aiCodeGenerationService = AICodeGenerationService.getInstance();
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
    public getTreeItem(element: AICodeGenerationItem): vscode.TreeItem {
        return element;
    }

    /**
     * Get children for the given element
     */
    public getChildren(element?: AICodeGenerationItem): vscode.TreeItem[] {
        if (!element) {
            // Root level - show mode selection and current results
            return this.getRootItems();
        }

        if (element.type === 'mode') {
            // Mode level - show results for that mode
            return this.getResultsForMode(element.mode);
        }

        if (element.type === 'generated_code') {
            // Generated code level - show code details
            return this.getGeneratedCodeDetails(element.generatedCode);
        }

        if (element.type === 'refactored_code') {
            // Refactored code level - show refactoring details
            return this.getRefactoredCodeDetails(element.refactoredCode);
        }

        if (element.type === 'completion') {
            // Completion level - show completion details
            return this.getCompletionDetails(element.completion);
        }

        return [];
    }

    /**
     * Get root level items
     */
    private getRootItems(): vscode.TreeItem[] {
        const items: vscode.TreeItem[] = [];

        if (this.isLoading) {
            items.push(new AICodeGenerationItem(
                'Loading AI code generation...',
                'loading',
                vscode.TreeItemCollapsibleState.None,
                undefined,
                undefined,
                undefined
            ));
            return items;
        }

        // Add mode selection
        items.push(new AICodeGenerationItem(
            'Code Generation',
            'mode',
            vscode.TreeItemCollapsibleState.Collapsed,
            'generation',
            undefined,
            undefined
        ));

        items.push(new AICodeGenerationItem(
            'Code Refactoring',
            'mode',
            vscode.TreeItemCollapsibleState.Collapsed,
            'refactoring',
            undefined,
            undefined
        ));

        items.push(new AICodeGenerationItem(
            'Code Completion',
            'mode',
            vscode.TreeItemCollapsibleState.Collapsed,
            'completion',
            undefined,
            undefined
        ));

        // Add quick actions
        if (this.generatedCode.length > 0 || this.refactoredCode.length > 0 || this.completions.length > 0) {
            items.push(new AICodeGenerationItem(
                'Quick Actions',
                'actions',
                vscode.TreeItemCollapsibleState.Collapsed,
                undefined,
                undefined,
                undefined
            ));
        }

        return items;
    }

    /**
     * Get results for a specific mode
     */
    private getResultsForMode(mode: string): AICodeGenerationItem[] {
        const items: AICodeGenerationItem[] = [];

        switch (mode) {
            case 'generation':
                if (this.generatedCode.length === 0) {
                    items.push(new AICodeGenerationItem(
                        'No generated code available',
                        'empty',
                        vscode.TreeItemCollapsibleState.None,
                        undefined,
                        undefined,
                        undefined
                    ));
                } else {
                    this.generatedCode.forEach((code, index) => {
                        const item = new AICodeGenerationItem(
                            `Generated Code ${index + 1}`,
                            'generated_code',
                            vscode.TreeItemCollapsibleState.Collapsed,
                            undefined,
                            code,
                            undefined
                        );
                        item.description = `${code.metadata.complexity} • ${code.metadata.estimatedLines} lines`;
                        item.tooltip = code.explanation;
                        items.push(item);
                    });
                }
                break;

            case 'refactoring':
                if (this.refactoredCode.length === 0) {
                    items.push(new AICodeGenerationItem(
                        'No refactoring suggestions available',
                        'empty',
                        vscode.TreeItemCollapsibleState.None,
                        undefined,
                        undefined,
                        undefined
                    ));
                } else {
                    this.refactoredCode.forEach((code, index) => {
                        const item = new AICodeGenerationItem(
                            `Refactoring ${index + 1}`,
                            'refactored_code',
                            vscode.TreeItemCollapsibleState.Collapsed,
                            undefined,
                            undefined,
                            code
                        );
                        item.description = `${code.changes.impact} impact • ${code.changes.risk} risk`;
                        item.tooltip = code.explanation;
                        items.push(item);
                    });
                }
                break;

            case 'completion':
                if (this.completions.length === 0) {
                    items.push(new AICodeGenerationItem(
                        'No completions available',
                        'empty',
                        vscode.TreeItemCollapsibleState.None,
                        undefined,
                        undefined,
                        undefined
                    ));
                } else {
                    this.completions.forEach((completion, index) => {
                        const item = new AICodeGenerationItem(
                            `Completion ${index + 1}`,
                            'completion',
                            vscode.TreeItemCollapsibleState.Collapsed,
                            undefined,
                            undefined,
                            undefined,
                            completion
                        );
                        item.description = `${completion.completions.length} options • ${(completion.confidence * 100).toFixed(0)}% confidence`;
                        item.tooltip = completion.explanation;
                        items.push(item);
                    });
                }
                break;
        }

        return items;
    }

    /**
     * Get generated code details
     */
    private getGeneratedCodeDetails(generatedCode: GeneratedCode): AICodeGenerationItem[] {
        const items: AICodeGenerationItem[] = [];

        // Code
        items.push(new AICodeGenerationItem(
            'Generated Code',
            'code',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Explanation
        items.push(new AICodeGenerationItem(
            'Explanation',
            'explanation',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Metadata
        const metadataItem = new AICodeGenerationItem(
            'Metadata',
            'metadata',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        );
        metadataItem.description = `Complexity: ${generatedCode.metadata.complexity} | Lines: ${generatedCode.metadata.estimatedLines} | Time: ${generatedCode.metadata.estimatedTime} min`;
        items.push(metadataItem);

        // Tags
        if (generatedCode.metadata.tags.length > 0) {
            const tagsItem = new AICodeGenerationItem(
                'Tags',
                'tags',
                vscode.TreeItemCollapsibleState.None,
                undefined,
                undefined,
                undefined
            );
            tagsItem.description = generatedCode.metadata.tags.join(', ');
            items.push(tagsItem);
        }

        return items;
    }

    /**
     * Get refactored code details
     */
    private getRefactoredCodeDetails(refactoredCode: RefactoredCode): AICodeGenerationItem[] {
        const items: AICodeGenerationItem[] = [];

        // Original Code
        items.push(new AICodeGenerationItem(
            'Original Code',
            'original_code',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Refactored Code
        items.push(new AICodeGenerationItem(
            'Refactored Code',
            'refactored_code',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Explanation
        items.push(new AICodeGenerationItem(
            'Explanation',
            'explanation',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Changes
        const changesItem = new AICodeGenerationItem(
            'Changes',
            'changes',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        );
        changesItem.description = `${refactoredCode.changes.impact} impact • ${refactoredCode.changes.risk} risk`;
        items.push(changesItem);

        // Before/After
        const beforeAfterItem = new AICodeGenerationItem(
            'Before/After',
            'before_after',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        );
        beforeAfterItem.description = `Lines: ${refactoredCode.beforeAfter.linesBefore} → ${refactoredCode.beforeAfter.linesAfter} | Complexity: ${refactoredCode.beforeAfter.complexityBefore} → ${refactoredCode.beforeAfter.complexityAfter}`;
        items.push(beforeAfterItem);

        return items;
    }

    /**
     * Get completion details
     */
    private getCompletionDetails(completion: CodeCompletion): AICodeGenerationItem[] {
        const items: AICodeGenerationItem[] = [];

        // Completions
        completion.completions.forEach((comp, index) => {
            items.push(new AICodeGenerationItem(
                `Option ${index + 1}`,
                'completion_option',
                vscode.TreeItemCollapsibleState.None,
                undefined,
                undefined,
                undefined
            ));
        });

        // Explanation
        items.push(new AICodeGenerationItem(
            'Explanation',
            'explanation',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Context
        items.push(new AICodeGenerationItem(
            'Context',
            'context',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Next Token
        if (completion.nextToken) {
            items.push(new AICodeGenerationItem(
                'Next Token',
                'next_token',
                vscode.TreeItemCollapsibleState.None,
                undefined,
                undefined,
                undefined
            ));
        }

        // Suggestions
        if (completion.suggestions.length > 0) {
            const suggestionsItem = new AICodeGenerationItem(
                'Suggestions',
                'suggestions',
                vscode.TreeItemCollapsibleState.None,
                undefined,
                undefined,
                undefined
            );
            suggestionsItem.description = completion.suggestions.join(', ');
            items.push(suggestionsItem);
        }

        return items;
    }

    /**
     * Generate code based on a prompt
     */
    public async generateCode(prompt: string, language: string, context?: any): Promise<void> {
        this.isLoading = true;
        this.currentMode = 'generation';
        this.refresh();

        try {
            const request: CodeGenerationRequest = {
                prompt,
                language,
                context
            };

            this.generatedCode = await this.aiCodeGenerationService.generateCode(request);
            vscode.window.showInformationMessage(`Generated ${this.generatedCode.length} code variations!`);
        } catch (error) {
            vscode.window.showErrorMessage(`Code generation failed: ${error}`);
            this.generatedCode = [];
        } finally {
            this.isLoading = false;
            this.refresh();
        }
    }

    /**
     * Refactor existing code
     */
    public async refactorCode(code: string, language: string, refactoringType: string, context?: any): Promise<void> {
        this.isLoading = true;
        this.currentMode = 'refactoring';
        this.refresh();

        try {
            const request: CodeRefactoringRequest = {
                code,
                language,
                refactoringType: refactoringType as any,
                context
            };

            this.refactoredCode = await this.aiCodeGenerationService.refactorCode(request);
            vscode.window.showInformationMessage(`Generated ${this.refactoredCode.length} refactoring suggestions!`);
        } catch (error) {
            vscode.window.showErrorMessage(`Code refactoring failed: ${error}`);
            this.refactoredCode = [];
        } finally {
            this.isLoading = false;
            this.refresh();
        }
    }

    /**
     * Generate code completions
     */
    public async generateCompletions(code: string, language: string, cursorPosition: number, context?: any): Promise<void> {
        this.isLoading = true;
        this.currentMode = 'completion';
        this.refresh();

        try {
            const request: CodeCompletionRequest = {
                code,
                language,
                cursorPosition,
                context
            };

            this.completions = await this.aiCodeGenerationService.generateCompletions(request);
            vscode.window.showInformationMessage(`Generated ${this.completions.length} completion suggestions!`);
        } catch (error) {
            vscode.window.showErrorMessage(`Code completion failed: ${error}`);
            this.completions = [];
        } finally {
            this.isLoading = false;
            this.refresh();
        }
    }

    /**
     * Apply generated code to the current document
     */
    public async applyGeneratedCode(generatedCode: GeneratedCode): Promise<void> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('No active editor to apply generated code');
            return;
        }

        try {
            // Replace the entire document content with the generated code
            const fullRange = new vscode.Range(
                editor.document.positionAt(0),
                editor.document.positionAt(editor.document.getText().length)
            );
            
            await editor.edit(editBuilder => {
                editBuilder.replace(fullRange, generatedCode.code);
            });

            vscode.window.showInformationMessage(`Applied generated code: ${generatedCode.metadata.complexity} complexity, ${generatedCode.metadata.estimatedLines} lines`);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to apply generated code: ${error}`);
        }
    }

    /**
     * Apply refactored code to the current document
     */
    public async applyRefactoredCode(refactoredCode: RefactoredCode): Promise<void> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('No active editor to apply refactored code');
            return;
        }

        try {
            // Replace the entire document content with the refactored code
            const fullRange = new vscode.Range(
                editor.document.positionAt(0),
                editor.document.positionAt(editor.document.getText().length)
            );
            
            await editor.edit(editBuilder => {
                editBuilder.replace(fullRange, refactoredCode.refactoredCode);
            });

            vscode.window.showInformationMessage(`Applied refactored code: ${refactoredCode.changes.impact} impact, ${refactoredCode.changes.risk} risk`);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to apply refactored code: ${error}`);
        }
    }

    /**
     * Apply completion to the current document
     */
    public async applyCompletion(completion: CodeCompletion, optionIndex: number = 0): Promise<void> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('No active editor to apply completion');
            return;
        }

        if (optionIndex >= completion.completions.length) {
            vscode.window.showWarningMessage('Invalid completion option');
            return;
        }

        try {
            const selectedCompletion = completion.completions[optionIndex];
            
            // Insert the completion at the cursor position
            await editor.edit(editBuilder => {
                editBuilder.insert(editor.selection.active, selectedCompletion);
            });

            vscode.window.showInformationMessage(`Applied completion option ${optionIndex + 1}`);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to apply completion: ${error}`);
        }
    }

    /**
     * Copy code to clipboard
     */
    public async copyCode(code: string, type: string): Promise<void> {
        try {
            await vscode.env.clipboard.writeText(code);
            vscode.window.showInformationMessage(`${type} copied to clipboard`);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to copy ${type}: ${error}`);
        }
    }

    /**
     * Clear all results
     */
    public clearResults(): void {
        this.generatedCode = [];
        this.refactoredCode = [];
        this.completions = [];
        this.refresh();
    }

    /**
     * Get current results
     */
    public getCurrentResults(): {
        generatedCode: GeneratedCode[];
        refactoredCode: RefactoredCode[];
        completions: CodeCompletion[];
    } {
        return {
            generatedCode: [...this.generatedCode],
            refactoredCode: [...this.refactoredCode],
            completions: [...this.completions]
        };
    }

    /**
     * Get available templates for a language
     */
    public getAvailableTemplates(language: string): string[] {
        return this.aiCodeGenerationService.getAvailableTemplates(language);
    }

    /**
     * Get available refactoring patterns
     */
    public getAvailableRefactoringPatterns(): string[] {
        return this.aiCodeGenerationService.getAvailableRefactoringPatterns();
    }
}

export class AICodeGenerationItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly type: 'loading' | 'empty' | 'mode' | 'generated_code' | 'refactored_code' | 'completion' | 'code' | 'explanation' | 'metadata' | 'tags' | 'original_code' | 'changes' | 'before_after' | 'completion_option' | 'context' | 'next_token' | 'suggestions' | 'actions',
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly mode?: string,
        public readonly generatedCode?: GeneratedCode,
        public readonly refactoredCode?: RefactoredCode,
        public readonly completion?: CodeCompletion
    ) {
        super(label, collapsibleState);

        this.tooltip = this.getTooltip();
        this.contextValue = type;
        this.iconPath = this.getIcon();

        if (type === 'generated_code' && generatedCode) {
            this.command = {
                command: 'codegiene.showGeneratedCodeDetails',
                title: 'Show Generated Code Details',
                arguments: [generatedCode]
            };
        }

        if (type === 'refactored_code' && refactoredCode) {
            this.command = {
                command: 'codegiene.showRefactoredCodeDetails',
                title: 'Show Refactored Code Details',
                arguments: [refactoredCode]
            };
        }
    }

    /**
     * Get tooltip for the item
     */
    private getTooltip(): string {
        switch (this.type) {
            case 'generated_code':
                return this.generatedCode?.explanation || 'Generated code';
            case 'refactored_code':
                return this.refactoredCode?.explanation || 'Refactored code';
            case 'completion':
                return this.completion?.explanation || 'Code completion';
            default:
                return this.label;
        }
    }

    /**
     * Get icon for the item
     */
    private getIcon(): vscode.ThemeIcon | undefined {
        switch (this.type) {
            case 'mode':
                return new vscode.ThemeIcon('symbol-class');
            case 'generated_code':
                return new vscode.ThemeIcon('lightbulb');
            case 'refactored_code':
                return new vscode.ThemeIcon('symbol-refactor');
            case 'completion':
                return new vscode.ThemeIcon('symbol-snippet');
            case 'code':
                return new vscode.ThemeIcon('code');
            case 'explanation':
                return new vscode.ThemeIcon('info');
            case 'metadata':
                return new vscode.ThemeIcon('symbol-property');
            case 'tags':
                return new vscode.ThemeIcon('tag');
            case 'changes':
                return new vscode.ThemeIcon('symbol-change');
            case 'before_after':
                return new vscode.ThemeIcon('arrow-both');
            case 'actions':
                return new vscode.ThemeIcon('symbol-method');
            default:
                return undefined;
        }
    }
}
