import * as vscode from 'vscode';
import { CodegieneIssue } from './codegieneService';

export class CodegieneProvider implements vscode.TreeDataProvider<CodegieneItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<CodegieneItem | undefined | null | void> = new vscode.EventEmitter<CodegieneItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<CodegieneItem | undefined | null | void> = this._onDidChangeTreeData.fire;

    private issues: CodegieneIssue[] = [];

    constructor(private readonly extensionUri: vscode.Uri) {}

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    updateIssues(issues: CodegieneIssue[]): void {
        this.issues = issues;
        this.refresh();
    }

    getTreeItem(element: CodegieneItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: CodegieneItem): Thenable<CodegieneItem[]> {
        if (!element) {
            return this.getRootItems();
        }
        return Promise.resolve(element.getChildren());
    }

    private async getRootItems(): Promise<CodegieneItem[]> {
        if (this.issues.length === 0) {
            return [new CodegieneItem('No issues found', vscode.TreeItemCollapsibleState.None, 'info')];
        }

        // Group issues by severity
        const criticalIssues = this.issues.filter(issue => issue.severity === 'critical');
        const highIssues = this.issues.filter(issue => issue.severity === 'high');
        const mediumIssues = this.issues.filter(issue => issue.severity === 'medium');
        const lowIssues = this.issues.filter(issue => issue.severity === 'low');

        const items: CodegieneItem[] = [];

        if (criticalIssues.length > 0) {
            items.push(new CodegieneItem(
                `🚨 Critical Issues (${criticalIssues.length})`,
                vscode.TreeItemCollapsibleState.Collapsed,
                'critical',
                undefined,
                criticalIssues
            ));
        }

        if (highIssues.length > 0) {
            items.push(new CodegieneItem(
                `🔴 High Issues (${highIssues.length})`,
                vscode.TreeItemCollapsibleState.Collapsed,
                'high',
                undefined,
                highIssues
            ));
        }

        if (mediumIssues.length > 0) {
            items.push(new CodegieneItem(
                `🟡 Medium Issues (${mediumIssues.length})`,
                vscode.TreeItemCollapsibleState.Collapsed,
                'medium',
                undefined,
                mediumIssues
            ));
        }

        if (lowIssues.length > 0) {
            items.push(new CodegieneItem(
                `🟢 Low Issues (${lowIssues.length})`,
                vscode.TreeItemCollapsibleState.Collapsed,
                'low',
                undefined,
                lowIssues
            ));
        }

        return items;
    }
}

export class CodegieneItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly severity: string,
        public readonly issue?: CodegieneIssue,
        public readonly children?: CodegieneIssue[]
    ) {
        super(label, collapsibleState);

        if (issue) {
            this.tooltip = `${issue.message}\nFile: ${issue.file_path}\nLine: ${issue.line}\nAnalyzer: ${issue.analyzer}`;
            this.description = `${issue.file_path}:${issue.line}`;
            this.contextValue = 'issue';
            
            // Set icon based on severity
            this.iconPath = this.getSeverityIcon(severity);
            
            // Add command to open file at specific line
            this.command = {
                command: 'vscode.open',
                title: 'Open File',
                arguments: [
                    vscode.Uri.file(issue.file_path),
                    {
                        selection: new vscode.Range(
                            issue.line - 1,
                            issue.column - 1,
                            issue.line - 1,
                            issue.column - 1
                        )
                    }
                ]
            };
        } else if (children) {
            this.contextValue = 'severityGroup';
            this.iconPath = this.getSeverityIcon(severity);
        } else {
            this.contextValue = 'info';
        }
    }

    getChildren(): CodegieneItem[] {
        if (!this.children) {
            return [];
        }

        return this.children.map(issue => new CodegieneItem(
            `${issue.code}: ${issue.message}`,
            vscode.TreeItemCollapsibleState.None,
            issue.severity,
            issue
        ));
    }

    private getSeverityIcon(severity: string): { light: string; dark: string } {
        const iconPath = this.getIconPath(severity);
        return {
            light: iconPath,
            dark: iconPath
        };
    }

    private getIconPath(severity: string): string {
        // For now, return a simple icon path
        // In a real extension, you'd have actual icon files
        return '';
    }
}
