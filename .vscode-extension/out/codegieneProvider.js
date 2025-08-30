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
exports.CodegieneItem = exports.CodegieneProvider = void 0;
const vscode = __importStar(require("vscode"));
class CodegieneProvider {
    constructor(extensionUri) {
        this.extensionUri = extensionUri;
        this._onDidChangeTreeData = new vscode.EventEmitter();
        this.onDidChangeTreeData = this._onDidChangeTreeData.fire;
        this.issues = [];
    }
    refresh() {
        this._onDidChangeTreeData.fire();
    }
    updateIssues(issues) {
        this.issues = issues;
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
        if (this.issues.length === 0) {
            return [new CodegieneItem('No issues found', vscode.TreeItemCollapsibleState.None, 'info')];
        }
        // Group issues by severity
        const criticalIssues = this.issues.filter(issue => issue.severity === 'critical');
        const highIssues = this.issues.filter(issue => issue.severity === 'high');
        const mediumIssues = this.issues.filter(issue => issue.severity === 'medium');
        const lowIssues = this.issues.filter(issue => issue.severity === 'low');
        const items = [];
        if (criticalIssues.length > 0) {
            items.push(new CodegieneItem(`🚨 Critical Issues (${criticalIssues.length})`, vscode.TreeItemCollapsibleState.Collapsed, 'critical', undefined, criticalIssues));
        }
        if (highIssues.length > 0) {
            items.push(new CodegieneItem(`🔴 High Issues (${highIssues.length})`, vscode.TreeItemCollapsibleState.Collapsed, 'high', undefined, highIssues));
        }
        if (mediumIssues.length > 0) {
            items.push(new CodegieneItem(`🟡 Medium Issues (${mediumIssues.length})`, vscode.TreeItemCollapsibleState.Collapsed, 'medium', undefined, mediumIssues));
        }
        if (lowIssues.length > 0) {
            items.push(new CodegieneItem(`🟢 Low Issues (${lowIssues.length})`, vscode.TreeItemCollapsibleState.Collapsed, 'low', undefined, lowIssues));
        }
        return items;
    }
}
exports.CodegieneProvider = CodegieneProvider;
class CodegieneItem extends vscode.TreeItem {
    constructor(label, collapsibleState, severity, issue, children) {
        super(label, collapsibleState);
        this.label = label;
        this.collapsibleState = collapsibleState;
        this.severity = severity;
        this.issue = issue;
        this.children = children;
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
                        selection: new vscode.Range(issue.line - 1, issue.column - 1, issue.line - 1, issue.column - 1)
                    }
                ]
            };
        }
        else if (children) {
            this.contextValue = 'severityGroup';
            this.iconPath = this.getSeverityIcon(severity);
        }
        else {
            this.contextValue = 'info';
        }
    }
    getChildren() {
        if (!this.children) {
            return [];
        }
        return this.children.map(issue => new CodegieneItem(`${issue.code}: ${issue.message}`, vscode.TreeItemCollapsibleState.None, issue.severity, issue));
    }
    getSeverityIcon(severity) {
        const iconPath = this.getIconPath(severity);
        return {
            light: iconPath,
            dark: iconPath
        };
    }
    getIconPath(severity) {
        // For now, return a simple icon path
        // In a real extension, you'd have actual icon files
        return '';
    }
}
exports.CodegieneItem = CodegieneItem;
//# sourceMappingURL=codegieneProvider.js.map