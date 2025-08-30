import * as vscode from 'vscode';
import { CodegieneIssue } from './codegieneService';

export interface IssueFilter {
    severity?: string[];
    analyzer?: string[];
    filePath?: string;
    searchText?: string;
    showResolved?: boolean;
}

export interface IssueSort {
    field: 'severity' | 'file' | 'line' | 'analyzer' | 'message';
    direction: 'asc' | 'desc';
}

export class AdvancedIssuesProvider implements vscode.TreeDataProvider<AdvancedIssueItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<AdvancedIssueItem | undefined | null | void> = new vscode.EventEmitter<AdvancedIssueItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<AdvancedIssueItem | undefined | null | void> = this._onDidChangeTreeData.fire;

    private issues: CodegieneIssue[] = [];
    private filteredIssues: CodegieneIssue[] = [];
    private currentFilter: IssueFilter = {};
    private currentSort: IssueSort = { field: 'severity', direction: 'desc' };

    constructor(private readonly extensionUri: vscode.Uri) {}

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    updateIssues(issues: CodegieneIssue[]): void {
        this.issues = issues;
        this.applyFilterAndSort();
        this.refresh();
    }

    setFilter(filter: Partial<IssueFilter>): void {
        this.currentFilter = { ...this.currentFilter, ...filter };
        this.applyFilterAndSort();
        this.refresh();
    }

    setSort(sort: IssueSort): void {
        this.currentSort = sort;
        this.applyFilterAndSort();
        this.refresh();
    }

    clearFilter(): void {
        this.currentFilter = {};
        this.applyFilterAndSort();
        this.refresh();
    }

    getFilteredIssueCount(): number {
        return this.filteredIssues.length;
    }

    getTotalIssueCount(): number {
        return this.issues.length;
    }

    private applyFilterAndSort(): void {
        // Apply filters
        this.filteredIssues = this.issues.filter(issue => {
            // Severity filter
            if (this.currentFilter.severity && this.currentFilter.severity.length > 0) {
                if (!this.currentFilter.severity.includes(issue.severity)) {
                    return false;
                }
            }

            // Analyzer filter
            if (this.currentFilter.analyzer && this.currentFilter.analyzer.length > 0) {
                if (!this.currentFilter.analyzer.includes(issue.analyzer)) {
                    return false;
                }
            }

            // File path filter
            if (this.currentFilter.filePath) {
                if (!issue.file_path.toLowerCase().includes(this.currentFilter.filePath.toLowerCase())) {
                    return false;
                }
            }

            // Search text filter
            if (this.currentFilter.searchText) {
                const searchLower = this.currentFilter.searchText.toLowerCase();
                if (!issue.message.toLowerCase().includes(searchLower) &&
                    !issue.code.toLowerCase().includes(searchLower)) {
                    return false;
                }
            }

            return true;
        });

        // Apply sorting
        this.filteredIssues.sort((a, b) => {
            let aValue: any, bValue: any;

            switch (this.currentSort.field) {
                case 'severity':
                    aValue = this.getSeverityWeight(a.severity);
                    bValue = this.getSeverityWeight(b.severity);
                    break;
                case 'file':
                    aValue = a.file_path.toLowerCase();
                    bValue = b.file_path.toLowerCase();
                    break;
                case 'line':
                    aValue = a.line;
                    bValue = b.line;
                    break;
                case 'analyzer':
                    aValue = a.analyzer.toLowerCase();
                    bValue = b.analyzer.toLowerCase();
                    break;
                case 'message':
                    aValue = a.message.toLowerCase();
                    bValue = b.message.toLowerCase();
                    break;
                default:
                    aValue = a.severity;
                    bValue = b.severity;
            }

            if (this.currentSort.direction === 'asc') {
                return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
            } else {
                return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
            }
        });
    }

    private getSeverityWeight(severity: string): number {
        const weights = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
        return weights[severity as keyof typeof weights] || 0;
    }

    getTreeItem(element: AdvancedIssueItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: AdvancedIssueItem): Thenable<AdvancedIssueItem[]> {
        if (!element) {
            return this.getRootItems();
        }
        return Promise.resolve(element.getChildren());
    }

    private async getRootItems(): Promise<AdvancedIssueItem[]> {
        if (this.filteredIssues.length === 0) {
            return [new AdvancedIssueItem('No issues found', vscode.TreeItemCollapsibleState.None, 'info')];
        }

        const items: AdvancedIssueItem[] = [];

        // Add filter summary
        if (Object.keys(this.currentFilter).length > 0) {
            const filterSummary = new AdvancedIssueItem(
                `🔍 Filtered: ${this.filteredIssues.length}/${this.issues.length} issues`,
                vscode.TreeItemCollapsibleState.None,
                'filter-summary'
            );
            filterSummary.tooltip = `Active filters: ${this.getFilterDescription()}`;
            items.push(filterSummary);
        }

        // Group by severity
        const severityGroups = this.groupBySeverity();
        for (const [severity, issues] of Object.entries(severityGroups)) {
            if (issues.length > 0) {
                items.push(new AdvancedIssueItem(
                    `${this.getSeverityIcon(severity)} ${severity.charAt(0).toUpperCase() + severity.slice(1)} (${issues.length})`,
                    vscode.TreeItemCollapsibleState.Collapsed,
                    'severity-group',
                    undefined,
                    issues
                ));
            }
        }

        // Add sort indicator
        const sortIndicator = new AdvancedIssueItem(
            `📊 Sorted by: ${this.currentSort.field} (${this.currentSort.direction})`,
            vscode.TreeItemCollapsibleState.None,
            'sort-indicator'
        );
        items.push(sortIndicator);

        return items;
    }

    private groupBySeverity(): { [key: string]: CodegieneIssue[] } {
        const groups: { [key: string]: CodegieneIssue[] } = {};
        
        for (const issue of this.filteredIssues) {
            if (!groups[issue.severity]) {
                groups[issue.severity] = [];
            }
            groups[issue.severity].push(issue);
        }

        return groups;
    }

    private getFilterDescription(): string {
        const descriptions: string[] = [];
        
        if (this.currentFilter.severity && this.currentFilter.severity.length > 0) {
            descriptions.push(`Severity: ${this.currentFilter.severity.join(', ')}`);
        }
        
        if (this.currentFilter.analyzer && this.currentFilter.analyzer.length > 0) {
            descriptions.push(`Analyzer: ${this.currentFilter.analyzer.join(', ')}`);
        }
        
        if (this.currentFilter.filePath) {
            descriptions.push(`File: ${this.currentFilter.filePath}`);
        }
        
        if (this.currentFilter.searchText) {
            descriptions.push(`Search: "${this.currentFilter.searchText}"`);
        }

        return descriptions.join(' | ') || 'None';
    }

    private getSeverityIcon(severity: string): string {
        switch (severity.toLowerCase()) {
            case 'critical': return '🚨';
            case 'high': return '🔴';
            case 'medium': return '🟡';
            case 'low': return '🟢';
            default: return '❓';
        }
    }
}

export class AdvancedIssueItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly type: string,
        public readonly issue?: CodegieneIssue,
        public readonly children?: CodegieneIssue[]
    ) {
        super(label, collapsibleState);

        this.contextValue = type;
        
        if (issue) {
            this.tooltip = `${issue.message}\nFile: ${issue.file_path}\nLine: ${issue.line}\nAnalyzer: ${issue.analyzer}`;
            this.description = `${issue.file_path}:${issue.line}`;
            this.contextValue = 'issue';
            
            // Set icon based on severity
            this.iconPath = this.getSeverityIcon(issue.severity);
            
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
            this.contextValue = 'severity-group';
            this.iconPath = this.getIconPath(type);
        } else {
            this.contextValue = type;
        }
    }

    getChildren(): AdvancedIssueItem[] {
        if (!this.children) {
            return [];
        }

        return this.children.map(issue => new AdvancedIssueItem(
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

    private getIconPath(type: string): string {
        // For now, return a simple icon path
        // In a real extension, you'd have actual icon files
        return '';
    }
}
