import * as vscode from 'vscode';
import { RefactoringConfig } from '../services/aiRefactoringService';

export class AIRefactoringConfigManager {
    private static instance: AIRefactoringConfigManager;
    private config: RefactoringConfig;
    private _onDidChangeConfiguration: vscode.EventEmitter<void> = new vscode.EventEmitter<void>();
    readonly onDidChangeConfiguration: vscode.Event<void> = this._onDidChangeConfiguration.event;

    private constructor() {
        this.config = this.loadConfig();
        this.setupConfigurationListener();
    }

    public static getInstance(): AIRefactoringConfigManager {
        if (!AIRefactoringConfigManager.instance) {
            AIRefactoringConfigManager.instance = new AIRefactoringConfigManager();
        }
        return AIRefactoringConfigManager.instance;
    }

    private loadConfig(): RefactoringConfig {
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

    private setupConfigurationListener(): void {
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration('codegiene.refactoring')) {
                this.config = this.loadConfig();
                this._onDidChangeConfiguration.fire();
            }
        });
    }

    public getConfig(): RefactoringConfig {
        return { ...this.config };
    }

    public async updateConfig(newConfig: Partial<RefactoringConfig>): Promise<void> {
        this.config = { ...this.config, ...newConfig };
        
        const workspaceConfig = vscode.workspace.getConfiguration('codegiene.refactoring');
        for (const [key, value] of Object.entries(newConfig)) {
            await workspaceConfig.update(key, value, vscode.ConfigurationTarget.Workspace);
        }
    }

    public async resetToDefaults(): Promise<void> {
        const defaultConfig: RefactoringConfig = {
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

    public async showConfigurationDialog(): Promise<void> {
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

        if (!action) return;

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

    private async toggleRefactoringEnabled(): Promise<void> {
        const newValue = !this.config.enabled;
        await this.updateConfig({ enabled: newValue });
        vscode.window.showInformationMessage(`Refactoring ${newValue ? 'enabled' : 'disabled'}`);
    }

    private async selectDefaultStyle(): Promise<void> {
        const style = await vscode.window.showQuickPick([
            'conservative',
            'moderate',
            'aggressive'
        ], {
            placeHolder: 'Select default refactoring style'
        });

        if (style) {
            await this.updateConfig({ defaultStyle: style as any });
            vscode.window.showInformationMessage(`Default style set to ${style}`);
        }
    }

    private async selectDefaultAudience(): Promise<void> {
        const audience = await vscode.window.showQuickPick([
            'beginner',
            'intermediate',
            'expert'
        ], {
            placeHolder: 'Select target audience'
        });

        if (audience) {
            await this.updateConfig({ defaultAudience: audience as any });
            vscode.window.showInformationMessage(`Target audience set to ${audience}`);
        }
    }

    private async setMaxSuggestions(): Promise<void> {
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

    private async setConfidenceThreshold(): Promise<void> {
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

    private async showResetConfirmationDialog(): Promise<void> {
        const confirmed = await vscode.window.showWarningMessage(
            'Are you sure you want to reset all refactoring settings to defaults?',
            { modal: true },
            'Reset',
            'Cancel'
        );

        if (confirmed === 'Reset') {
            await this.resetToDefaults();
            vscode.window.showInformationMessage('Refactoring settings reset to defaults');
        }
    }

    public validateConfig(): { isValid: boolean; errors: string[] } {
        const errors: string[] = [];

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

    public getConfigStatus(): { status: 'configured' | 'partial' | 'unconfigured'; message: string } {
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

    public dispose(): void {
        this._onDidChangeConfiguration.dispose();
    }
}
