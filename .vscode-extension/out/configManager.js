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
exports.ConfigManager = void 0;
const vscode = __importStar(require("vscode"));
class ConfigManager {
    constructor() {
        this.configChangeEmitter = new vscode.EventEmitter();
    }
    static getInstance() {
        if (!ConfigManager.instance) {
            ConfigManager.instance = new ConfigManager();
        }
        return ConfigManager.instance;
    }
    get onDidChangeConfiguration() {
        return this.configChangeEmitter.event;
    }
    getConfig() {
        const config = vscode.workspace.getConfiguration('codegiene');
        return {
            enabled: config.get('enabled', true),
            autoScan: config.get('autoScan', false),
            watchFiles: config.get('watchFiles', true),
            showNotifications: config.get('showNotifications', true),
            maxIssues: config.get('maxIssues', 100),
            timeout: config.get('timeout', 300),
            verbose: config.get('verbose', false),
            analyzers: {
                pylint: config.get('analyzers.pylint', true),
                bandit: config.get('analyzers.bandit', true),
                semgrep: config.get('analyzers.semgrep', true),
                complexity: config.get('analyzers.complexity', true)
            },
            healthMonitoring: {
                enabled: config.get('healthMonitoring.enabled', false),
                interval: config.get('healthMonitoring.interval', 30),
                thresholds: {
                    critical: config.get('healthMonitoring.thresholds.critical', 40),
                    warning: config.get('healthMonitoring.thresholds.warning', 60),
                    good: config.get('healthMonitoring.thresholds.good', 80)
                }
            }
        };
    }
    async updateConfig(updates) {
        const config = vscode.workspace.getConfiguration('codegiene');
        // Update basic settings
        if (updates.enabled !== undefined) {
            await config.update('enabled', updates.enabled, vscode.ConfigurationTarget.Workspace);
        }
        if (updates.autoScan !== undefined) {
            await config.update('autoScan', updates.autoScan, vscode.ConfigurationTarget.Workspace);
        }
        if (updates.watchFiles !== undefined) {
            await config.update('watchFiles', updates.watchFiles, vscode.ConfigurationTarget.Workspace);
        }
        if (updates.showNotifications !== undefined) {
            await config.update('showNotifications', updates.showNotifications, vscode.ConfigurationTarget.Workspace);
        }
        if (updates.maxIssues !== undefined) {
            await config.update('maxIssues', updates.maxIssues, vscode.ConfigurationTarget.Workspace);
        }
        if (updates.timeout !== undefined) {
            await config.update('timeout', updates.timeout, vscode.ConfigurationTarget.Workspace);
        }
        if (updates.verbose !== undefined) {
            await config.update('verbose', updates.verbose, vscode.ConfigurationTarget.Workspace);
        }
        // Update analyzer settings
        if (updates.analyzers) {
            for (const [analyzer, enabled] of Object.entries(updates.analyzers)) {
                await config.update(`analyzers.${analyzer}`, enabled, vscode.ConfigurationTarget.Workspace);
            }
        }
        // Update health monitoring settings
        if (updates.healthMonitoring) {
            if (updates.healthMonitoring.enabled !== undefined) {
                await config.update('healthMonitoring.enabled', updates.healthMonitoring.enabled, vscode.ConfigurationTarget.Workspace);
            }
            if (updates.healthMonitoring.interval !== undefined) {
                await config.update('healthMonitoring.interval', updates.healthMonitoring.interval, vscode.ConfigurationTarget.Workspace);
            }
            if (updates.healthMonitoring.thresholds) {
                for (const [threshold, value] of Object.entries(updates.healthMonitoring.thresholds)) {
                    await config.update(`healthMonitoring.thresholds.${threshold}`, value, vscode.ConfigurationTarget.Workspace);
                }
            }
        }
        // Emit configuration change event
        this.configChangeEmitter.fire(this.getConfig());
    }
    async resetToDefaults() {
        const defaultConfig = {
            enabled: true,
            autoScan: false,
            watchFiles: true,
            showNotifications: true,
            maxIssues: 100,
            timeout: 300,
            verbose: false,
            analyzers: {
                pylint: true,
                bandit: true,
                semgrep: true,
                complexity: true
            },
            healthMonitoring: {
                enabled: false,
                interval: 30,
                thresholds: {
                    critical: 40,
                    warning: 60,
                    good: 80
                }
            }
        };
        await this.updateConfig(defaultConfig);
    }
    async showConfigurationDialog() {
        const config = this.getConfig();
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select configuration option to modify';
        quickPick.items = [
            { label: 'Enable/Disable Extension', description: `Currently: ${config.enabled ? 'Enabled' : 'Disabled'}` },
            { label: 'Auto-scan Settings', description: `Auto-scan: ${config.autoScan ? 'On' : 'Off'}, Watch files: ${config.watchFiles ? 'On' : 'Off'}` },
            { label: 'Notification Settings', description: `Notifications: ${config.showNotifications ? 'On' : 'Off'}, Max issues: ${config.maxIssues}` },
            { label: 'Analyzer Settings', description: 'Configure individual analyzers' },
            { label: 'Health Monitoring', description: `Monitoring: ${config.healthMonitoring.enabled ? 'On' : 'Off'}, Interval: ${config.healthMonitoring.interval}min` },
            { label: 'Performance Settings', description: `Timeout: ${config.timeout}s, Verbose: ${config.verbose ? 'On' : 'Off'}` },
            { label: 'Reset to Defaults', description: 'Restore all default settings' }
        ];
        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            if (selected) {
                await this.handleConfigurationSelection(selected.label);
            }
            quickPick.hide();
        });
        quickPick.show();
    }
    async handleConfigurationSelection(selection) {
        switch (selection) {
            case 'Enable/Disable Extension':
                await this.toggleExtension();
                break;
            case 'Auto-scan Settings':
                await this.configureAutoScan();
                break;
            case 'Notification Settings':
                await this.configureNotifications();
                break;
            case 'Analyzer Settings':
                await this.configureAnalyzers();
                break;
            case 'Health Monitoring':
                await this.configureHealthMonitoring();
                break;
            case 'Performance Settings':
                await this.configurePerformance();
                break;
            case 'Reset to Defaults':
                await this.confirmResetToDefaults();
                break;
        }
    }
    async toggleExtension() {
        const config = this.getConfig();
        const newValue = !config.enabled;
        await this.updateConfig({ enabled: newValue });
        vscode.window.showInformationMessage(`Codegiene extension ${newValue ? 'enabled' : 'disabled'}`);
    }
    async configureAutoScan() {
        const config = this.getConfig();
        const autoScan = await vscode.window.showQuickPick(['Enable', 'Disable'], {
            placeHolder: 'Auto-scan on save',
            selectedItems: [config.autoScan ? 'Enable' : 'Disable']
        });
        if (autoScan) {
            const watchFiles = await vscode.window.showQuickPick(['Enable', 'Disable'], {
                placeHolder: 'Watch for file changes',
                selectedItems: [config.watchFiles ? 'Enable' : 'Disable']
            });
            if (watchFiles) {
                await this.updateConfig({
                    autoScan: autoScan === 'Enable',
                    watchFiles: watchFiles === 'Enable'
                });
                vscode.window.showInformationMessage(`Auto-scan: ${autoScan === 'Enable' ? 'On' : 'Off'}, File watching: ${watchFiles === 'Enable' ? 'On' : 'Off'}`);
            }
        }
    }
    async configureNotifications() {
        const config = this.getConfig();
        const showNotifications = await vscode.window.showQuickPick(['Enable', 'Disable'], {
            placeHolder: 'Show notifications',
            selectedItems: [config.showNotifications ? 'Enable' : 'Disable']
        });
        if (showNotifications) {
            const maxIssues = await vscode.window.showInputBox({
                placeHolder: 'Maximum issues to display',
                value: config.maxIssues.toString(),
                validateInput: (value) => {
                    const num = parseInt(value);
                    if (isNaN(num) || num < 10 || num > 1000) {
                        return 'Please enter a number between 10 and 1000';
                    }
                    return null;
                }
            });
            if (maxIssues) {
                await this.updateConfig({
                    showNotifications: showNotifications === 'Enable',
                    maxIssues: parseInt(maxIssues)
                });
                vscode.window.showInformationMessage(`Notifications: ${showNotifications === 'Enable' ? 'On' : 'Off'}, Max issues: ${maxIssues}`);
            }
        }
    }
    async configureAnalyzers() {
        const config = this.getConfig();
        const analyzers = ['pylint', 'bandit', 'semgrep', 'complexity'];
        const selected = await vscode.window.showQuickPick(analyzers, {
            canPickMany: true,
            placeHolder: 'Select analyzers to enable',
            selectedItems: analyzers.filter(analyzer => config.analyzers[analyzer])
        });
        if (selected !== undefined) {
            const analyzerConfig = {};
            for (const analyzer of analyzers) {
                analyzerConfig[analyzer] = selected.includes(analyzer);
            }
            await this.updateConfig({ analyzers: analyzerConfig });
            vscode.window.showInformationMessage(`Analyzers updated: ${selected.join(', ')} enabled`);
        }
    }
    async configureHealthMonitoring() {
        const config = this.getConfig();
        const enabled = await vscode.window.showQuickPick(['Enable', 'Disable'], {
            placeHolder: 'Health monitoring',
            selectedItems: [config.healthMonitoring.enabled ? 'Enable' : 'Disable']
        });
        if (enabled) {
            const interval = await vscode.window.showInputBox({
                placeHolder: 'Check interval (minutes)',
                value: config.healthMonitoring.interval.toString(),
                validateInput: (value) => {
                    const num = parseInt(value);
                    if (isNaN(num) || num < 5 || num > 1440) {
                        return 'Please enter a number between 5 and 1440 minutes';
                    }
                    return null;
                }
            });
            if (interval) {
                await this.updateConfig({
                    healthMonitoring: {
                        ...config.healthMonitoring,
                        enabled: enabled === 'Enable',
                        interval: parseInt(interval)
                    }
                });
                vscode.window.showInformationMessage(`Health monitoring: ${enabled === 'Enable' ? 'On' : 'Off'}, Interval: ${interval} minutes`);
            }
        }
    }
    async configurePerformance() {
        const config = this.getConfig();
        const timeout = await vscode.window.showInputBox({
            placeHolder: 'Analysis timeout (seconds)',
            value: config.timeout.toString(),
            validateInput: (value) => {
                const num = parseInt(value);
                if (isNaN(num) || num < 30 || num > 1800) {
                    return 'Please enter a number between 30 and 1800 seconds';
                }
                return null;
            }
        });
        if (timeout) {
            const verbose = await vscode.window.showQuickPick(['Enable', 'Disable'], {
                placeHolder: 'Verbose logging',
                selectedItems: [config.verbose ? 'Enable' : 'Disable']
            });
            if (verbose) {
                await this.updateConfig({
                    timeout: parseInt(timeout),
                    verbose: verbose === 'Enable'
                });
                vscode.window.showInformationMessage(`Timeout: ${timeout}s, Verbose logging: ${verbose === 'Enable' ? 'On' : 'Off'}`);
            }
        }
    }
    async confirmResetToDefaults() {
        const action = await vscode.window.showWarningMessage('Are you sure you want to reset all settings to defaults?', 'Reset', 'Cancel');
        if (action === 'Reset') {
            await this.resetToDefaults();
            vscode.window.showInformationMessage('Settings reset to defaults');
        }
    }
    dispose() {
        this.configChangeEmitter.dispose();
    }
}
exports.ConfigManager = ConfigManager;
//# sourceMappingURL=configManager.js.map