import * as vscode from 'vscode';

export interface HealthMetrics {
    overallScore: number;
    issuesBySeverity: { [key: string]: number };
    issuesByType: { [key: string]: number };
    analyzersUsed: string[];
    totalIssues: number;
    filesAnalyzed: number;
    duration: number;
}

export class CodegieneHealthProvider implements vscode.TreeDataProvider<HealthItem> {
    private _onDidChangeTreeData: vscode.EventEmitter<HealthItem | undefined | null | void> = new vscode.EventEmitter<HealthItem | undefined | null | void>();
    readonly onDidChangeTreeData: vscode.Event<HealthItem | undefined | null | void> = this._onDidChangeTreeData.fire;

    private healthMetrics: HealthMetrics | null = null;

    constructor(private readonly extensionUri: vscode.Uri) {}

    refresh(): void {
        this._onDidChangeTreeData.fire();
    }

    updateHealthMetrics(metrics: HealthMetrics): void {
        this.healthMetrics = metrics;
        this.refresh();
    }

    getTreeItem(element: HealthItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: HealthItem): Thenable<HealthItem[]> {
        if (!element) {
            return this.getRootItems();
        }
        return Promise.resolve(element.getChildren());
    }

    private async getRootItems(): Promise<HealthItem[]> {
        if (!this.healthMetrics) {
            return [new HealthItem('No health data available', vscode.TreeItemCollapsibleState.None, 'info')];
        }

        const items: HealthItem[] = [];

        // Overall health score
        const scoreColor = this.getScoreColor(this.healthMetrics.overallScore);
        items.push(new HealthItem(
            `🏥 Overall Health: ${scoreColor}${this.healthMetrics.overallScore}/100${scoreColor}`,
            vscode.TreeItemCollapsibleState.None,
            'score'
        ));

        // Summary
        items.push(new HealthItem(
            `📊 Summary`,
            vscode.TreeItemCollapsibleState.Collapsed,
            'summary',
            undefined,
            this.getSummaryItems()
        ));

        // Issues by severity
        if (Object.keys(this.healthMetrics.issuesBySeverity).length > 0) {
            items.push(new HealthItem(
                `🚨 Issues by Severity`,
                vscode.TreeItemCollapsibleState.Collapsed,
                'severity',
                undefined,
                this.getSeverityItems()
            ));
        }

        // Issues by type
        if (Object.keys(this.healthMetrics.issuesByType).length > 0) {
            items.push(new HealthItem(
                `🔍 Issues by Type`,
                vscode.TreeItemCollapsibleState.Collapsed,
                'type',
                undefined,
                this.getTypeItems()
            ));
        }

        // Analyzers used
        if (this.healthMetrics.analyzersUsed.length > 0) {
            items.push(new HealthItem(
                `⚙️ Analyzers Used`,
                vscode.TreeItemCollapsibleState.Collapsed,
                'analyzers',
                undefined,
                this.getAnalyzerItems()
            ));
        }

        return items;
    }

    private getSummaryItems(): HealthItem[] {
        if (!this.healthMetrics) return [];

        return [
            new HealthItem(`Total Issues: ${this.healthMetrics.totalIssues}`, vscode.TreeItemCollapsibleState.None, 'info'),
            new HealthItem(`Files Analyzed: ${this.healthMetrics.filesAnalyzed}`, vscode.TreeItemCollapsibleState.None, 'info'),
            new HealthItem(`Duration: ${this.healthMetrics.duration.toFixed(2)}s`, vscode.TreeItemCollapsibleState.None, 'info')
        ];
    }

    private getSeverityItems(): HealthItem[] {
        if (!this.healthMetrics) return [];

        return Object.entries(this.healthMetrics.issuesBySeverity).map(([severity, count]) => {
            const icon = this.getSeverityIcon(severity);
            return new HealthItem(
                `${icon} ${severity.charAt(0).toUpperCase() + severity.slice(1)}: ${count}`,
                vscode.TreeItemCollapsibleState.None,
                severity
            );
        });
    }

    private getTypeItems(): HealthItem[] {
        if (!this.healthMetrics) return [];

        return Object.entries(this.healthMetrics.issuesByType).map(([type, count]) => {
            const icon = this.getTypeIcon(type);
            return new HealthItem(
                `${icon} ${type.charAt(0).toUpperCase() + type.slice(1)}: ${count}`,
                vscode.TreeItemCollapsibleState.None,
                type
            );
        });
    }

    private getAnalyzerItems(): HealthItem[] {
        if (!this.healthMetrics) return [];

        return this.healthMetrics.analyzersUsed.map(analyzer => {
            return new HealthItem(
                `🔧 ${analyzer.charAt(0).toUpperCase() + analyzer.slice(1)}`,
                vscode.TreeItemCollapsibleState.None,
                'analyzer'
            );
        });
    }

    private getScoreColor(score: number): string {
        if (score >= 80) return '🟢';
        if (score >= 60) return '🟡';
        if (score >= 40) return '🟠';
        return '🔴';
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

    private getTypeIcon(type: string): string {
        switch (type.toLowerCase()) {
            case 'security': return '🔒';
            case 'performance': return '⚡';
            case 'maintainability': return '🧹';
            case 'style': return '🎨';
            case 'quality': return '✨';
            default: return '📝';
        }
    }
}

export class HealthItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState,
        public readonly type: string,
        public readonly data?: any,
        public readonly children?: HealthItem[]
    ) {
        super(label, collapsibleState);

        this.contextValue = type;
        
        if (children) {
            this.contextValue = 'group';
        }
    }

    getChildren(): HealthItem[] {
        return this.children || [];
    }
}
