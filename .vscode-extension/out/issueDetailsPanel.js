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
exports.IssueDetailsPanel = void 0;
const vscode = __importStar(require("vscode"));
class IssueDetailsPanel {
    static createOrShow(issue, extensionUri) {
        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;
        if (IssueDetailsPanel.currentPanel) {
            IssueDetailsPanel.currentPanel.reveal(column);
            IssueDetailsPanel.currentPanel.update(issue);
        }
        else {
            const panel = vscode.window.createWebviewPanel(IssueDetailsPanel.viewType, 'Issue Details', column || vscode.ViewColumn.One, {
                enableScripts: true,
                localResourceRoots: [extensionUri]
            });
            IssueDetailsPanel.currentPanel = new IssueDetailsPanel(panel, extensionUri);
            IssueDetailsPanel.currentPanel.update(issue);
        }
    }
    constructor(panel, extensionUri) {
        this.panel = panel;
        this.extensionUri = extensionUri;
        this.panel.onDidDispose(() => {
            IssueDetailsPanel.currentPanel = undefined;
        });
    }
    update(issue) {
        this.panel.title = `Issue: ${issue.code}`;
        this.panel.webview.html = this.getWebviewContent(issue);
    }
    reveal(column) {
        this.panel.reveal(column);
    }
    getWebviewContent(issue) {
        const severityColor = this.getSeverityColor(issue.severity);
        const severityIcon = this.getSeverityIcon(issue.severity);
        return `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Issue Details</title>
                <style>
                    body {
                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        padding: 20px;
                        background-color: var(--vscode-editor-background);
                        color: var(--vscode-editor-foreground);
                    }
                    .header {
                        border-bottom: 2px solid ${severityColor};
                        padding-bottom: 15px;
                        margin-bottom: 20px;
                    }
                    .severity-badge {
                        display: inline-block;
                        padding: 4px 12px;
                        border-radius: 12px;
                        font-size: 12px;
                        font-weight: bold;
                        color: white;
                        background-color: ${severityColor};
                    }
                    .issue-code {
                        font-family: 'Monaco', 'Menlo', monospace;
                        background-color: var(--vscode-textBlockQuote-background);
                        padding: 8px 12px;
                        border-radius: 4px;
                        margin: 10px 0;
                    }
                    .detail-section {
                        margin: 20px 0;
                        padding: 15px;
                        background-color: var(--vscode-textBlockQuote-background);
                        border-radius: 6px;
                    }
                    .detail-label {
                        font-weight: bold;
                        color: var(--vscode-textPreformat-foreground);
                        margin-bottom: 5px;
                    }
                    .detail-value {
                        margin-bottom: 15px;
                    }
                    .file-path {
                        font-family: 'Monaco', 'Menlo', monospace;
                        color: var(--vscode-textLink-foreground);
                    }
                    .message {
                        font-size: 16px;
                        line-height: 1.5;
                        margin: 15px 0;
                    }
                    .actions {
                        margin-top: 30px;
                        padding-top: 20px;
                        border-top: 1px solid var(--vscode-textSeparator-foreground);
                    }
                    .action-button {
                        display: inline-block;
                        padding: 8px 16px;
                        margin-right: 10px;
                        background-color: var(--vscode-button-background);
                        color: var(--vscode-button-foreground);
                        border: none;
                        border-radius: 4px;
                        cursor: pointer;
                        text-decoration: none;
                    }
                    .action-button:hover {
                        background-color: var(--vscode-button-hoverBackground);
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>${severityIcon} ${issue.code}</h1>
                    <span class="severity-badge">${issue.severity.toUpperCase()}</span>
                </div>

                <div class="message">
                    <strong>Message:</strong><br>
                    ${issue.message}
                </div>

                <div class="detail-section">
                    <div class="detail-label">File Location</div>
                    <div class="detail-value">
                        <span class="file-path">${issue.file_path}</span><br>
                        Line: ${issue.line}, Column: ${issue.column}
                    </div>

                    <div class="detail-label">Analyzer</div>
                    <div class="detail-value">${issue.analyzer}</div>

                    <div class="detail-label">Issue Code</div>
                    <div class="detail-value">
                        <div class="issue-code">${issue.code}</div>
                    </div>
                </div>

                <div class="actions">
                    <button class="action-button" onclick="openFile()">Open File</button>
                    <button class="action-button" onclick="goToLine()">Go to Line</button>
                    <button class="action-button" onclick="copyDetails()">Copy Details</button>
                </div>

                <script>
                    function openFile() {
                        vscode.postMessage({
                            command: 'openFile',
                            filePath: '${issue.file_path}'
                        });
                    }

                    function goToLine() {
                        vscode.postMessage({
                            command: 'goToLine',
                            filePath: '${issue.file_path}',
                            line: ${issue.line},
                            column: ${issue.column}
                        });
                    }

                    function copyDetails() {
                        const details = \`Issue: \${issue.code}\\nSeverity: \${issue.severity}\\nMessage: \${issue.message}\\nFile: \${issue.file_path}:${issue.line}:${issue.column}\\nAnalyzer: \${issue.analyzer}\`;
                        navigator.clipboard.writeText(details);
                    }
                </script>
            </body>
            </html>
        `;
    }
    getSeverityColor(severity) {
        switch (severity.toLowerCase()) {
            case 'critical': return '#dc3545';
            case 'high': return '#fd7e14';
            case 'medium': return '#ffc107';
            case 'low': return '#28a745';
            default: return '#6c757d';
        }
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
exports.IssueDetailsPanel = IssueDetailsPanel;
IssueDetailsPanel.viewType = 'codegiene.issueDetails';
//# sourceMappingURL=issueDetailsPanel.js.map