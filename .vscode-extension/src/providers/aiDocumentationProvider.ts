import * as vscode from 'vscode';
import { AIDocumentationService, DocumentationRequest, CommentGenerationRequest, ExampleGenerationRequest, GeneratedDocumentation, GeneratedComments, GeneratedExamples } from '../services/aiDocumentationService';

export class AIDocumentationProvider implements vscode.TreeDataProvider<AIDocumentationItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<AIDocumentationItem | undefined | null | void> = new vscode.EventEmitter<AIDocumentationItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<AIDocumentationItem | undefined | null | void> = this._onDidChangeTreeData.event;

    private aiDocumentationService: AIDocumentationService;
    private generatedDocs: GeneratedDocumentation[] = [];
    private generatedComments: GeneratedComments[] = [];
    private generatedExamples: GeneratedExamples[] = [];
    private isLoading = false;
    private currentMode: 'documentation' | 'comments' | 'examples' = 'documentation';

    constructor() {
        this.aiDocumentationService = AIDocumentationService.getInstance();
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
    public getTreeItem(element: AIDocumentationItem): vscode.TreeItem {
        return element;
    }

    /**
     * Get children for the given element
     */
    public getChildren(element?: AIDocumentationItem): vscode.TreeItem[] {
        if (!element) {
            // Root level - show mode selection and current results
            return this.getRootItems();
        }

        if (element.type === 'mode') {
            // Mode level - show results for that mode
            return this.getResultsForMode(element.mode);
        }

        if (element.type === 'generated_doc') {
            // Generated documentation level - show documentation details
            return this.getDocumentationDetails(element.generatedDoc);
        }

        if (element.type === 'generated_comment') {
            // Generated comment level - show comment details
            return this.getCommentDetails(element.generatedComment);
        }

        if (element.type === 'generated_example') {
            // Generated example level - show example details
            return this.getExampleDetails(element.generatedExample);
        }

        return [];
    }

    /**
     * Get root level items
     */
    private getRootItems(): vscode.TreeItem[] {
        const items: vscode.TreeItem[] = [];

        if (this.isLoading) {
            items.push(new AIDocumentationItem(
                'Loading AI documentation...',
                'loading',
                vscode.TreeItemCollapsibleState.None,
                undefined,
                undefined,
                undefined
            ));
            return items;
        }

        // Add mode selection
        items.push(new AIDocumentationItem(
            'Documentation Generation',
            'mode',
            vscode.TreeItemCollapsibleState.Collapsed,
            'documentation',
            undefined,
            undefined
        ));

        items.push(new AIDocumentationItem(
            'Comment Generation',
            'mode',
            vscode.TreeItemCollapsibleState.Collapsed,
            'comments',
            undefined,
            undefined
        ));

        items.push(new AIDocumentationItem(
            'Example Generation',
            'mode',
            vscode.TreeItemCollapsibleState.Collapsed,
            'examples',
            undefined,
            undefined
        ));

        // Add quick actions
        if (this.generatedDocs.length > 0 || this.generatedComments.length > 0 || this.generatedExamples.length > 0) {
            items.push(new AIDocumentationItem(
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
    private getResultsForMode(mode: string): AIDocumentationItem[] {
        const items: AIDocumentationItem[] = [];

        switch (mode) {
            case 'documentation':
                if (this.generatedDocs.length === 0) {
                    items.push(new AIDocumentationItem(
                        'No documentation available',
                        'empty',
                        vscode.TreeItemCollapsibleState.None,
                        undefined,
                        undefined,
                        undefined
                    ));
                } else {
                    this.generatedDocs.forEach((doc, index) => {
                        const item = new AIDocumentationItem(
                            `${doc.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} ${index + 1}`,
                            'generated_doc',
                            vscode.TreeItemCollapsibleState.Collapsed,
                            undefined,
                            doc,
                            undefined
                        );
                        item.description = `${doc.metadata.complexity} • ${doc.metadata.estimatedLines} lines • ${doc.metadata.targetAudience}`;
                        item.tooltip = doc.explanation;
                        items.push(item);
                    });
                }
                break;

            case 'comments':
                if (this.generatedComments.length === 0) {
                    items.push(new AIDocumentationItem(
                        'No comments available',
                        'empty',
                        vscode.TreeItemCollapsibleState.None,
                        undefined,
                        undefined,
                        undefined
                    ));
                } else {
                    this.generatedComments.forEach((comment, index) => {
                        const item = new AIDocumentationItem(
                            `${comment.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} ${index + 1}`,
                            'generated_comment',
                            vscode.TreeItemCollapsibleState.Collapsed,
                            undefined,
                            undefined,
                            comment
                        );
                        item.description = `${comment.metadata.commentStyle} • ${comment.metadata.estimatedLines} lines`;
                        item.tooltip = comment.explanation;
                        items.push(item);
                    });
                }
                break;

            case 'examples':
                if (this.generatedExamples.length === 0) {
                    items.push(new AIDocumentationItem(
                        'No examples available',
                        'empty',
                        vscode.TreeItemCollapsibleState.None,
                        undefined,
                        undefined,
                        undefined
                    ));
                } else {
                    this.generatedExamples.forEach((example, index) => {
                        const item = new AIDocumentationItem(
                            `${example.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} ${index + 1}`,
                            'generated_example',
                            vscode.TreeItemCollapsibleState.Collapsed,
                            undefined,
                            undefined,
                            undefined,
                            example
                        );
                        item.description = `${example.metadata.complexity} • ${example.examples.length} examples • ${example.metadata.estimatedLines} lines`;
                        item.tooltip = example.explanation;
                        items.push(item);
                    });
                }
                break;
        }

        return items;
    }

    /**
     * Get documentation details
     */
    private getDocumentationDetails(generatedDoc: GeneratedDocumentation): AIDocumentationItem[] {
        const items: AIDocumentationItem[] = [];

        // Content
        items.push(new AIDocumentationItem(
            'Documentation Content',
            'content',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Explanation
        items.push(new AIDocumentationItem(
            'Explanation',
            'explanation',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Metadata
        const metadataItem = new AIDocumentationItem(
            'Metadata',
            'metadata',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        );
        metadataItem.description = `Complexity: ${generatedDoc.metadata.complexity} | Lines: ${generatedDoc.metadata.estimatedLines} | Audience: ${generatedDoc.metadata.targetAudience}`;
        items.push(metadataItem);

        // Sections
        if (generatedDoc.sections) {
            Object.entries(generatedDoc.sections).forEach(([key, value]) => {
                if (value) {
                    const sectionItem = new AIDocumentationItem(
                        key.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
                        'section',
                        vscode.TreeItemCollapsibleState.None,
                        undefined,
                        undefined,
                        undefined
                    );
                    sectionItem.description = `${value.length} characters`;
                    items.push(sectionItem);
                }
            });
        }

        // Tags
        if (generatedDoc.metadata.tags.length > 0) {
            const tagsItem = new AIDocumentationItem(
                'Tags',
                'tags',
                vscode.TreeItemCollapsibleState.None,
                undefined,
                undefined,
                undefined
            );
            tagsItem.description = generatedDoc.metadata.tags.join(', ');
            items.push(tagsItem);
        }

        return items;
    }

    /**
     * Get comment details
     */
    private getCommentDetails(generatedComment: GeneratedComments): AIDocumentationItem[] {
        const items: AIDocumentationItem[] = [];

        // Original Code
        items.push(new AIDocumentationItem(
            'Original Code',
            'original_code',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Commented Code
        items.push(new AIDocumentationItem(
            'Commented Code',
            'commented_code',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Explanation
        items.push(new AIDocumentationItem(
            'Explanation',
            'explanation',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Comments
        if (generatedComment.comments.length > 0) {
            generatedComment.comments.forEach((comment, index) => {
                const commentItem = new AIDocumentationItem(
                    `Comment ${index + 1}`,
                    'comment',
                    vscode.TreeItemCollapsibleState.None,
                    undefined,
                    undefined,
                    undefined
                );
                commentItem.description = `${comment.type} • Line ${comment.lineNumber || 'N/A'}`;
                commentItem.tooltip = comment.context || comment.content;
                items.push(commentItem);
            });
        }

        // Metadata
        const metadataItem = new AIDocumentationItem(
            'Metadata',
            'metadata',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        );
        metadataItem.description = `Style: ${generatedComment.metadata.commentStyle} | Lines: ${generatedComment.metadata.estimatedLines}`;
        items.push(metadataItem);

        return items;
    }

    /**
     * Get example details
     */
    private getExampleDetails(generatedExample: GeneratedExamples): AIDocumentationItem[] {
        const items: AIDocumentationItem[] = [];

        // Original Code
        items.push(new AIDocumentationItem(
            'Original Code',
            'original_code',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Examples
        generatedExample.examples.forEach((example, index) => {
            items.push(new AIDocumentationItem(
                `Example ${index + 1}`,
                'example',
                vscode.TreeItemCollapsibleState.None,
                undefined,
                undefined,
                undefined
            ));
        });

        // Explanation
        items.push(new AIDocumentationItem(
            'Explanation',
            'explanation',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        ));

        // Sections
        if (generatedExample.sections) {
            Object.entries(generatedExample.sections).forEach(([key, value]) => {
                if (value) {
                    const sectionItem = new AIDocumentationItem(
                        key.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
                        'section',
                        vscode.TreeItemCollapsibleState.None,
                        undefined,
                        undefined,
                        undefined
                    );
                    if (Array.isArray(value)) {
                        sectionItem.description = `${value.length} variations`;
                    } else {
                        sectionItem.description = `${value.length} characters`;
                    }
                    items.push(sectionItem);
                }
            });
        }

        // Metadata
        const metadataItem = new AIDocumentationItem(
            'Metadata',
            'metadata',
            vscode.TreeItemCollapsibleState.None,
            undefined,
            undefined,
            undefined
        );
        metadataItem.description = `Complexity: ${generatedExample.metadata.complexity} | Examples: ${generatedExample.examples.length} | Lines: ${generatedExample.metadata.estimatedLines}`;
        items.push(metadataItem);

        return items;
    }

    /**
     * Generate documentation
     */
    public async generateDocumentation(code: string, language: string, docType: string, context?: any): Promise<void> {
        this.isLoading = true;
        this.currentMode = 'documentation';
        this.refresh();

        try {
            const request: DocumentationRequest = {
                code,
                language,
                documentationType: docType as any,
                context
            };

            this.generatedDocs = await this.aiDocumentationService.generateDocumentation(request);
            vscode.window.showInformationMessage(`Generated ${this.generatedDocs.length} documentation variations!`);
        } catch (error) {
            vscode.window.showErrorMessage(`Documentation generation failed: ${error}`);
            this.generatedDocs = [];
        } finally {
            this.isLoading = false;
            this.refresh();
        }
    }

    /**
     * Generate comments
     */
    public async generateComments(code: string, language: string, commentType: string, context?: any): Promise<void> {
        this.isLoading = true;
        this.currentMode = 'comments';
        this.refresh();

        try {
            const request: CommentGenerationRequest = {
                code,
                language,
                commentType: commentType as any,
                context
            };

            this.generatedComments = await this.aiDocumentationService.generateComments(request);
            vscode.window.showInformationMessage(`Generated ${this.generatedComments.length} comment variations!`);
        } catch (error) {
            vscode.window.showErrorMessage(`Comment generation failed: ${error}`);
            this.generatedComments = [];
        } finally {
            this.isLoading = false;
            this.refresh();
        }
    }

    /**
     * Generate examples
     */
    public async generateExamples(code: string, language: string, exampleType: string, context?: any): Promise<void> {
        this.isLoading = true;
        this.currentMode = 'examples';
        this.refresh();

        try {
            const request: ExampleGenerationRequest = {
                code,
                language,
                exampleType: exampleType as any,
                context
            };

            this.generatedExamples = await this.aiDocumentationService.generateExamples(request);
            vscode.window.showInformationMessage(`Generated ${this.generatedExamples.length} example variations!`);
        } catch (error) {
            vscode.window.showErrorMessage(`Example generation failed: ${error}`);
            this.generatedExamples = [];
        } finally {
            this.isLoading = false;
            this.refresh();
        }
    }

    /**
     * Apply documentation to the current document
     */
    public async applyDocumentation(generatedDoc: GeneratedDocumentation): Promise<void> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('No active editor to apply documentation');
            return;
        }

        try {
            // Create a new document with the documentation
            const doc = await vscode.workspace.openTextDocument({
                content: generatedDoc.content,
                language: 'markdown'
            });

            await vscode.window.showTextDocument(doc, vscode.ViewColumn.Beside);
            vscode.window.showInformationMessage(`Documentation opened in new tab: ${generatedDoc.type}`);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to apply documentation: ${error}`);
        }
    }

    /**
     * Apply commented code to the current document
     */
    public async applyCommentedCode(generatedComment: GeneratedComments): Promise<void> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('No active editor to apply commented code');
            return;
        }

        try {
            // Replace the entire document content with the commented code
            const fullRange = new vscode.Range(
                editor.document.positionAt(0),
                editor.document.positionAt(editor.document.getText().length)
            );
            
            await editor.edit(editBuilder => {
                editBuilder.replace(fullRange, generatedComment.commentedCode);
            });

            vscode.window.showInformationMessage(`Applied commented code: ${generatedComment.metadata.commentStyle} style`);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to apply commented code: ${error}`);
        }
    }

    /**
     * Apply examples to the current document
     */
    public async applyExamples(generatedExample: GeneratedExamples): Promise<void> {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('No active editor to apply examples');
            return;
        }

        try {
            // Insert examples at the end of the document
            const examplesText = generatedExample.examples.join('\n\n');
            const endPosition = editor.document.positionAt(editor.document.getText().length);
            
            await editor.edit(editBuilder => {
                editBuilder.insert(endPosition, `\n\n# Examples\n\n${examplesText}`);
            });

            vscode.window.showInformationMessage(`Applied ${generatedExample.examples.length} examples`);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to apply examples: ${error}`);
        }
    }

    /**
     * Copy content to clipboard
     */
    public async copyContent(content: string, type: string): Promise<void> {
        try {
            await vscode.env.clipboard.writeText(content);
            vscode.window.showInformationMessage(`${type} copied to clipboard`);
        } catch (error) {
            vscode.window.showErrorMessage(`Failed to copy ${type}: ${error}`);
        }
    }

    /**
     * Clear all results
     */
    public clearResults(): void {
        this.generatedDocs = [];
        this.generatedComments = [];
        this.generatedExamples = [];
        this.refresh();
    }

    /**
     * Get current results
     */
    public getCurrentResults(): {
        generatedDocs: GeneratedDocumentation[];
        generatedComments: GeneratedComments[];
        generatedExamples: GeneratedExamples[];
    } {
        return {
            generatedDocs: [...this.generatedDocs],
            generatedComments: [...this.generatedComments],
            generatedExamples: [...this.generatedExamples]
        };
    }

    /**
     * Get available documentation templates for a language
     */
    public getAvailableDocumentationTemplates(language: string): string[] {
        return this.aiDocumentationService.getAvailableDocumentationTemplates(language);
    }

    /**
     * Get available comment templates for a language
     */
    public getAvailableCommentTemplates(language: string): string[] {
        return this.aiDocumentationService.getAvailableCommentTemplates(language);
    }

    /**
     * Get available example templates for a language
     */
    public getAvailableExampleTemplates(language: string): string[] {
        return this.aiDocumentationService.getAvailableExampleTemplates(language);
    }
}

export class AIDocumentationItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly type: 'loading' | 'empty' | 'mode' | 'generated_doc' | 'generated_comment' | 'generated_example' | 'content' | 'explanation' | 'metadata' | 'tags' | 'section' | 'original_code' | 'commented_code' | 'comment' | 'example' | 'actions',
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly mode?: string,
        public readonly generatedDoc?: GeneratedDocumentation,
        public readonly generatedComment?: GeneratedComments,
        public readonly generatedExample?: GeneratedExamples
    ) {
        super(label, collapsibleState);

        this.tooltip = this.getTooltip();
        this.contextValue = type;
        this.iconPath = this.getIcon();

        if (type === 'generated_doc' && generatedDoc) {
            this.command = {
                command: 'codegiene.showDocumentationDetails',
                title: 'Show Documentation Details',
                arguments: [generatedDoc]
            };
        }

        if (type === 'generated_comment' && generatedComment) {
            this.command = {
                command: 'codegiene.showCommentDetails',
                title: 'Show Comment Details',
                arguments: [generatedComment]
            };
        }

        if (type === 'generated_example' && generatedExample) {
            this.command = {
                command: 'codegiene.showExampleDetails',
                title: 'Show Example Details',
                arguments: [generatedExample]
            };
        }
    }

    /**
     * Get tooltip for the item
     */
    private getTooltip(): string {
        switch (this.type) {
            case 'generated_doc':
                return this.generatedDoc?.explanation || 'Generated documentation';
            case 'generated_comment':
                return this.generatedComment?.explanation || 'Generated comments';
            case 'generated_example':
                return this.generatedExample?.explanation || 'Generated examples';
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
            case 'generated_doc':
                return new vscode.ThemeIcon('book');
            case 'generated_comment':
                return new vscode.ThemeIcon('comment');
            case 'generated_example':
                return new vscode.ThemeIcon('lightbulb');
            case 'content':
                return new vscode.ThemeIcon('symbol-text');
            case 'explanation':
                return new vscode.ThemeIcon('info');
            case 'metadata':
                return new vscode.ThemeIcon('symbol-property');
            case 'tags':
                return new vscode.ThemeIcon('tag');
            case 'section':
                return new vscode.ThemeIcon('symbol-namespace');
            case 'original_code':
                return new vscode.ThemeIcon('code');
            case 'commented_code':
                return new vscode.ThemeIcon('symbol-method');
            case 'comment':
                return new vscode.ThemeIcon('comment-discussion');
            case 'example':
                return new vscode.ThemeIcon('symbol-snippet');
            case 'actions':
                return new vscode.ThemeIcon('symbol-method');
            default:
                return undefined;
        }
    }
}
