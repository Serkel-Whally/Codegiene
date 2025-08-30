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
exports.NotificationManager = void 0;
const vscode = __importStar(require("vscode"));
class NotificationManager {
    constructor() {
        this.statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 99);
        this.statusBarItem.text = '$(info) Codegiene';
        this.statusBarItem.tooltip = 'Codegiene AI Status';
        this.statusBarItem.show();
    }
    async showNotification(options) {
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
        let notificationPromise;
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
    showInfo(message, actions) {
        return this.showNotification({ message, type: 'info', actions });
    }
    showWarning(message, actions) {
        return this.showNotification({ message, type: 'warning', actions });
    }
    showError(message, actions) {
        return this.showNotification({ message, type: 'error', actions });
    }
    showSuccess(message, actions) {
        return this.showNotification({ message, type: 'success', actions });
    }
    showProgressNotification(title, message) {
        this.updateStatusBar(message, 'info');
    }
    showAnalysisComplete(issueCount, fileName) {
        const target = fileName || 'workspace';
        if (issueCount === 0) {
            this.showSuccess(`✅ ${target} - No issues found`);
        }
        else {
            this.showWarning(`⚠️ ${target} - ${issueCount} issue(s) found`, ['View Issues', 'Dismiss']);
        }
    }
    showHealthScore(score) {
        const icon = score >= 80 ? '🟢' : score >= 60 ? '🟡' : score >= 40 ? '🟠' : '🔴';
        const message = `${icon} Health Score: ${score}/100`;
        if (score >= 80) {
            this.showSuccess(message);
        }
        else if (score >= 60) {
            this.showWarning(message, ['View Details', 'Dismiss']);
        }
        else {
            this.showError(message, ['View Details', 'Dismiss']);
        }
    }
    showCLIUnavailable() {
        this.showError('Codegiene CLI not found. Please install it first.', ['Install Instructions', 'Dismiss']);
    }
    showAnalysisFailed(error, target) {
        this.showError(`Failed to analyze ${target}: ${error}`, ['Retry', 'View Logs', 'Dismiss']);
    }
    updateStatusBar(message, type) {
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
    clearStatusBar() {
        this.statusBarItem.text = '$(info) Codegiene';
        this.statusBarItem.tooltip = 'Codegiene AI Status';
        this.statusBarItem.backgroundColor = undefined;
    }
    updateStatusBarText(text, tooltip) {
        this.statusBarItem.text = text;
        if (tooltip) {
            this.statusBarItem.tooltip = tooltip;
        }
    }
    hideStatusBar() {
        this.statusBarItem.hide();
    }
    showStatusBar() {
        this.statusBarItem.show();
    }
    dispose() {
        if (this.notificationTimeout) {
            clearTimeout(this.notificationTimeout);
        }
        this.statusBarItem.dispose();
    }
}
exports.NotificationManager = NotificationManager;
//# sourceMappingURL=notificationManager.js.map