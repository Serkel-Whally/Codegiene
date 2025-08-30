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
exports.HealthMonitor = void 0;
const vscode = __importStar(require("vscode"));
class HealthMonitor {
    constructor(codegieneService, notificationManager, healthProvider) {
        this.isMonitoring = false;
        this.codegieneService = codegieneService;
        this.notificationManager = notificationManager;
        this.healthProvider = healthProvider;
        this.thresholds = {
            critical: 40,
            warning: 60,
            good: 80
        };
    }
    startMonitoring(intervalMinutes = 30) {
        if (this.isMonitoring) {
            return;
        }
        this.isMonitoring = true;
        this.monitoringInterval = setInterval(async () => {
            await this.checkHealth();
        }, intervalMinutes * 60 * 1000);
        // Initial health check
        setTimeout(() => {
            this.checkHealth();
        }, 5000);
        this.notificationManager.showInfo('Health monitoring started');
    }
    stopMonitoring() {
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = undefined;
        }
        this.isMonitoring = false;
        this.notificationManager.showInfo('Health monitoring stopped');
    }
    setThresholds(thresholds) {
        this.thresholds = { ...this.thresholds, ...thresholds };
    }
    async checkHealth() {
        try {
            const workspaceFolders = vscode.workspace.workspaceFolders;
            if (!workspaceFolders || workspaceFolders.length === 0) {
                return;
            }
            const workspacePath = workspaceFolders[0].uri.fsPath;
            // Check if CLI is available
            if (!this.codegieneService.isCodegieneAvailable()) {
                return;
            }
            // Get current health score
            const result = await this.codegieneService.getHealthScore(workspacePath);
            if (!result) {
                return;
            }
            const currentScore = result.health_score || 0;
            const previousScore = this.lastHealthScore;
            // Update health provider
            const healthMetrics = {
                overallScore: currentScore,
                issuesBySeverity: result.issues_by_severity || {},
                issuesByType: result.issues_by_type || {},
                analyzersUsed: result.analyzers_used || [],
                totalIssues: result.issues.length,
                filesAnalyzed: result.files_analyzed || 0,
                duration: result.duration || 0
            };
            this.healthProvider.updateHealthMetrics(healthMetrics);
            // Check for health changes and alerts
            if (previousScore !== undefined) {
                const change = currentScore - previousScore;
                const alert = this.checkHealthChange(previousScore, currentScore, change);
                if (alert) {
                    await this.showHealthAlert(alert);
                }
            }
            // Store current score
            this.lastHealthScore = currentScore;
            // Check thresholds
            this.checkThresholds(currentScore);
        }
        catch (error) {
            console.error('Health monitoring error:', error);
        }
    }
    checkHealthChange(previousScore, currentScore, change) {
        const absChange = Math.abs(change);
        const threshold = 5; // Minimum change to trigger alert
        if (absChange < threshold) {
            return null;
        }
        let type;
        let message;
        if (change > 0) {
            type = 'improvement';
            message = `Code quality improved by ${change.toFixed(1)} points`;
        }
        else {
            type = 'degradation';
            message = `Code quality decreased by ${absChange.toFixed(1)} points`;
        }
        // Check if it's a critical change
        if (absChange >= 15) {
            type = 'critical';
            message = `Significant code quality ${change > 0 ? 'improvement' : 'degradation'}: ${absChange.toFixed(1)} points`;
        }
        return {
            type,
            message,
            previousScore,
            currentScore,
            change
        };
    }
    async showHealthAlert(alert) {
        const actions = ['View Details', 'Dismiss'];
        let notificationType;
        switch (alert.type) {
            case 'improvement':
                notificationType = 'success';
                break;
            case 'degradation':
                notificationType = 'warning';
                break;
            case 'critical':
                notificationType = 'error';
                break;
        }
        const action = await this.notificationManager.showNotification({
            message: alert.message,
            type: notificationType,
            actions,
            timeout: 10000
        });
        if (action === 'View Details') {
            vscode.commands.executeCommand('codegiene.showHealth');
        }
    }
    checkThresholds(score) {
        if (score <= this.thresholds.critical) {
            this.notificationManager.showError(`Critical: Code quality score is ${score}/100`, ['View Details', 'Configure Thresholds']);
        }
        else if (score <= this.thresholds.warning) {
            this.notificationManager.showWarning(`Warning: Code quality score is ${score}/100`, ['View Details', 'Configure Thresholds']);
        }
        else if (score >= this.thresholds.good) {
            this.notificationManager.showSuccess(`Excellent: Code quality score is ${score}/100`, ['View Details']);
        }
    }
    getCurrentHealthScore() {
        return this.lastHealthScore;
    }
    isMonitoringActive() {
        return this.isMonitoring;
    }
    getThresholds() {
        return { ...this.thresholds };
    }
    async forceHealthCheck() {
        await this.checkHealth();
    }
    dispose() {
        this.stopMonitoring();
    }
}
exports.HealthMonitor = HealthMonitor;
//# sourceMappingURL=healthMonitor.js.map