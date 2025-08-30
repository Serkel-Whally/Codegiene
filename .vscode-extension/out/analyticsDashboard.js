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
exports.AnalyticsDashboard = void 0;
const vscode = __importStar(require("vscode"));
class AnalyticsDashboard {
    constructor(panel, extensionUri) {
        this.panel = panel;
        this.extensionUri = extensionUri;
        this.analyticsData = this.getDefaultAnalyticsData();
        this.panel.onDidDispose(() => {
            AnalyticsDashboard.currentPanel = undefined;
        });
        // Handle webview messages
        this.panel.webview.onDidReceiveMessage(message => this.handleMessage(message), undefined, []);
    }
    static createOrShow(extensionUri) {
        const column = vscode.window.activeTextEditor
            ? vscode.window.activeTextEditor.viewColumn
            : undefined;
        if (AnalyticsDashboard.currentPanel) {
            AnalyticsDashboard.currentPanel.reveal(column);
        }
        else {
            const panel = vscode.window.createWebviewPanel(AnalyticsDashboard.viewType, 'Codegiene Analytics', column || vscode.ViewColumn.One, {
                enableScripts: true,
                localResourceRoots: [extensionUri]
            });
            AnalyticsDashboard.currentPanel = new AnalyticsDashboard(panel, extensionUri);
        }
    }
    updateAnalytics(issues, healthScore, duration, filesAnalyzed) {
        this.analyticsData = this.calculateAnalytics(issues, healthScore, duration, filesAnalyzed);
        this.updateWebview();
    }
    calculateAnalytics(issues, healthScore, duration, filesAnalyzed) {
        const issuesBySeverity = {};
        const issuesByType = {};
        const issuesByAnalyzer = {};
        const issuesByFile = {};
        // Count issues by various categories
        for (const issue of issues) {
            // By severity
            issuesBySeverity[issue.severity] = (issuesBySeverity[issue.severity] || 0) + 1;
            // By analyzer
            issuesByAnalyzer[issue.analyzer] = (issuesByAnalyzer[issue.analyzer] || 0) + 1;
            // By file
            issuesByFile[issue.file_path] = (issuesByFile[issue.file_path] || 0) + 1;
            // By type (infer from analyzer and severity)
            const type = this.inferIssueType(issue);
            issuesByType[type] = (issuesByType[type] || 0) + 1;
        }
        // Add current health score to history
        const healthScoreHistory = [...this.analyticsData.healthScoreHistory];
        healthScoreHistory.push({
            timestamp: Date.now(),
            score: healthScore
        });
        // Keep only last 30 entries
        if (healthScoreHistory.length > 30) {
            healthScoreHistory.splice(0, healthScoreHistory.length - 30);
        }
        return {
            totalIssues: issues.length,
            issuesBySeverity,
            issuesByType,
            issuesByAnalyzer,
            issuesByFile,
            healthScore,
            healthScoreHistory,
            analysisDuration: duration,
            filesAnalyzed,
            lastAnalysis: new Date()
        };
    }
    inferIssueType(issue) {
        // Infer issue type based on analyzer and code patterns
        if (issue.analyzer === 'bandit')
            return 'Security';
        if (issue.analyzer === 'complexity')
            return 'Complexity';
        if (issue.analyzer === 'pylint') {
            if (issue.code.includes('C011') || issue.code.includes('C010'))
                return 'Style';
            if (issue.code.includes('W06') || issue.code.includes('W07'))
                return 'Warning';
            return 'Quality';
        }
        if (issue.analyzer === 'semgrep')
            return 'Security';
        return 'Other';
    }
    updateWebview() {
        this.panel.webview.html = this.getWebviewContent();
    }
    getWebviewContent() {
        const severityColors = {
            'critical': '#dc3545',
            'high': '#fd7e14',
            'medium': '#ffc107',
            'low': '#28a745'
        };
        const severityChartData = Object.entries(this.analyticsData.issuesBySeverity)
            .map(([severity, count]) => ({ severity, count, color: severityColors[severity] || '#6c757d' }));
        const analyzerChartData = Object.entries(this.analyticsData.issuesByAnalyzer)
            .map(([analyzer, count]) => ({ analyzer, count }));
        const healthScoreTrend = this.analyticsData.healthScoreHistory
            .map(entry => ({ x: new Date(entry.timestamp).toLocaleDateString(), y: entry.score }));
        return `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Codegiene Analytics</title>
                <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
                <style>
                    body {
                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        padding: 20px;
                        background-color: var(--vscode-editor-background);
                        color: var(--vscode-editor-foreground);
                        margin: 0;
                    }
                    .header {
                        text-align: center;
                        margin-bottom: 30px;
                        padding: 20px;
                        background-color: var(--vscode-textBlockQuote-background);
                        border-radius: 8px;
                    }
                    .metrics-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                        gap: 20px;
                        margin-bottom: 30px;
                    }
                    .metric-card {
                        background-color: var(--vscode-textBlockQuote-background);
                        padding: 20px;
                        border-radius: 8px;
                        text-align: center;
                    }
                    .metric-value {
                        font-size: 2em;
                        font-weight: bold;
                        margin-bottom: 10px;
                    }
                    .metric-label {
                        color: var(--vscode-descriptionForeground);
                        font-size: 0.9em;
                    }
                    .chart-container {
                        background-color: var(--vscode-textBlockQuote-background);
                        padding: 20px;
                        border-radius: 8px;
                        margin-bottom: 20px;
                    }
                    .chart-title {
                        text-align: center;
                        margin-bottom: 20px;
                        font-size: 1.2em;
                        font-weight: bold;
                    }
                    .health-score {
                        font-size: 3em;
                        font-weight: bold;
                        text-align: center;
                        margin: 20px 0;
                    }
                    .health-excellent { color: #28a745; }
                    .health-good { color: #17a2b8; }
                    .health-warning { color: #ffc107; }
                    .health-critical { color: #dc3545; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>📊 Codegiene Analytics Dashboard</h1>
                    <p>Comprehensive code quality metrics and insights</p>
                </div>

                <div class="metrics-grid">
                    <div class="metric-card">
                        <div class="metric-value">${this.analyticsData.totalIssues}</div>
                        <div class="metric-label">Total Issues</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value">${this.analyticsData.filesAnalyzed}</div>
                        <div class="metric-label">Files Analyzed</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value">${this.analyticsData.analysisDuration.toFixed(1)}s</div>
                        <div class="metric-label">Analysis Duration</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value">${this.analyticsData.lastAnalysis.toLocaleDateString()}</div>
                        <div class="metric-label">Last Analysis</div>
                    </div>
                </div>

                <div class="chart-container">
                    <div class="chart-title">Health Score Trend</div>
                    <div class="health-score ${this.getHealthScoreClass(this.analyticsData.healthScore)}">
                        ${this.analyticsData.healthScore}/100
                    </div>
                    <canvas id="healthTrendChart" width="400" height="200"></canvas>
                </div>

                <div class="chart-container">
                    <div class="chart-title">Issues by Severity</div>
                    <canvas id="severityChart" width="400" height="200"></canvas>
                </div>

                <div class="chart-container">
                    <div class="chart-title">Issues by Analyzer</div>
                    <canvas id="analyzerChart" width="400" height="200"></canvas>
                </div>

                <script>
                    // Health Score Trend Chart
                    const healthCtx = document.getElementById('healthTrendChart').getContext('2d');
                    new Chart(healthCtx, {
                        type: 'line',
                        data: {
                            labels: ${JSON.stringify(healthScoreTrend.map(d => d.x))},
                            datasets: [{
                                label: 'Health Score',
                                data: ${JSON.stringify(healthScoreTrend.map(d => d.y))},
                                borderColor: '#4F46E5',
                                backgroundColor: 'rgba(79, 70, 229, 0.1)',
                                tension: 0.4,
                                fill: true
                            }]
                        },
                        options: {
                            responsive: true,
                            scales: {
                                y: {
                                    beginAtZero: true,
                                    max: 100
                                }
                            },
                            plugins: {
                                legend: {
                                    display: false
                                }
                            }
                        }
                    });

                    // Severity Chart
                    const severityCtx = document.getElementById('severityChart').getContext('2d');
                    new Chart(severityCtx, {
                        type: 'doughnut',
                        data: {
                            labels: ${JSON.stringify(severityChartData.map(d => d.severity))},
                            datasets: [{
                                data: ${JSON.stringify(severityChartData.map(d => d.count))},
                                backgroundColor: ${JSON.stringify(severityChartData.map(d => d.color))},
                                borderWidth: 2
                            }]
                        },
                        options: {
                            responsive: true,
                            plugins: {
                                legend: {
                                    position: 'bottom'
                                }
                            }
                        }
                    });

                    // Analyzer Chart
                    const analyzerCtx = document.getElementById('analyzerChart').getContext('2d');
                    new Chart(analyzerCtx, {
                        type: 'bar',
                        data: {
                            labels: ${JSON.stringify(analyzerChartData.map(d => d.analyzer))},
                            datasets: [{
                                label: 'Issues Found',
                                data: ${JSON.stringify(analyzerChartData.map(d => d.count))},
                                backgroundColor: '#4F46E5',
                                borderColor: '#3730A3',
                                borderWidth: 1
                            }]
                        },
                        options: {
                            responsive: true,
                            scales: {
                                y: {
                                    beginAtZero: true
                                }
                            },
                            plugins: {
                                legend: {
                                    display: false
                                }
                            }
                        }
                    });
                </script>
            </body>
            </html>
        `;
    }
    getHealthScoreClass(score) {
        if (score >= 80)
            return 'health-excellent';
        if (score >= 60)
            return 'health-good';
        if (score >= 40)
            return 'health-warning';
        return 'health-critical';
    }
    handleMessage(message) {
        switch (message.command) {
            case 'refresh':
                this.updateWebview();
                break;
            case 'export':
                this.exportAnalytics();
                break;
        }
    }
    async exportAnalytics() {
        const content = JSON.stringify(this.analyticsData, null, 2);
        const uri = vscode.Uri.parse(`untitled:codegiene-analytics-${new Date().toISOString().split('T')[0]}.json`);
        const document = await vscode.workspace.openTextDocument(uri);
        const editor = await vscode.window.showTextDocument(document);
        await editor.edit(editBuilder => {
            editBuilder.insert(new vscode.Position(0, 0), content);
        });
    }
    getDefaultAnalyticsData() {
        return {
            totalIssues: 0,
            issuesBySeverity: {},
            issuesByType: {},
            issuesByAnalyzer: {},
            issuesByFile: {},
            healthScore: 100,
            healthScoreHistory: [],
            analysisDuration: 0,
            filesAnalyzed: 0,
            lastAnalysis: new Date()
        };
    }
    reveal(column) {
        this.panel.reveal(column);
    }
}
exports.AnalyticsDashboard = AnalyticsDashboard;
AnalyticsDashboard.viewType = 'codegiene.analytics';
//# sourceMappingURL=analyticsDashboard.js.map