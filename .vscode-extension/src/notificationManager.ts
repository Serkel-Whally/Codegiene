import * as vscode from 'vscode';

export interface NotificationOptions {
    message: string;
    type?: 'info' | 'warning' | 'error' | 'success';
    actions?: string[];
    timeout?: number;
    showInStatusBar?: boolean;
}

export class NotificationManager {
    private statusBarItem: vscode.StatusBarItem;
    private notificationTimeout: NodeJS.Timeout | undefined;

    constructor() {
        this.statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 99);
        this.statusBarItem.text = '$(info) Codegiene';
        this.statusBarItem.tooltip = 'Codegiene AI Status';
        this.statusBarItem.show();
    }

    async showNotification(options: NotificationOptions): Promise<string | undefined> {
        const config = vscode.workspace.getConfiguration('codegiene');
        if (!config.get('showNotifications', true)) {
            return undefined;
        }

        const { message, type = 'info', actions = [], timeout, showInStatusBar = false } = options;

        // Show in status bar if requested
        if (showInStatusBar) {
            this.updateStatusBar(message, type);
        }

        // Show notification based on type
        let notificationPromise: Thenable<string | undefined>;
        
        switch (type) {
            case 'error':
                notificationPromise = vscode.window.showErrorMessage(message, ...actions);
                break;
            case 'warning':
                notificationPromise = vscode.window.showWarningMessage(message, ...actions);
                break;
            case 'success':
                notificationPromise = vscode.window.showInformationMessage(message, ...actions);
                break;
            default:
                notificationPromise = vscode.window.showInformationMessage(message, ...actions);
        }

        // Set timeout if specified
        if (timeout) {
            this.notificationTimeout = setTimeout(() => {
                this.clearStatusBar();
            }, timeout);
        }

        return notificationPromise;
    }

    showInfo(message: string, actions?: string[]): Thenable<string | undefined> {
        return this.showNotification({ message, type: 'info', actions });
    }

    showWarning(message: string, actions?: string[]): Thenable<string | undefined> {
        return this.showNotification({ message, type: 'warning', actions });
    }

    showError(message: string, actions?: string[]): Thenable<string | undefined> {
        return this.showNotification({ message, type: 'error', actions });
    }

    showSuccess(message: string, actions?: string[]): Thenable<string | undefined> {
        return this.showNotification({ message, type: 'success', actions });
    }

    showProgressNotification(title: string, message: string): void {
        this.updateStatusBar(message, 'info');
    }

    showAnalysisComplete(issueCount: number, fileName?: string): void {
        const target = fileName || 'workspace';
        if (issueCount === 0) {
            this.showSuccess(`✅ ${target} - No issues found`);
        } else {
            this.showWarning(`⚠️ ${target} - ${issueCount} issue(s) found`, ['View Issues', 'Dismiss']);
        }
    }

    showHealthScore(score: number): void {
        const icon = score >= 80 ? '🟢' : score >= 60 ? '🟡' : score >= 40 ? '🟠' : '🔴';
        const message = `${icon} Health Score: ${score}/100`;
        
        if (score >= 80) {
            this.showSuccess(message);
        } else if (score >= 60) {
            this.showWarning(message, ['View Details', 'Dismiss']);
        } else {
            this.showError(message, ['View Details', 'Dismiss']);
        }
    }

    showCLIUnavailable(): void {
        this.showError(
            'Codegiene CLI not found. Please install it first.',
            ['Install Instructions', 'Dismiss']
        );
    }

    showAnalysisFailed(error: string, target: string): void {
        this.showError(
            `Failed to analyze ${target}: ${error}`,
            ['Retry', 'View Logs', 'Dismiss']
        );
    }

    private updateStatusBar(message: string, type: 'info' | 'warning' | 'error' | 'success'): void {
        const icons = {
            info: '$(info)',
            warning: '$(warning)',
            error: '$(error)',
            success: '$(check)'
        };

        this.statusBarItem.text = `${icons[type]} ${message}`;
        this.statusBarItem.tooltip = `Codegiene: ${message}`;
        
        // Set color based on type
        switch (type) {
            case 'error':
                this.statusBarItem.backgroundColor = new vscode.ThemeColor('errorBar.background');
                break;
            case 'warning':
                this.statusBarItem.backgroundColor = new vscode.ThemeColor('warningBar.background');
                break;
            case 'success':
                this.statusBarItem.backgroundColor = new vscode.ThemeColor('statusBarItem.prominentBackground');
                break;
            default:
                this.statusBarItem.backgroundColor = undefined;
        }
    }

    private clearStatusBar(): void {
        this.statusBarItem.text = '$(info) Codegiene';
        this.statusBarItem.tooltip = 'Codegiene AI Status';
        this.statusBarItem.backgroundColor = undefined;
    }

    updateStatusBarText(text: string, tooltip?: string): void {
        this.statusBarItem.text = text;
        if (tooltip) {
            this.statusBarItem.tooltip = tooltip;
        }
    }

    hideStatusBar(): void {
        this.statusBarItem.hide();
    }

    showStatusBar(): void {
        this.statusBarItem.show();
    }

    dispose(): void {
        if (this.notificationTimeout) {
            clearTimeout(this.notificationTimeout);
        }
        this.statusBarItem.dispose();
    }
}
