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
exports.HealthItem = exports.CodegieneHealthProvider = void 0;
const vscode = __importStar(require("vscode"));
class CodegieneHealthProvider {
    constructor(extensionUri) {
        this.extensionUri = extensionUri;
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.fire;
        this.healthMetrics = null;
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    updateHealthMetrics(metrics) {
        this.healthMetrics = metrics;
        this.refresh();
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
        if (!this.healthMetrics) {
            return [new HealthItem('No health data available', vscode.TreeItemCollapsibleState.None, 'info')];
        }
        const items = [];
        // Overall health score
        const scoreColor = this.getScoreColor(this.healthMetrics.overallScore);
        items.push(new HealthItem(`🏥 Overall Health: ${scoreColor}${this.healthMetrics.overallScore}/100${scoreColor}`, vscode.TreeItemCollapsibleState.None, 'score'));
        // Summary
        items.push(new HealthItem(`📊 Summary`, vscode.TreeItemCollapsibleState.Collapsed, 'summary', undefined, this.getSummaryItems()));
        // Issues by severity
        if (Object.keys(this.healthMetrics.issuesBySeverity).length > 0) {
            items.push(new HealthItem(`🚨 Issues by Severity`, vscode.TreeItemCollapsibleState.Collapsed, 'severity', undefined, this.getSeverityItems()));
        }
        // Issues by type
        if (Object.keys(this.healthMetrics.issuesByType).length > 0) {
            items.push(new HealthItem(`🔍 Issues by Type`, vscode.TreeItemCollapsibleState.Collapsed, 'type', undefined, this.getTypeItems()));
        }
        // Analyzers used
        if (this.healthMetrics.analyzersUsed.length > 0) {
            items.push(new HealthItem(`⚙️ Analyzers Used`, vscode.TreeItemCollapsibleState.Collapsed, 'analyzers', undefined, this.getAnalyzerItems()));
        }
        return items;
    }
    getSummaryItems() {
        if (!this.healthMetrics)
            return [];
        return [
            new HealthItem(`Total Issues: ${this.healthMetrics.totalIssues}`, vscode.TreeItemCollapsibleState.None, 'info'),
            new HealthItem(`Files Analyzed: ${this.healthMetrics.filesAnalyzed}`, vscode.TreeItemCollapsibleState.None, 'info'),
            new HealthItem(`Duration: ${this.healthMetrics.duration.toFixed(2)}s`, vscode.TreeItemCollapsibleState.None, 'info')
        ];
    }
    getSeverityItems() {
        if (!this.healthMetrics)
            return [];
        return Object.entries(this.healthMetrics.issuesBySeverity).map(([severity, count]) => {
            const icon = this.getSeverityIcon(severity);
            return new HealthItem(`${icon} ${severity.charAt(0).toUpperCase() + severity.slice(1)}: ${count}`, vscode.TreeItemCollapsibleState.None, severity);
        });
    }
    getTypeItems() {
        if (!this.healthMetrics)
            return [];
        return Object.entries(this.healthMetrics.issuesByType).map(([type, count]) => {
            const icon = this.getTypeIcon(type);
            return new HealthItem(`${icon} ${type.charAt(0).toUpperCase() + type.slice(1)}: ${count}`, vscode.TreeItemCollapsibleState.None, type);
        });
    }
    getAnalyzerItems() {
        if (!this.healthMetrics)
            return [];
        return this.healthMetrics.analyzersUsed.map(analyzer => {
            return new HealthItem(`🔧 ${analyzer.charAt(0).toUpperCase() + analyzer.slice(1)}`, vscode.TreeItemCollapsibleState.None, 'analyzer');
        });
    }
    getScoreColor(score) {
        if (score >= 80)
            return '🟢';
        if (score >= 60)
            return '🟡';
        if (score >= 40)
            return '🟠';
        return '🔴';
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
    getTypeIcon(type) {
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
exports.CodegieneHealthProvider = CodegieneHealthProvider;
class HealthItem extends vscode.TreeItem {
    constructor(label, collapsibleState, type, data, children) {
        super(label, collapsibleState);
        this.label = label;
        this.collapsibleState = collapsibleState;
        this.type = type;
        this.data = data;
        this.children = children;
        this.contextValue = type;
        if (children) {
            this.contextValue = 'group';
        }
    }
    getChildren() {
        return this.children || [];
    }
}
exports.HealthItem = HealthItem;
//# sourceMappingURL=codegieneHealthProvider.js.map