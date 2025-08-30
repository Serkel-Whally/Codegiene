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
exports.AdvancedIssueItem = exports.AdvancedIssuesProvider = void 0;
const vscode = __importStar(require("vscode"));
class AdvancedIssuesProvider {
    constructor(extensionUri) {
        this.extensionUri = extensionUri;
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.fire;
        this.issues = [];
        this.filteredIssues = [];
        this.currentFilter = {};
        this.currentSort = { field: 'severity', direction: 'desc' };
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    updateIssues(issues) {
        this.issues = issues;
        this.applyFilterAndSort();
        this.refresh();
    }
    setFilter(filter) {
        this.currentFilter = { ...this.currentFilter, ...filter };
        this.applyFilterAndSort();
        this.refresh();
    }
    setSort(sort) {
        this.currentSort = sort;
        this.applyFilterAndSort();
        this.refresh();
    }
    clearFilter() {
        this.currentFilter = {};
        this.applyFilterAndSort();
        this.refresh();
    }
    getFilteredIssueCount() {
        return this.filteredIssues.length;
    }
    getTotalIssueCount() {
        return this.issues.length;
    }
    applyFilterAndSort() {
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
            let aValue, bValue;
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
            }
            else {
                return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
            }
        });
    }
    getSeverityWeight(severity) {
        const weights = { 'critical': 4, 'high': 3, 'medium': 2, 'low': 1 };
        return weights[severity] || 0;
    }
    getTreeItem(element) {
        return element;
    }
    getChildren(element) {
        if (!element) {
            return this.getRootItems();
        }
        return Promise.resolve(element.getChildren());
    }
    async getRootItems() {
        if (this.filteredIssues.length === 0) {
            return [new AdvancedIssueItem('No issues found', vscode.TreeItemCollapsibleState.None, 'info')];
        }
        const items = [];
        // Add filter summary
        if (Object.keys(this.currentFilter).length > 0) {
            const filterSummary = new AdvancedIssueItem(`🔍 Filtered: ${this.filteredIssues.length}/${this.issues.length} issues`, vscode.TreeItemCollapsibleState.None, 'filter-summary');
            filterSummary.tooltip = `Active filters: ${this.getFilterDescription()}`;
            items.push(filterSummary);
        }
        // Group by severity
        const severityGroups = this.groupBySeverity();
        for (const [severity, issues] of Object.entries(severityGroups)) {
            if (issues.length > 0) {
                items.push(new AdvancedIssueItem(`${this.getSeverityIcon(severity)} ${severity.charAt(0).toUpperCase() + severity.slice(1)} (${issues.length})`, vscode.TreeItemCollapsibleState.Collapsed, 'severity-group', undefined, issues));
            }
        }
        // Add sort indicator
        const sortIndicator = new AdvancedIssueItem(`📊 Sorted by: ${this.currentSort.field} (${this.currentSort.direction})`, vscode.TreeItemCollapsibleState.None, 'sort-indicator');
        items.push(sortIndicator);
        return items;
    }
    groupBySeverity() {
        const groups = {};
        for (const issue of this.filteredIssues) {
            if (!groups[issue.severity]) {
                groups[issue.severity] = [];
            }
            groups[issue.severity].push(issue);
        }
        return groups;
    }
    getFilterDescription() {
        const descriptions = [];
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
    getSeverityIcon(severity) {
        switch (severity.toLowerCase()) {
            case 'critical': return '🚨';
            case 'high': return '🔴';
            case 'medium': return '🟡';
            case 'low': return '🟢';
            default: return '❓';
        }
    }
}
exports.AdvancedIssuesProvider = AdvancedIssuesProvider;
class AdvancedIssueItem extends vscode.TreeItem {
    constructor(label, collapsibleState, type, issue, children) {
        super(label, collapsibleState);
        this.label = label;
        this.collapsibleState = collapsibleState;
        this.type = type;
        this.issue = issue;
        this.children = children;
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
                        selection: new vscode.Range(issue.line - 1, issue.column - 1, issue.line - 1, issue.column - 1)
                    }
                ]
            };
        }
        else if (children) {
            this.contextValue = 'severity-group';
            this.iconPath = this.getIconPath(type);
        }
        else {
            this.contextValue = type;
        }
    }
    getChildren() {
        if (!this.children) {
            return [];
        }
        return this.children.map(issue => new AdvancedIssueItem(`${issue.code}: ${issue.message}`, vscode.TreeItemCollapsibleState.None, issue.severity, issue));
    }
    getSeverityIcon(severity) {
        const iconPath = this.getIconPath(severity);
        return {
            light: iconPath,
            dark: iconPath
        };
    }
    getIconPath(type) {
        // For now, return a simple icon path
        // In a real extension, you'd have actual icon files
        return '';
    }
}
exports.AdvancedIssueItem = AdvancedIssueItem;
//# sourceMappingURL=advancedIssuesProvider.js.map