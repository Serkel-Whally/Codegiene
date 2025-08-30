import * as vscode from 'vscode';
import { CodeGenerationConfig } from '../services/aiCodeGenerationService';

export class AICodeGenerationConfigManager {
    private static instance: AICodeGenerationConfigManager;
    private config: CodeGenerationConfig;
    private _onDidChangeConfiguration: vscode.EventEmitter<void> = new vscode.EventEmitter<void>();
    readonly onDidChangeConfiguration: vscode.Event<void> = this._onDidChangeConfiguration.event;

    private constructor() {
        this.loadConfig();
        this.setupConfigurationListener();
    }

    public static getInstance(): AICodeGenerationConfigManager {
        if (!AICodeGenerationConfigManager.instance) {
            AICodeGenerationConfigManager.instance = new AICodeGenerationConfigManager();
        }
        return AICodeGenerationConfigManager.instance;
    }

    /**
     * Load configuration from VS Code settings
     */
    private loadConfig(): void {
        const config = vscode.workspace.getConfiguration('codegiene.codeGeneration');
        this.config = {
            enabled: config.get('enabled', true),
            maxAlternatives: config.get('maxAlternatives', 3),
            includeExplanations: config.get('includeExplanations', true),
            generateTests: config.get('generateTests', false),
            generateDocs: config.get('generateDocs', true),
            preferredStyle: config.get('preferredStyle', 'functional'),
            complexityPreference: config.get('complexityPreference', 'moderate'),
            performancePreference: config.get('performancePreference', 'balanced')
        };
    }

    /**
     * Setup configuration change listener
     */
    private setupConfigurationListener(): void {
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration('codegiene.codeGeneration')) {
                this.loadConfig();
                this._onDidChangeConfiguration.fire();
            }
        });
    }

    /**
     * Get current configuration
     */
    public getConfig(): CodeGenerationConfig {
        return { ...this.config };
    }

    /**
     * Update configuration
     */
    public async updateConfig(newConfig: Partial<CodeGenerationConfig>): Promise<void> {
        const config = vscode.workspace.getConfiguration('codegiene.codeGeneration');
        
        // Update each configuration value
        for (const [key, value] of Object.entries(newConfig)) {
            if (value !== undefined) {
                await config.update(key, value, vscode.ConfigurationTarget.Workspace);
            }
        }

        // Reload configuration
        this.loadConfig();
        this._onDidChangeConfiguration.fire();
    }

    /**
     * Reset configuration to defaults
     */
    public async resetToDefaults(): Promise<void> {
        const config = vscode.workspace.getConfiguration('codegiene.codeGeneration');
        
        const defaultConfig: CodeGenerationConfig = {
            enabled: true,
            maxAlternatives: 3,
            includeExplanations: true,
            generateTests: false,
            generateDocs: true,
            preferredStyle: 'functional',
            complexityPreference: 'moderate',
            performancePreference: 'balanced'
        };

        await this.updateConfig(defaultConfig);
    }

    /**
     * Show configuration dialog
     */
    public async showConfigurationDialog(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select code generation configuration option';
        quickPick.items = [
            {
                label: '$(gear) General Settings',
                description: 'Configure basic code generation settings',
                detail: 'Enable/disable, alternatives, explanations'
            },
            {
                label: '$(code) Code Style Settings',
                description: 'Configure coding style preferences',
                detail: 'Style, complexity, performance preferences'
            },
            {
                label: '$(test) Output Settings',
                description: 'Configure generated output options',
                detail: 'Tests, documentation, metadata'
            },
            {
                label: '$(refresh) Reset to Defaults',
                description: 'Reset all settings to default values',
                detail: 'This will clear all custom configurations'
            }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            switch (selected.label) {
                case '$(gear) General Settings':
                    await this.showGeneralSettingsDialog();
                    break;
                case '$(code) Code Style Settings':
                    await this.showCodeStyleSettingsDialog();
                    break;
                case '$(test) Output Settings':
                    await this.showOutputSettingsDialog();
                    break;
                case '$(refresh) Reset to Defaults':
                    await this.showResetConfirmationDialog();
                    break;
            }
        });

        quickPick.show();
    }

    /**
     * Show general settings dialog
     */
    private async showGeneralSettingsDialog(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select general setting to configure';
        quickPick.items = [
            {
                label: this.config.enabled ? '$(check) Code Generation Enabled' : '$(x) Code Generation Disabled',
                description: 'Toggle AI-powered code generation',
                detail: 'Enable or disable the code generation service'
            },
            {
                label: `$(symbol-number) Max Alternatives: ${this.config.maxAlternatives}`,
                description: 'Set maximum number of code alternatives',
                detail: 'How many variations to generate'
            },
            {
                label: this.config.includeExplanations ? '$(info) Explanations Enabled' : '$(info) Explanations Disabled',
                description: 'Toggle explanation generation',
                detail: 'Include explanations with generated code'
            }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected.label.includes('Code Generation')) {
                await this.toggleCodeGenerationEnabled();
            } else if (selected.label.includes('Max Alternatives:')) {
                await this.setMaxAlternatives();
            } else if (selected.label.includes('Explanations')) {
                await this.toggleExplanations();
            }
        });

        quickPick.show();
    }

    /**
     * Show code style settings dialog
     */
    private async showCodeStyleSettingsDialog(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select code style setting to configure';
        quickPick.items = [
            {
                label: `$(symbol-class) Preferred Style: ${this.config.preferredStyle}`,
                description: 'Select preferred coding style',
                detail: 'Functional, OOP, procedural, or reactive'
            },
            {
                label: `$(symbol-parameter) Complexity Preference: ${this.config.complexityPreference}`,
                description: 'Select preferred code complexity',
                detail: 'Simple, moderate, or complex code'
            },
            {
                label: `$(zap) Performance Preference: ${this.config.performancePreference}`,
                description: 'Select performance optimization level',
                detail: 'Optimized, balanced, or readable code'
            }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected.label.includes('Preferred Style:')) {
                await this.selectPreferredStyle();
            } else if (selected.label.includes('Complexity Preference:')) {
                await this.selectComplexityPreference();
            } else if (selected.label.includes('Performance Preference:')) {
                await this.selectPerformancePreference();
            }
        });

        quickPick.show();
    }

    /**
     * Show output settings dialog
     */
    private async showOutputSettingsDialog(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select output setting to configure';
        quickPick.items = [
            {
                label: this.config.generateTests ? '$(test) Generate Tests: Enabled' : '$(test) Generate Tests: Disabled',
                description: 'Toggle automatic test generation',
                detail: 'Include unit tests with generated code'
            },
            {
                label: this.config.generateDocs ? '$(book) Generate Docs: Enabled' : '$(book) Generate Docs: Disabled',
                description: 'Toggle documentation generation',
                detail: 'Include documentation with generated code'
            }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected.label.includes('Generate Tests:')) {
                await this.toggleTestGeneration();
            } else if (selected.label.includes('Generate Docs:')) {
                await this.toggleDocumentationGeneration();
            }
        });

        quickPick.show();
    }

    /**
     * Toggle code generation enabled state
     */
    private async toggleCodeGenerationEnabled(): Promise<void> {
        const newValue = !this.config.enabled;
        await this.updateConfig({ enabled: newValue });
        
        vscode.window.showInformationMessage(
            `Code generation ${newValue ? 'enabled' : 'disabled'}`
        );
    }

    /**
     * Set max alternatives
     */
    private async setMaxAlternatives(): Promise<void> {
        const input = await vscode.window.showInputBox({
            prompt: 'Enter maximum alternatives (1-10)',
            value: this.config.maxAlternatives.toString(),
            validateInput: (value) => {
                const num = parseInt(value);
                if (isNaN(num) || num < 1 || num > 10) {
                    return 'Please enter a number between 1 and 10';
                }
                return null;
            }
        });

        if (input) {
            await this.updateConfig({ maxAlternatives: parseInt(input) });
            vscode.window.showInformationMessage(`Max alternatives set to: ${input}`);
        }
    }

    /**
     * Toggle explanations
     */
    private async toggleExplanations(): Promise<void> {
        const newValue = !this.config.includeExplanations;
        await this.updateConfig({ includeExplanations: newValue });
        
        vscode.window.showInformationMessage(
            `Explanations ${newValue ? 'enabled' : 'disabled'}`
        );
    }

    /**
     * Select preferred style
     */
    private async selectPreferredStyle(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select preferred coding style';
        quickPick.items = [
            { label: 'functional', description: 'Functional programming style', detail: 'Pure functions, immutability, composition' },
            { label: 'oop', description: 'Object-oriented programming style', detail: 'Classes, inheritance, encapsulation' },
            { label: 'procedural', description: 'Procedural programming style', detail: 'Step-by-step procedures, state management' },
            { label: 'reactive', description: 'Reactive programming style', detail: 'Event-driven, streams, async operations' }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected) {
                await this.updateConfig({ preferredStyle: selected.label as CodeGenerationConfig['preferredStyle'] });
                vscode.window.showInformationMessage(`Preferred style set to: ${selected.label}`);
            }
        });

        quickPick.show();
    }

    /**
     * Select complexity preference
     */
    private async selectComplexityPreference(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select complexity preference';
        quickPick.items = [
            { label: 'simple', description: 'Simple code', detail: 'Easy to understand, minimal complexity' },
            { label: 'moderate', description: 'Moderate complexity', detail: 'Balanced complexity and functionality' },
            { label: 'complex', description: 'Complex code', detail: 'Advanced patterns, high functionality' }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected) {
                await this.updateConfig({ complexityPreference: selected.label as CodeGenerationConfig['complexityPreference'] });
                vscode.window.showInformationMessage(`Complexity preference set to: ${selected.label}`);
            }
        });

        quickPick.show();
    }

    /**
     * Select performance preference
     */
    private async selectPerformancePreference(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select performance preference';
        quickPick.items = [
            { label: 'optimized', description: 'Performance optimized', detail: 'Maximum performance, may sacrifice readability' },
            { label: 'balanced', description: 'Balanced approach', detail: 'Good performance and readability' },
            { label: 'readable', description: 'Readability focused', detail: 'Maximum readability, may sacrifice performance' }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected) {
                await this.updateConfig({ performancePreference: selected.label as CodeGenerationConfig['performancePreference'] });
                vscode.window.showInformationMessage(`Performance preference set to: ${selected.label}`);
            }
        });

        quickPick.show();
    }

    /**
     * Toggle test generation
     */
    private async toggleTestGeneration(): Promise<void> {
        const newValue = !this.config.generateTests;
        await this.updateConfig({ generateTests: newValue });
        
        vscode.window.showInformationMessage(
            `Test generation ${newValue ? 'enabled' : 'disabled'}`
        );
    }

    /**
     * Toggle documentation generation
     */
    private async toggleDocumentationGeneration(): Promise<void> {
        const newValue = !this.config.generateDocs;
        await this.updateConfig({ generateDocs: newValue });
        
        vscode.window.showInformationMessage(
            `Documentation generation ${newValue ? 'enabled' : 'disabled'}`
        );
    }

    /**
     * Show reset confirmation dialog
     */
    private async showResetConfirmationDialog(): Promise<void> {
        const result = await vscode.window.showWarningMessage(
            'Are you sure you want to reset all code generation settings to defaults?',
            { modal: true },
            'Yes, Reset All',
            'Cancel'
        );

        if (result === 'Yes, Reset All') {
            await this.resetToDefaults();
            vscode.window.showInformationMessage('Code generation settings reset to defaults');
        }
    }

    /**
     * Validate configuration
     */
    public validateConfig(): { isValid: boolean; errors: string[] } {
        const errors: string[] = [];

        if (this.config.maxAlternatives < 1 || this.config.maxAlternatives > 10) {
            errors.push('Max alternatives must be between 1 and 10');
        }

        const validStyles: CodeGenerationConfig['preferredStyle'][] = ['functional', 'oop', 'procedural', 'reactive'];
        if (!validStyles.includes(this.config.preferredStyle)) {
            errors.push('Invalid preferred style');
        }

        const validComplexities: CodeGenerationConfig['complexityPreference'][] = ['simple', 'moderate', 'complex'];
        if (!validComplexities.includes(this.config.complexityPreference)) {
            errors.push('Invalid complexity preference');
        }

        const validPerformances: CodeGenerationConfig['performancePreference'][] = ['optimized', 'balanced', 'readable'];
        if (!validPerformances.includes(this.config.performancePreference)) {
            errors.push('Invalid performance preference');
        }

        return {
            isValid: errors.length === 0,
            errors
        };
    }

    /**
     * Get configuration status
     */
    public getConfigStatus(): { status: 'configured' | 'partial' | 'unconfigured'; message: string } {
        if (!this.config.enabled) {
            return { status: 'unconfigured', message: 'Code generation is disabled' };
        }

        const validation = this.validateConfig();
        if (!validation.isValid) {
            return { status: 'partial', message: `Configuration errors: ${validation.errors.join(', ')}` };
        }

        return { 
            status: 'configured', 
            message: `Code generation ready with ${this.config.preferredStyle} style, ${this.config.complexityPreference} complexity, ${this.config.performancePreference} performance` 
        };
    }

    /**
     * Get configuration summary
     */
    public getConfigSummary(): string {
        const status = this.getConfigStatus();
        if (status.status === 'unconfigured') {
            return 'Code generation is disabled';
        }

        return `Style: ${this.config.preferredStyle} | Complexity: ${this.config.complexityPreference} | Performance: ${this.config.performancePreference} | Alternatives: ${this.config.maxAlternatives} | Tests: ${this.config.generateTests ? 'Yes' : 'No'} | Docs: ${this.config.generateDocs ? 'Yes' : 'No'}`;
    }

    /**
     * Dispose of the configuration manager
     */
    public dispose(): void {
        this._onDidChangeConfiguration.dispose();
        AICodeGenerationConfigManager.instance = undefined as any;
    }
}
