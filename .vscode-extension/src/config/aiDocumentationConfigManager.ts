import * as vscode from 'vscode';
import { DocumentationConfig } from '../services/aiDocumentationService';

export class AIDocumentationConfigManager {
    private static instance: AIDocumentationConfigManager;
    private config: DocumentationConfig;
    private _onDidChangeConfiguration: vscode.EventEmitter<void> = new vscode.EventEmitter<void>();
    readonly onDidChangeConfiguration: vscode.Event<void> = this._onDidChangeConfiguration.event;

    private constructor() {
        this.loadConfig();
        this.setupConfigurationListener();
    }

    public static getInstance(): AIDocumentationConfigManager {
        if (!AIDocumentationConfigManager.instance) {
            AIDocumentationConfigManager.instance = new AIDocumentationConfigManager();
        }
        return AIDocumentationConfigManager.instance;
    }

    /**
     * Load configuration from VS Code settings
     */
    private loadConfig(): void {
        const config = vscode.workspace.getConfiguration('codegiene.documentation');
        this.config = {
            enabled: config.get('enabled', true),
            defaultStyle: config.get('defaultStyle', 'standard'),
            defaultAudience: config.get('defaultAudience', 'intermediate'),
            includeExamples: config.get('includeExamples', true),
            includeDiagrams: config.get('includeDiagrams', false),
            commentStyle: config.get('commentStyle', 'detailed'),
            autoGenerateOnSave: config.get('autoGenerateOnSave', false),
            preferredFrameworks: config.get('preferredFrameworks', []),
            documentationTemplates: new Map()
        };
    }

    /**
     * Setup configuration change listener
     */
    private setupConfigurationListener(): void {
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration('codegiene.documentation')) {
                this.loadConfig();
                this._onDidChangeConfiguration.fire();
            }
        });
    }

    /**
     * Get current configuration
     */
    public getConfig(): DocumentationConfig {
        return { ...this.config };
    }

    /**
     * Update configuration
     */
    public async updateConfig(newConfig: Partial<DocumentationConfig>): Promise<void> {
        const config = vscode.workspace.getConfiguration('codegiene.documentation');
        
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
        const config = vscode.workspace.getConfiguration('codegiene.documentation');
        
        const defaultConfig: DocumentationConfig = {
            enabled: true,
            defaultStyle: 'standard',
            defaultAudience: 'intermediate',
            includeExamples: true,
            includeDiagrams: false,
            commentStyle: 'detailed',
            autoGenerateOnSave: false,
            preferredFrameworks: [],
            documentationTemplates: new Map()
        };

        await this.updateConfig(defaultConfig);
    }

    /**
     * Show configuration dialog
     */
    public async showConfigurationDialog(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select documentation configuration option';
        quickPick.items = [
            {
                label: '$(gear) General Settings',
                description: 'Configure basic documentation settings',
                detail: 'Enable/disable, style, audience, auto-generation'
            },
            {
                label: '$(code) Content Settings',
                description: 'Configure content generation preferences',
                detail: 'Examples, diagrams, comment style'
            },
            {
                label: '$(symbol-class) Framework Settings',
                description: 'Configure preferred frameworks and templates',
                detail: 'Framework preferences and template selection'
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
                case '$(code) Content Settings':
                    await this.showContentSettingsDialog();
                    break;
                case '$(symbol-class) Framework Settings':
                    await this.showFrameworkSettingsDialog();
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
                label: this.config.enabled ? '$(check) Documentation Enabled' : '$(x) Documentation Disabled',
                description: 'Toggle AI-powered documentation generation',
                detail: 'Enable or disable the documentation service'
            },
            {
                label: `$(symbol-text) Default Style: ${this.config.defaultStyle}`,
                description: 'Set default documentation style',
                detail: 'Minimal, standard, or comprehensive'
            },
            {
                label: `$(symbol-person) Default Audience: ${this.config.defaultAudience}`,
                description: 'Set default target audience',
                detail: 'Beginner, intermediate, or expert'
            },
            {
                label: this.config.autoGenerateOnSave ? '$(sync) Auto-Generate on Save: Enabled' : '$(sync) Auto-Generate on Save: Disabled',
                description: 'Toggle automatic documentation generation',
                detail: 'Generate documentation when files are saved'
            }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected.label.includes('Documentation Enabled')) {
                await this.toggleDocumentationEnabled();
            } else if (selected.label.includes('Default Style:')) {
                await this.selectDefaultStyle();
            } else if (selected.label.includes('Default Audience:')) {
                await this.selectDefaultAudience();
            } else if (selected.label.includes('Auto-Generate on Save:')) {
                await this.toggleAutoGenerateOnSave();
            }
        });

        quickPick.show();
    }

    /**
     * Show content settings dialog
     */
    private async showContentSettingsDialog(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select content setting to configure';
        quickPick.items = [
            {
                label: this.config.includeExamples ? '$(lightbulb) Include Examples: Enabled' : '$(lightbulb) Include Examples: Disabled',
                description: 'Toggle example generation',
                detail: 'Include usage examples in documentation'
            },
            {
                label: this.config.includeDiagrams ? '$(symbol-color) Include Diagrams: Enabled' : '$(symbol-color) Include Diagrams: Disabled',
                description: 'Toggle diagram generation',
                detail: 'Include ASCII diagrams and flow charts'
            },
            {
                label: `$(comment) Comment Style: ${this.config.commentStyle}`,
                description: 'Set default comment style',
                detail: 'Brief, detailed, or academic'
            }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected.label.includes('Include Examples:')) {
                await this.toggleIncludeExamples();
            } else if (selected.label.includes('Include Diagrams:')) {
                await this.toggleIncludeDiagrams();
            } else if (selected.label.includes('Comment Style:')) {
                await this.selectCommentStyle();
            }
        });

        quickPick.show();
    }

    /**
     * Show framework settings dialog
     */
    private async showFrameworkSettingsDialog(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select framework setting to configure';
        quickPick.items = [
            {
                label: '$(symbol-class) Manage Preferred Frameworks',
                description: 'Add or remove preferred frameworks',
                detail: 'Configure framework preferences for documentation'
            },
            {
                label: '$(symbol-namespace) View Available Templates',
                description: 'See available documentation templates',
                detail: 'Browse templates for different languages'
            }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected.label.includes('Manage Preferred Frameworks')) {
                await this.managePreferredFrameworks();
            } else if (selected.label.includes('View Available Templates')) {
                await this.viewAvailableTemplates();
            }
        });

        quickPick.show();
    }

    /**
     * Toggle documentation enabled state
     */
    private async toggleDocumentationEnabled(): Promise<void> {
        const newValue = !this.config.enabled;
        await this.updateConfig({ enabled: newValue });
        
        vscode.window.showInformationMessage(
            `Documentation generation ${newValue ? 'enabled' : 'disabled'}`
        );
    }

    /**
     * Select default style
     */
    private async selectDefaultStyle(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select default documentation style';
        quickPick.items = [
            { label: 'minimal', description: 'Minimal documentation', detail: 'Essential information only' },
            { label: 'standard', description: 'Standard documentation', detail: 'Balanced detail and brevity' },
            { label: 'comprehensive', description: 'Comprehensive documentation', detail: 'Detailed explanations and examples' }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected) {
                await this.updateConfig({ defaultStyle: selected.label as DocumentationConfig['defaultStyle'] });
                vscode.window.showInformationMessage(`Default style set to: ${selected.label}`);
            }
        });

        quickPick.show();
    }

    /**
     * Select default audience
     */
    private async selectDefaultAudience(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select default target audience';
        quickPick.items = [
            { label: 'beginner', description: 'Beginner developers', detail: 'Basic explanations and concepts' },
            { label: 'intermediate', description: 'Intermediate developers', detail: 'Balanced explanations' },
            { label: 'expert', description: 'Expert developers', detail: 'Advanced concepts and patterns' }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected) {
                await this.updateConfig({ defaultAudience: selected.label as DocumentationConfig['defaultAudience'] });
                vscode.window.showInformationMessage(`Default audience set to: ${selected.label}`);
            }
        });

        quickPick.show();
    }

    /**
     * Toggle auto-generate on save
     */
    private async toggleAutoGenerateOnSave(): Promise<void> {
        const newValue = !this.config.autoGenerateOnSave;
        await this.updateConfig({ autoGenerateOnSave: newValue });
        
        vscode.window.showInformationMessage(
            `Auto-generation on save ${newValue ? 'enabled' : 'disabled'}`
        );
    }

    /**
     * Toggle include examples
     */
    private async toggleIncludeExamples(): Promise<void> {
        const newValue = !this.config.includeExamples;
        await this.updateConfig({ includeExamples: newValue });
        
        vscode.window.showInformationMessage(
            `Example generation ${newValue ? 'enabled' : 'disabled'}`
        );
    }

    /**
     * Toggle include diagrams
     */
    private async toggleIncludeDiagrams(): Promise<void> {
        const newValue = !this.config.includeDiagrams;
        await this.updateConfig({ includeDiagrams: newValue });
        
        vscode.window.showInformationMessage(
            `Diagram generation ${newValue ? 'enabled' : 'disabled'}`
        );
    }

    /**
     * Select comment style
     */
    private async selectCommentStyle(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select default comment style';
        quickPick.items = [
            { label: 'brief', description: 'Brief comments', detail: 'Short and concise explanations' },
            { label: 'detailed', description: 'Detailed comments', detail: 'Comprehensive explanations' },
            { label: 'academic', description: 'Academic comments', detail: 'Formal and scholarly style' }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected) {
                await this.updateConfig({ commentStyle: selected.label as DocumentationConfig['commentStyle'] });
                vscode.window.showInformationMessage(`Comment style set to: ${selected.label}`);
            }
        });

        quickPick.show();
    }

    /**
     * Manage preferred frameworks
     */
    private async managePreferredFrameworks(): Promise<void> {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select framework action';
        quickPick.items = [
            {
                label: '$(plus) Add Framework',
                description: 'Add a new preferred framework',
                detail: 'Enter framework name to add'
            },
            {
                label: '$(minus) Remove Framework',
                description: 'Remove an existing framework',
                detail: 'Select framework to remove'
            },
            {
                label: '$(list) View Current Frameworks',
                description: 'See all preferred frameworks',
                detail: 'Current framework preferences'
            }
        ];

        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();

            if (selected.label.includes('Add Framework')) {
                await this.addFramework();
            } else if (selected.label.includes('Remove Framework')) {
                await this.removeFramework();
            } else if (selected.label.includes('View Current Frameworks')) {
                await this.viewCurrentFrameworks();
            }
        });

        quickPick.show();
    }

    /**
     * Add a new framework
     */
    private async addFramework(): Promise<void> {
        const framework = await vscode.window.showInputBox({
            prompt: 'Enter framework name',
            placeholder: 'e.g., React, Django, Spring'
        });

        if (framework) {
            const newFrameworks = [...this.config.preferredFrameworks, framework];
            await this.updateConfig({ preferredFrameworks: newFrameworks });
            vscode.window.showInformationMessage(`Framework "${framework}" added`);
        }
    }

    /**
     * Remove a framework
     */
    private async removeFramework(): Promise<void> {
        if (this.config.preferredFrameworks.length === 0) {
            vscode.window.showInformationMessage('No frameworks to remove');
            return;
        }

        const framework = await vscode.window.showQuickPick(this.config.preferredFrameworks, {
            placeHolder: 'Select framework to remove'
        });

        if (framework) {
            const newFrameworks = this.config.preferredFrameworks.filter(f => f !== framework);
            await this.updateConfig({ preferredFrameworks: newFrameworks });
            vscode.window.showInformationMessage(`Framework "${framework}" removed`);
        }
    }

    /**
     * View current frameworks
     */
    private async viewCurrentFrameworks(): Promise<void> {
        if (this.config.preferredFrameworks.length === 0) {
            vscode.window.showInformationMessage('No preferred frameworks configured');
        } else {
            const frameworks = this.config.preferredFrameworks.join(', ');
            vscode.window.showInformationMessage(`Preferred frameworks: ${frameworks}`);
        }
    }

    /**
     * View available templates
     */
    private async viewAvailableTemplates(): Promise<void> {
        const templates = [
            'Python: Google, NumPy, Sphinx docstrings',
            'JavaScript: JSDoc, ESDoc',
            'TypeScript: TSDoc, JSDoc',
            'Java: Javadoc',
            'General: README, API docs, tutorials'
        ];

        const template = await vscode.window.showQuickPick(templates, {
            placeHolder: 'Select template category to view'
        });

        if (template) {
            vscode.window.showInformationMessage(`Available templates for ${template}`);
        }
    }

    /**
     * Show reset confirmation dialog
     */
    private async showResetConfirmationDialog(): Promise<void> {
        const result = await vscode.window.showWarningMessage(
            'Are you sure you want to reset all documentation settings to defaults?',
            { modal: true },
            'Yes, Reset All',
            'Cancel'
        );

        if (result === 'Yes, Reset All') {
            await this.resetToDefaults();
            vscode.window.showInformationMessage('Documentation settings reset to defaults');
        }
    }

    /**
     * Validate configuration
     */
    public validateConfig(): { isValid: boolean; errors: string[] } {
        const errors: string[] = [];

        const validStyles: DocumentationConfig['defaultStyle'][] = ['minimal', 'standard', 'comprehensive'];
        if (!validStyles.includes(this.config.defaultStyle)) {
            errors.push('Invalid default style');
        }

        const validAudiences: DocumentationConfig['defaultAudience'][] = ['beginner', 'intermediate', 'expert'];
        if (!validAudiences.includes(this.config.defaultAudience)) {
            errors.push('Invalid default audience');
        }

        const validCommentStyles: DocumentationConfig['commentStyle'][] = ['brief', 'detailed', 'academic'];
        if (!validCommentStyles.includes(this.config.commentStyle)) {
            errors.push('Invalid comment style');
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
            return { status: 'unconfigured', message: 'Documentation generation is disabled' };
        }

        const validation = this.validateConfig();
        if (!validation.isValid) {
            return { status: 'partial', message: `Configuration errors: ${validation.errors.join(', ')}` };
        }

        return { 
            status: 'configured', 
            message: `Documentation ready with ${this.config.defaultStyle} style, ${this.config.defaultAudience} audience, examples: ${this.config.includeExamples ? 'Yes' : 'No'}, diagrams: ${this.config.includeDiagrams ? 'Yes' : 'No'}` 
        };
    }

    /**
     * Get configuration summary
     */
    public getConfigSummary(): string {
        const status = this.getConfigStatus();
        if (status.status === 'unconfigured') {
            return 'Documentation generation is disabled';
        }

        return `Style: ${this.config.defaultStyle} | Audience: ${this.config.defaultAudience} | Examples: ${this.config.includeExamples ? 'Yes' : 'No'} | Diagrams: ${this.config.includeDiagrams ? 'Yes' : 'No'} | Comment Style: ${this.config.commentStyle} | Auto-Generate: ${this.config.autoGenerateOnSave ? 'Yes' : 'No'} | Frameworks: ${this.config.preferredFrameworks.length}`;
    }

    /**
     * Dispose of the configuration manager
     */
    public dispose(): void {
        this._onDidChangeConfiguration.dispose();
        AIDocumentationConfigManager.instance = undefined as any;
    }
}
