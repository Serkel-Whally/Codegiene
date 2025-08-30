import * as vscode from 'vscode';
import { CodegieneService } from './codegieneService';
import { NotificationManager } from './notificationManager';
import { CodegieneHealthProvider } from './codegieneHealthProvider';

export interface HealthThresholds {
    critical: number;
    warning: number;
    good: number;
}

export interface HealthAlert {
    type: 'improvement' | 'degradation' | 'critical';
    message: string;
    previousScore: number;
    currentScore: number;
    change: number;
}

export class HealthMonitor {
    private codegieneService: CodegieneService;
    private notificationManager: NotificationManager;
    private healthProvider: CodegieneHealthProvider;
    private monitoringInterval: NodeJS.Timeout | undefined;
    private lastHealthScore: number | undefined;
    private thresholds: HealthThresholds;
    private isMonitoring: boolean = false;

    constructor(
        codegieneService: CodegieneService,
        notificationManager: NotificationManager,
        healthProvider: CodegieneHealthProvider
    ) {
        this.codegieneService = codegieneService;
        this.notificationManager = notificationManager;
        this.healthProvider = healthProvider;
        this.thresholds = {
            critical: 40,
            warning: 60,
            good: 80
        };
    }

    startMonitoring(intervalMinutes: number = 30): void {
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

    stopMonitoring(): void {
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = undefined;
        }
        this.isMonitoring = false;
        this.notificationManager.showInfo('Health monitoring stopped');
    }

    setThresholds(thresholds: Partial<HealthThresholds>): void {
        this.thresholds = { ...this.thresholds, ...thresholds };
    }

    async checkHealth(): Promise<void> {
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

        } catch (error) {
            console.error('Health monitoring error:', error);
        }
    }

    private checkHealthChange(
        previousScore: number,
        currentScore: number,
        change: number
    ): HealthAlert | null {
        const absChange = Math.abs(change);
        const threshold = 5; // Minimum change to trigger alert

        if (absChange < threshold) {
            return null;
        }

        let type: 'improvement' | 'degradation' | 'critical';
        let message: string;

        if (change > 0) {
            type = 'improvement';
            message = `Code quality improved by ${change.toFixed(1)} points`;
        } else {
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

    private async showHealthAlert(alert: HealthAlert): Promise<void> {
        const actions = ['View Details', 'Dismiss'];
        let notificationType: 'info' | 'warning' | 'error';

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

    private checkThresholds(score: number): void {
        if (score <= this.thresholds.critical) {
            this.notificationManager.showError(
                `Critical: Code quality score is ${score}/100`,
                ['View Details', 'Configure Thresholds']
            );
        } else if (score <= this.thresholds.warning) {
            this.notificationManager.showWarning(
                `Warning: Code quality score is ${score}/100`,
                ['View Details', 'Configure Thresholds']
            );
        } else if (score >= this.thresholds.good) {
            this.notificationManager.showSuccess(
                `Excellent: Code quality score is ${score}/100`,
                ['View Details']
            );
        }
    }

    getCurrentHealthScore(): number | undefined {
        return this.lastHealthScore;
    }

    isMonitoringActive(): boolean {
        return this.isMonitoring;
    }

    getThresholds(): HealthThresholds {
        return { ...this.thresholds };
    }

    async forceHealthCheck(): Promise<void> {
        await this.checkHealth();
    }

    dispose(): void {
        this.stopMonitoring();
    }
}
