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
exports.PerformanceDashboard = void 0;
const vscode = __importStar(require("vscode"));
const performanceMonitor_1 = require("./utils/performanceMonitor");
class PerformanceDashboard {
    constructor() {
        this.performanceMonitor = performanceMonitor_1.PerformanceMonitor.getInstance();
        this.disposable = this.performanceMonitor.onPerformanceReport(this.handlePerformanceReport.bind(this));
    }
    /**
     * Show the performance dashboard
     */
    show() {
        if (this.panel) {
            this.panel.reveal();
            return;
        }
        this.panel = vscode.window.createWebviewPanel(PerformanceDashboard.viewType, 'Codegiene Performance Dashboard', vscode.ViewColumn.One, {
            enableScripts: true,
            retainContextWhenHidden: true,
            localResourceRoots: [
                vscode.Uri.joinPath(vscode.extensions.getExtension('codegiene.codegiene').extensionUri, 'resources')
            ]
        });
        this.panel.webview.html = this.getWebviewContent();
        this.panel.webview.onDidReceiveMessage(this.handleMessage.bind(this));
        this.panel.onDidDispose(() => {
            this.panel = undefined;
        });
        // Initial data load
        this.updateDashboard();
    }
    /**
     * Handle messages from the webview
     */
    handleMessage(message) {
        switch (message.command) {
            case 'refresh':
                this.updateDashboard();
                break;
            case 'export':
                this.exportPerformanceData();
                break;
            case 'clear':
                this.clearPerformanceData();
                break;
            case 'toggleMonitoring':
                this.togglePerformanceMonitoring(message.enabled);
                break;
        }
    }
    /**
     * Handle performance report updates
     */
    handlePerformanceReport(reports) {
        if (this.panel) {
            this.panel.webview.postMessage({
                command: 'updateData',
                data: {
                    reports,
                    summary: this.performanceMonitor.getSummary(),
                    alerts: this.performanceMonitor.getPerformanceAlerts()
                }
            });
        }
    }
    /**
     * Update the dashboard with current data
     */
    updateDashboard() {
        if (!this.panel)
            return;
        const data = {
            reports: this.performanceMonitor.getAllReports(),
            summary: this.performanceMonitor.getSummary(),
            alerts: this.performanceMonitor.getPerformanceAlerts()
        };
        this.panel.webview.postMessage({
            command: 'updateData',
            data
        });
    }
    /**
     * Export performance data
     */
    async exportPerformanceData() {
        try {
            const data = this.performanceMonitor.exportData();
            const uri = await vscode.window.showSaveDialog({
                filters: {
                    'JSON Files': ['json']
                },
                suggestedName: `codegiene-performance-${new Date().toISOString().split('T')[0]}.json`
            });
            if (uri) {
                const encoder = new TextEncoder();
                await vscode.workspace.fs.writeFile(uri, encoder.encode(data));
                vscode.window.showInformationMessage('Performance data exported successfully');
            }
        }
        catch (error) {
            vscode.window.showErrorMessage(`Failed to export performance data: ${error}`);
        }
    }
    /**
     * Clear performance data
     */
    clearPerformanceData() {
        this.performanceMonitor.clearData();
        this.updateDashboard();
        vscode.window.showInformationMessage('Performance data cleared');
    }
    /**
     * Toggle performance monitoring
     */
    togglePerformanceMonitoring(enabled) {
        this.performanceMonitor.setEnabled(enabled);
        this.updateDashboard();
        vscode.window.showInformationMessage(`Performance monitoring ${enabled ? 'enabled' : 'disabled'}`);
    }
    /**
     * Get webview HTML content
     */
    getWebviewContent() {
        return `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Codegiene Performance Dashboard</title>
                <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
                <style>
                    body {
                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        margin: 0;
                        padding: 20px;
                        background-color: var(--vscode-editor-background);
                        color: var(--vscode-editor-foreground);
                    }
                    
                    .header {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        margin-bottom: 20px;
                        padding-bottom: 20px;
                        border-bottom: 1px solid var(--vscode-panel-border);
                    }
                    
                    .title {
                        font-size: 24px;
                        font-weight: 600;
                        margin: 0;
                    }
                    
                    .controls {
                        display: flex;
                        gap: 10px;
                    }
                    
                    .btn {
                        padding: 8px 16px;
                        border: 1px solid var(--vscode-button-border);
                        background: var(--vscode-button-background);
                        color: var(--vscode-button-foreground);
                        border-radius: 4px;
                        cursor: pointer;
                        font-size: 14px;
                    }
                    
                    .btn:hover {
                        background: var(--vscode-button-hoverBackground);
                    }
                    
                    .btn.secondary {
                        background: var(--vscode-button-secondaryBackground);
                        color: var(--vscode-button-secondaryForeground);
                    }
                    
                    .btn.secondary:hover {
                        background: var(--vscode-button-secondaryHoverBackground);
                    }
                    
                    .summary-cards {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                        gap: 20px;
                        margin-bottom: 30px;
                    }
                    
                    .summary-card {
                        background: var(--vscode-panel-background);
                        border: 1px solid var(--vscode-panel-border);
                        border-radius: 8px;
                        padding: 20px;
                        text-align: center;
                    }
                    
                    .summary-card h3 {
                        margin: 0 0 10px 0;
                        font-size: 14px;
                        color: var(--vscode-descriptionForeground);
                        text-transform: uppercase;
                        letter-spacing: 0.5px;
                    }
                    
                    .summary-card .value {
                        font-size: 32px;
                        font-weight: 700;
                        margin: 0;
                        color: var(--vscode-editor-foreground);
                    }
                    
                    .summary-card .unit {
                        font-size: 14px;
                        color: var(--vscode-descriptionForeground);
                        margin-top: 5px;
                    }
                    
                    .charts-container {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        gap: 30px;
                        margin-bottom: 30px;
                    }
                    
                    .chart-card {
                        background: var(--vscode-panel-background);
                        border: 1px solid var(--vscode-panel-border);
                        border-radius: 8px;
                        padding: 20px;
                    }
                    
                    .chart-card h3 {
                        margin: 0 0 20px 0;
                        font-size: 18px;
                        color: var(--vscode-editor-foreground);
                    }
                    
                    .alerts-container {
                        background: var(--vscode-panel-background);
                        border: 1px solid var(--vscode-panel-border);
                        border-radius: 8px;
                        padding: 20px;
                        margin-bottom: 30px;
                    }
                    
                    .alerts-container h3 {
                        margin: 0 0 20px 0;
                        font-size: 18px;
                        color: var(--vscode-editor-foreground);
                    }
                    
                    .alert {
                        padding: 12px;
                        border-radius: 4px;
                        margin-bottom: 10px;
                        border-left: 4px solid;
                    }
                    
                    .alert.warning {
                        background: rgba(255, 193, 7, 0.1);
                        border-left-color: #ffc107;
                        color: #856404;
                    }
                    
                    .alert.critical {
                        background: rgba(220, 53, 69, 0.1);
                        border-left-color: #dc3545;
                        color: #721c24;
                    }
                    
                    .operations-table {
                        background: var(--vscode-panel-background);
                        border: 1px solid var(--vscode-panel-border);
                        border-radius: 8px;
                        padding: 20px;
                    }
                    
                    .operations-table h3 {
                        margin: 0 0 20px 0;
                        font-size: 18px;
                        color: var(--vscode-editor-foreground);
                    }
                    
                    table {
                        width: 100%;
                        border-collapse: collapse;
                    }
                    
                    th, td {
                        padding: 12px;
                        text-align: left;
                        border-bottom: 1px solid var(--vscode-panel-border);
                    }
                    
                    th {
                        font-weight: 600;
                        color: var(--vscode-descriptionForeground);
                        text-transform: uppercase;
                        font-size: 12px;
                        letter-spacing: 0.5px;
                    }
                    
                    .status-indicator {
                        display: inline-block;
                        width: 8px;
                        height: 8px;
                        border-radius: 50%;
                        margin-right: 8px;
                    }
                    
                    .status-good { background: #28a745; }
                    .status-warning { background: #ffc107; }
                    .status-critical { background: #dc3545; }
                    
                    .loading {
                        text-align: center;
                        padding: 40px;
                        color: var(--vscode-descriptionForeground);
                    }
                    
                    .no-data {
                        text-align: center;
                        padding: 40px;
                        color: var(--vscode-descriptionForeground);
                    }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1 class="title">Performance Dashboard</h1>
                    <div class="controls">
                        <button class="btn" onclick="refreshData()">Refresh</button>
                        <button class="btn secondary" onclick="exportData()">Export</button>
                        <button class="btn secondary" onclick="clearData()">Clear</button>
                        <button class="btn secondary" id="toggleBtn" onclick="toggleMonitoring()">Disable Monitoring</button>
                    </div>
                </div>
                
                <div id="loading" class="loading">
                    <p>Loading performance data...</p>
                </div>
                
                <div id="dashboard" style="display: none;">
                    <div class="summary-cards">
                        <div class="summary-card">
                            <h3>Total Operations</h3>
                            <div class="value" id="totalOperations">0</div>
                        </div>
                        <div class="summary-card">
                            <h3>Total Calls</h3>
                            <div class="value" id="totalCalls">0</div>
                        </div>
                        <div class="summary-card">
                            <h3>Avg Response Time</h3>
                            <div class="value" id="avgResponseTime">0</div>
                            <div class="unit">ms</div>
                        </div>
                        <div class="summary-card">
                            <h3>Success Rate</h3>
                            <div class="value" id="successRate">100%</div>
                        </div>
                    </div>
                    
                    <div class="charts-container">
                        <div class="chart-card">
                            <h3>Response Time Distribution</h3>
                            <canvas id="responseTimeChart" width="400" height="200"></canvas>
                        </div>
                        <div class="chart-card">
                            <h3>Memory Usage Trends</h3>
                            <canvas id="memoryChart" width="400" height="200"></canvas>
                        </div>
                    </div>
                    
                    <div class="alerts-container" id="alertsContainer">
                        <h3>Performance Alerts</h3>
                        <div id="alertsList">
                            <p class="no-data">No performance alerts</p>
                        </div>
                    </div>
                    
                    <div class="operations-table">
                        <h3>Operation Details</h3>
                        <table>
                            <thead>
                                <tr>
                                    <th>Operation</th>
                                    <th>Calls</th>
                                    <th>Avg Duration</th>
                                    <th>Memory Peak</th>
                                    <th>Success Rate</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody id="operationsTable">
                            </tbody>
                        </table>
                    </div>
                </div>
                
                <script>
                    let responseTimeChart, memoryChart;
                    let currentData = {};
                    
                    // Initialize charts
                    function initializeCharts() {
                        const ctx1 = document.getElementById('responseTimeChart').getContext('2d');
                        const ctx2 = document.getElementById('memoryChart').getContext('2d');
                        
                        responseTimeChart = new Chart(ctx1, {
                            type: 'bar',
                            data: {
                                labels: [],
                                datasets: [{
                                    label: 'Average Duration (ms)',
                                    data: [],
                                    backgroundColor: 'rgba(54, 162, 235, 0.8)',
                                    borderColor: 'rgba(54, 162, 235, 1)',
                                    borderWidth: 1
                                }]
                            },
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                scales: {
                                    y: {
                                        beginAtZero: true,
                                        grid: {
                                            color: 'rgba(255, 255, 255, 0.1)'
                                        }
                                    },
                                    x: {
                                        grid: {
                                            color: 'rgba(255, 255, 255, 0.1)'
                                        }
                                    }
                                },
                                plugins: {
                                    legend: {
                                        labels: {
                                            color: getComputedStyle(document.body).getPropertyValue('--vscode-editor-foreground')
                                        }
                                    }
                                }
                            }
                        });
                        
                        memoryChart = new Chart(ctx2, {
                            type: 'line',
                            data: {
                                labels: [],
                                datasets: [{
                                    label: 'Memory Usage (MB)',
                                    data: [],
                                    borderColor: 'rgba(255, 99, 132, 1)',
                                    backgroundColor: 'rgba(255, 99, 132, 0.1)',
                                    tension: 0.1
                                }]
                            },
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                scales: {
                                    y: {
                                        beginAtZero: true,
                                        grid: {
                                            color: 'rgba(255, 255, 255, 0.1)'
                                        }
                                    },
                                    x: {
                                        grid: {
                                            color: 'rgba(255, 255, 255, 0.1)'
                                        }
                                    }
                                },
                                plugins: {
                                    legend: {
                                        labels: {
                                            color: getComputedStyle(document.body).getPropertyValue('--vscode-editor-foreground')
                                        }
                                    }
                                }
                            }
                        });
                    }
                    
                    // Update dashboard with data
                    function updateDashboard(data) {
                        currentData = data;
                        
                        // Update summary cards
                        document.getElementById('totalOperations').textContent = data.summary.totalOperations;
                        document.getElementById('totalCalls').textContent = data.summary.totalCalls.toLocaleString();
                        document.getElementById('avgResponseTime').textContent = data.summary.averageDuration.toFixed(2);
                        document.getElementById('successRate').textContent = data.summary.successRate.toFixed(1) + '%';
                        
                        // Update charts
                        updateCharts(data.reports);
                        
                        // Update alerts
                        updateAlerts(data.alerts);
                        
                        // Update operations table
                        updateOperationsTable(data.reports);
                        
                        // Show dashboard
                        document.getElementById('loading').style.display = 'none';
                        document.getElementById('dashboard').style.display = 'block';
                    }
                    
                    // Update charts
                    function updateCharts(reports) {
                        if (reports.length === 0) return;
                        
                        const labels = reports.map(r => r.operation);
                        const durations = reports.map(r => r.averageDuration);
                        const memoryUsage = reports.map(r => r.memoryPeak / 1024 / 1024);
                        
                        // Update response time chart
                        responseTimeChart.data.labels = labels;
                        responseTimeChart.data.datasets[0].data = durations;
                        responseTimeChart.update();
                        
                        // Update memory chart
                        memoryChart.data.labels = labels;
                        memoryChart.data.datasets[0].data = memoryUsage;
                        memoryChart.update();
                    }
                    
                    // Update alerts
                    function updateAlerts(alerts) {
                        const alertsList = document.getElementById('alertsList');
                        
                        if (alerts.length === 0) {
                            alertsList.innerHTML = '<p class="no-data">No performance alerts</p>';
                            return;
                        }
                        
                        alertsList.innerHTML = alerts.map(alert => \`
                            <div class="alert \${alert.severity}">
                                <strong>\${alert.operation}</strong>: \${alert.message}
                            </div>
                        \`).join('');
                    }
                    
                    // Update operations table
                    function updateOperationsTable(reports) {
                        const tbody = document.getElementById('operationsTable');
                        
                        if (reports.length === 0) {
                            tbody.innerHTML = '<tr><td colspan="6" class="no-data">No operations recorded</td></tr>';
                            return;
                        }
                        
                        tbody.innerHTML = reports.map(report => {
                            const status = getStatusIndicator(report);
                            return \`
                                <tr>
                                    <td>\${report.operation}</td>
                                    <td>\${report.totalCalls.toLocaleString()}</td>
                                    <td>\${report.averageDuration.toFixed(2)} ms</td>
                                    <td>\${(report.memoryPeak / 1024 / 1024).toFixed(2)} MB</td>
                                    <td>\${report.successRate.toFixed(1)}%</td>
                                    <td>\${status}</td>
                                </tr>
                            \`;
                        }).join('');
                    }
                    
                    // Get status indicator
                    function getStatusIndicator(report) {
                        let status = 'good';
                        let message = 'Good';
                        
                        if (report.averageDuration > 1000 || report.successRate < 90) {
                            status = 'critical';
                            message = 'Critical';
                        } else if (report.averageDuration > 500 || report.successRate < 95) {
                            status = 'warning';
                            message = 'Warning';
                        }
                        
                        return \`<span class="status-indicator status-\${status}"></span>\${message}\`;
                    }
                    
                    // Button handlers
                    function refreshData() {
                        vscode.postMessage({ command: 'refresh' });
                    }
                    
                    function exportData() {
                        vscode.postMessage({ command: 'export' });
                    }
                    
                    function clearData() {
                        if (confirm('Are you sure you want to clear all performance data?')) {
                            vscode.postMessage({ command: 'clear' });
                        }
                    }
                    
                    function toggleMonitoring() {
                        const btn = document.getElementById('toggleBtn');
                        const enabled = btn.textContent.includes('Disable');
                        vscode.postMessage({ 
                            command: 'toggleMonitoring', 
                            enabled: !enabled 
                        });
                        btn.textContent = enabled ? 'Enable Monitoring' : 'Disable Monitoring';
                    }
                    
                    // Handle messages from extension
                    window.addEventListener('message', event => {
                        const message = event.data;
                        
                        switch (message.command) {
                            case 'updateData':
                                updateDashboard(message.data);
                                break;
                        }
                    });
                    
                    // Initialize dashboard
                    document.addEventListener('DOMContentLoaded', () => {
                        initializeCharts();
                    });
                </script>
            </body>
            </html>
        `;
    }
    /**
     * Dispose of the performance dashboard
     */
    dispose() {
        if (this.panel) {
            this.panel.dispose();
        }
        this.disposable.dispose();
    }
}
exports.PerformanceDashboard = PerformanceDashboard;
PerformanceDashboard.viewType = 'codegienePerformanceDashboard';
//# sourceMappingURL=performanceDashboard.js.map