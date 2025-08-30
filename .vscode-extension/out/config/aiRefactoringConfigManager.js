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
exports.AIRefactoringConfigManager = void 0;
const vscode = __importStar(require("vscode"));
class AIRefactoringConfigManager {
    constructor() {
        this._onDidChangeConfiguration = new vscode.EventEmitter();
        this.onDidChangeConfiguration = this._onDidChangeConfiguration.event;
        this.config = this.loadConfig();
        this.setupConfigurationListener();
    }
    static getInstance() {
        if (!AIRefactoringConfigManager.instance) {
            AIRefactoringConfigManager.instance = new AIRefactoringConfigManager();
        }
        return AIRefactoringConfigManager.instance;
    }
    loadConfig() {
        const workspaceConfig = vscode.workspace.getConfiguration('codegiene.refactoring');
        return {
            enabled: workspaceConfig.get('enabled', true),
            defaultStyle: workspaceConfig.get('defaultStyle', 'moderate'),
            defaultAudience: workspaceConfig.get('defaultAudience', 'intermediate'),
            includeTests: workspaceConfig.get('includeTests', true),
            includeDocumentation: workspaceConfig.get('includeDocumentation', true),
            preserveBehavior: workspaceConfig.get('preserveBehavior', true),
            performanceFocus: workspaceConfig.get('performanceFocus', false),
            readabilityFocus: workspaceConfig.get('readabilityFocus', true),
            maintainabilityFocus: workspaceConfig.get('maintainabilityFocus', true),
            maxSuggestions: workspaceConfig.get('maxSuggestions', 10),
            confidenceThreshold: workspaceConfig.get('confidenceThreshold', 0.7),
            riskTolerance: workspaceConfig.get('riskTolerance', 'medium'),
            autoApplyLowRisk: workspaceConfig.get('autoApplyLowRisk', false),
            preferredPatterns: workspaceConfig.get('preferredPatterns', []),
            avoidedPatterns: workspaceConfig.get('avoidedPatterns', [])
        };
    }
    setupConfigurationListener() {
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration('codegiene.refactoring')) {
                this.config = this.loadConfig();
                this._onDidChangeConfiguration.fire();
            }
        });
    }
    getConfig() {
        return { ...this.config };
    }
    async updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        const workspaceConfig = vscode.workspace.getConfiguration('codegiene.refactoring');
        for (const [key, value] of Object.entries(newConfig)) {
            await workspaceConfig.update(key, value, vscode.ConfigurationTarget.Workspace);
        }
    }
    async resetToDefaults() {
        const defaultConfig = {
            enabled: true,
            defaultStyle: 'moderate',
            defaultAudience: 'intermediate',
            includeTests: true,
            includeDocumentation: true,
            preserveBehavior: true,
            performanceFocus: false,
            readabilityFocus: true,
            maintainabilityFocus: true,
            maxSuggestions: 10,
            confidenceThreshold: 0.7,
            riskTolerance: 'medium',
            autoApplyLowRisk: false,
            preferredPatterns: [],
            avoidedPatterns: []
        };
        await this.updateConfig(defaultConfig);
    }
    async showConfigurationDialog() {
        const action = await vscode.window.showQuickPick([
            'Toggle Refactoring Enabled',
            'Set Default Style',
            'Set Target Audience',
            'Set Max Suggestions',
            'Set Confidence Threshold',
            'Reset to Defaults'
        ], {
            placeHolder: 'Select configuration option'
        });
        if (!action)
            return;
        switch (action) {
            case 'Toggle Refactoring Enabled':
                await this.toggleRefactoringEnabled();
                break;
            case 'Set Default Style':
                await this.selectDefaultStyle();
                break;
            case 'Set Target Audience':
                await this.selectDefaultAudience();
                break;
            case 'Set Max Suggestions':
                await this.setMaxSuggestions();
                break;
            case 'Set Confidence Threshold':
                await this.setConfidenceThreshold();
                break;
            case 'Reset to Defaults':
                await this.showResetConfirmationDialog();
                break;
        }
    }
    async toggleRefactoringEnabled() {
        const newValue = !this.config.enabled;
        await this.updateConfig({ enabled: newValue });
        vscode.window.showInformationMessage(`Refactoring ${newValue ? 'enabled' : 'disabled'}`);
    }
    async selectDefaultStyle() {
        const style = await vscode.window.showQuickPick([
            'conservative',
            'moderate',
            'aggressive'
        ], {
            placeHolder: 'Select default refactoring style'
        });
        if (style) {
            await this.updateConfig({ defaultStyle: style });
            vscode.window.showInformationMessage(`Default style set to ${style}`);
        }
    }
    async selectDefaultAudience() {
        const audience = await vscode.window.showQuickPick([
            'beginner',
            'intermediate',
            'expert'
        ], {
            placeHolder: 'Select target audience'
        });
        if (audience) {
            await this.updateConfig({ defaultAudience: audience });
            vscode.window.showInformationMessage(`Target audience set to ${audience}`);
        }
    }
    async setMaxSuggestions() {
        const input = await vscode.window.showInputBox({
            prompt: 'Enter maximum number of suggestions (1-20)',
            value: this.config.maxSuggestions.toString(),
            validateInput: (value) => {
                const num = parseInt(value);
                if (isNaN(num) || num < 1 || num > 20) {
                    return 'Please enter a number between 1 and 20';
                }
                return null;
            }
        });
        if (input) {
            await this.updateConfig({ maxSuggestions: parseInt(input) });
            vscode.window.showInformationMessage(`Max suggestions set to ${input}`);
        }
    }
    async setConfidenceThreshold() {
        const input = await vscode.window.showInputBox({
            prompt: 'Enter confidence threshold (0.1-1.0)',
            value: this.config.confidenceThreshold.toString(),
            validateInput: (value) => {
                const num = parseFloat(value);
                if (isNaN(num) || num < 0.1 || num > 1.0) {
                    return 'Please enter a number between 0.1 and 1.0';
                }
                return null;
            }
        });
        if (input) {
            await this.updateConfig({ confidenceThreshold: parseFloat(input) });
            vscode.window.showInformationMessage(`Confidence threshold set to ${input}`);
        }
    }
    async showResetConfirmationDialog() {
        const confirmed = await vscode.window.showWarningMessage('Are you sure you want to reset all refactoring settings to defaults?', { modal: true }, 'Reset', 'Cancel');
        if (confirmed === 'Reset') {
            await this.resetToDefaults();
            vscode.window.showInformationMessage('Refactoring settings reset to defaults');
        }
    }
    validateConfig() {
        const errors = [];
        if (this.config.maxSuggestions < 1 || this.config.maxSuggestions > 20) {
            errors.push('Max suggestions must be between 1 and 20');
        }
        if (this.config.confidenceThreshold < 0.1 || this.config.confidenceThreshold > 1.0) {
            errors.push('Confidence threshold must be between 0.1 and 1.0');
        }
        return {
            isValid: errors.length === 0,
            errors
        };
    }
    getConfigStatus() {
        const validation = this.validateConfig();
        if (!validation.isValid) {
            return {
                status: 'unconfigured',
                message: `Configuration has errors: ${validation.errors.join(', ')}`
            };
        }
        if (this.config.enabled) {
            return {
                status: 'configured',
                message: 'Refactoring service is configured and ready to use'
            };
        }
        return {
            status: 'unconfigured',
            message: 'Refactoring service is disabled'
        };
    }
    dispose() {
        this._onDidChangeConfiguration.dispose();
    }
}
exports.AIRefactoringConfigManager = AIRefactoringConfigManager;
//# sourceMappingURL=aiRefactoringConfigManager.js.map