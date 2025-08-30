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
exports.AIConfigManager = void 0;
const vscode = __importStar(require("vscode"));
class AIConfigManager {
    constructor() {
        this._onDidChangeConfiguration = new vscode.EventEmitter();
        this.onDidChangeConfiguration = this._onDidChangeConfiguration.event;
        this.loadConfig();
        this.setupConfigurationListener();
    }
    static getInstance() {
        if (!AIConfigManager.instance) {
            AIConfigManager.instance = new AIConfigManager();
        }
        return AIConfigManager.instance;
    }
    /**
     * Load AI configuration from VS Code settings
     */
    loadConfig() {
        const config = vscode.workspace.getConfiguration('codegiene.ai');
        this.config = {
            enabled: config.get('enabled', true),
            model: config.get('model', 'gpt-3.5-turbo'),
            apiKey: config.get('apiKey', ''),
            endpoint: config.get('endpoint', ''),
            maxTokens: config.get('maxTokens', 2000),
            temperature: config.get('temperature', 0.3),
            timeout: config.get('timeout', 30000),
            cacheEnabled: config.get('cacheEnabled', true),
            cacheExpiry: config.get('cacheExpiry', 3600000),
            rateLimit: {
                requestsPerMinute: config.get('rateLimit.requestsPerMinute', 60),
                requestsPerHour: config.get('rateLimit.requestsPerHour', 1000)
            }
        };
    }
    /**
     * Setup configuration change listener
     */
    setupConfigurationListener() {
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration('codegiene.ai')) {
                this.loadConfig();
                this._onDidChangeConfiguration.fire();
            }
        });
    }
    /**
     * Get current AI configuration
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * Update AI configuration
     */
    async updateConfig(newConfig) {
        const config = vscode.workspace.getConfiguration('codegiene.ai');
        // Update each configuration value
        for (const [key, value] of Object.entries(newConfig)) {
            if (value !== undefined) {
                if (key === 'rateLimit') {
                    // Handle nested rateLimit configuration
                    const rateLimit = value;
                    if (rateLimit.requestsPerMinute !== undefined) {
                        await config.update('rateLimit.requestsPerMinute', rateLimit.requestsPerMinute, vscode.ConfigurationTarget.Workspace);
                    }
                    if (rateLimit.requestsPerHour !== undefined) {
                        await config.update('rateLimit.requestsPerHour', rateLimit.requestsPerHour, vscode.ConfigurationTarget.Workspace);
                    }
                }
                else {
                    await config.update(key, value, vscode.ConfigurationTarget.Workspace);
                }
            }
        }
        // Reload configuration
        this.loadConfig();
        this._onDidChangeConfiguration.fire();
    }
    /**
     * Reset configuration to defaults
     */
    async resetToDefaults() {
        const config = vscode.workspace.getConfiguration('codegiene.ai');
        const defaultConfig = {
            enabled: true,
            model: 'gpt-3.5-turbo',
            apiKey: '',
            endpoint: '',
            maxTokens: 2000,
            temperature: 0.3,
            timeout: 30000,
            cacheEnabled: true,
            cacheExpiry: 3600000,
            rateLimit: {
                requestsPerMinute: 60,
                requestsPerHour: 1000
            }
        };
        await this.updateConfig(defaultConfig);
    }
    /**
     * Show configuration dialog
     */
    async showConfigurationDialog() {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select AI configuration option';
        quickPick.items = [
            {
                label: '$(gear) General Settings',
                description: 'Configure AI service settings',
                detail: 'Enable/disable AI, select model, set API keys'
            },
            {
                label: '$(zap) Performance Settings',
                description: 'Configure performance and rate limits',
                detail: 'Set timeouts, rate limits, and caching options'
            },
            {
                label: '$(key) API Configuration',
                description: 'Configure API keys and endpoints',
                detail: 'Set OpenAI, Claude, or custom API endpoints'
            },
            {
                label: '$(refresh) Reset to Defaults',
                description: 'Reset all AI settings to default values',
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
                case '$(zap) Performance Settings':
                    await this.showPerformanceSettingsDialog();
                    break;
                case '$(key) API Configuration':
                    await this.showAPIConfigurationDialog();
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
    async showGeneralSettingsDialog() {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select setting to configure';
        quickPick.items = [
            {
                label: this.config.enabled ? '$(check) AI Analysis Enabled' : '$(x) AI Analysis Disabled',
                description: 'Toggle AI-powered code analysis',
                detail: 'Enable or disable the AI service'
            },
            {
                label: `$(symbol-class) Model: ${this.config.model}`,
                description: 'Select AI model for analysis',
                detail: 'Choose between GPT-4, GPT-3.5, Claude, or local models'
            }
        ];
        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();
            if (selected.label.includes('AI Analysis')) {
                await this.toggleAIEnabled();
            }
            else if (selected.label.includes('Model:')) {
                await this.selectModel();
            }
        });
        quickPick.show();
    }
    /**
     * Show performance settings dialog
     */
    async showPerformanceSettingsDialog() {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select performance setting to configure';
        quickPick.items = [
            {
                label: `$(clock) Max Tokens: ${this.config.maxTokens}`,
                description: 'Set maximum tokens for AI responses',
                detail: 'Higher values allow longer, more detailed responses'
            },
            {
                label: `$(thermometer) Temperature: ${this.config.temperature}`,
                description: 'Set AI response creativity level',
                detail: 'Lower values = more focused, higher values = more creative'
            },
            {
                label: `$(timer) Timeout: ${this.config.timeout / 1000}s`,
                description: 'Set request timeout in seconds',
                detail: 'How long to wait for AI responses'
            },
            {
                label: this.config.cacheEnabled ? '$(database) Caching Enabled' : '$(database) Caching Disabled',
                description: 'Toggle response caching',
                detail: 'Cache AI responses to improve performance'
            }
        ];
        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();
            if (selected.label.includes('Max Tokens:')) {
                await this.setMaxTokens();
            }
            else if (selected.label.includes('Temperature:')) {
                await this.setTemperature();
            }
            else if (selected.label.includes('Timeout:')) {
                await this.setTimeout();
            }
            else if (selected.label.includes('Caching')) {
                await this.toggleCaching();
            }
        });
        quickPick.show();
    }
    /**
     * Show API configuration dialog
     */
    async showAPIConfigurationDialog() {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select API setting to configure';
        quickPick.items = [
            {
                label: this.config.apiKey ? '$(key) API Key: Configured' : '$(key) API Key: Not Set',
                description: 'Set API key for AI service',
                detail: 'Required for OpenAI, Claude, or custom endpoints'
            },
            {
                label: this.config.endpoint ? `$(globe) Endpoint: ${this.config.endpoint}` : '$(globe) Endpoint: Default',
                description: 'Set custom API endpoint',
                detail: 'Use custom endpoints or leave for default services'
            }
        ];
        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();
            if (selected.label.includes('API Key:')) {
                await this.setAPIKey();
            }
            else if (selected.label.includes('Endpoint:')) {
                await this.setEndpoint();
            }
        });
        quickPick.show();
    }
    /**
     * Toggle AI enabled state
     */
    async toggleAIEnabled() {
        const newValue = !this.config.enabled;
        await this.updateConfig({ enabled: newValue });
        vscode.window.showInformationMessage(`AI analysis ${newValue ? 'enabled' : 'disabled'}`);
    }
    /**
     * Select AI model
     */
    async selectModel() {
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Select AI model';
        quickPick.items = [
            { label: 'gpt-4', description: 'OpenAI GPT-4 (Most capable)', detail: 'Best quality, higher cost' },
            { label: 'gpt-3.5-turbo', description: 'OpenAI GPT-3.5 Turbo', detail: 'Good quality, cost-effective' },
            { label: 'claude-3', description: 'Anthropic Claude 3', detail: 'Excellent reasoning, good quality' },
            { label: 'local', description: 'Local Model (Future)', detail: 'Privacy-focused, offline analysis' }
        ];
        quickPick.onDidAccept(async () => {
            const selected = quickPick.selectedItems[0];
            quickPick.hide();
            if (selected) {
                await this.updateConfig({ model: selected.label });
                vscode.window.showInformationMessage(`AI model set to: ${selected.label}`);
            }
        });
        quickPick.show();
    }
    /**
     * Set max tokens
     */
    async setMaxTokens() {
        const input = await vscode.window.showInputBox({
            prompt: 'Enter maximum tokens (100-4000)',
            value: this.config.maxTokens.toString(),
            validateInput: (value) => {
                const num = parseInt(value);
                if (isNaN(num) || num < 100 || num > 4000) {
                    return 'Please enter a number between 100 and 4000';
                }
                return null;
            }
        });
        if (input) {
            await this.updateConfig({ maxTokens: parseInt(input) });
            vscode.window.showInformationMessage(`Max tokens set to: ${input}`);
        }
    }
    /**
     * Set temperature
     */
    async setTemperature() {
        const input = await vscode.window.showInputBox({
            prompt: 'Enter temperature (0.0-1.0)',
            value: this.config.temperature.toString(),
            validateInput: (value) => {
                const num = parseFloat(value);
                if (isNaN(num) || num < 0 || num > 1) {
                    return 'Please enter a number between 0.0 and 1.0';
                }
                return null;
            }
        });
        if (input) {
            await this.updateConfig({ temperature: parseFloat(input) });
            vscode.window.showInformationMessage(`Temperature set to: ${input}`);
        }
    }
    /**
     * Set timeout
     */
    async setTimeout() {
        const input = await vscode.window.showInputBox({
            prompt: 'Enter timeout in seconds (10-300)',
            value: (this.config.timeout / 1000).toString(),
            validateInput: (value) => {
                const num = parseInt(value);
                if (isNaN(num) || num < 10 || num > 300) {
                    return 'Please enter a number between 10 and 300';
                }
                return null;
            }
        });
        if (input) {
            await this.updateConfig({ timeout: parseInt(input) * 1000 });
            vscode.window.showInformationMessage(`Timeout set to: ${input} seconds`);
        }
    }
    /**
     * Toggle caching
     */
    async toggleCaching() {
        const newValue = !this.config.cacheEnabled;
        await this.updateConfig({ cacheEnabled: newValue });
        vscode.window.showInformationMessage(`Caching ${newValue ? 'enabled' : 'disabled'}`);
    }
    /**
     * Set API key
     */
    async setAPIKey() {
        const input = await vscode.window.showInputBox({
            prompt: 'Enter API key',
            password: true,
            value: this.config.apiKey || '',
            placeHolder: 'sk-... or claude-...'
        });
        if (input !== undefined) {
            await this.updateConfig({ apiKey: input });
            vscode.window.showInformationMessage('API key updated');
        }
    }
    /**
     * Set endpoint
     */
    async setEndpoint() {
        const input = await vscode.window.showInputBox({
            prompt: 'Enter custom API endpoint (leave empty for default)',
            value: this.config.endpoint || '',
            placeHolder: 'https://api.openai.com/v1/chat/completions'
        });
        if (input !== undefined) {
            await this.updateConfig({ endpoint: input || '' });
            vscode.window.showInformationMessage(input ? `Custom endpoint set to: ${input}` : 'Using default endpoint');
        }
    }
    /**
     * Show reset confirmation dialog
     */
    async showResetConfirmationDialog() {
        const result = await vscode.window.showWarningMessage('Are you sure you want to reset all AI settings to defaults?', { modal: true }, 'Yes, Reset All', 'Cancel');
        if (result === 'Yes, Reset All') {
            await this.resetToDefaults();
            vscode.window.showInformationMessage('AI settings reset to defaults');
        }
    }
    /**
     * Validate configuration
     */
    validateConfig() {
        const errors = [];
        if (this.config.enabled) {
            if (!this.config.apiKey) {
                errors.push('API key is required when AI is enabled');
            }
            if (this.config.maxTokens < 100 || this.config.maxTokens > 4000) {
                errors.push('Max tokens must be between 100 and 4000');
            }
            if (this.config.temperature < 0 || this.config.temperature > 1) {
                errors.push('Temperature must be between 0 and 1');
            }
            if (this.config.timeout < 5000 || this.config.timeout > 300000) {
                errors.push('Timeout must be between 5 and 300 seconds');
            }
        }
        return {
            isValid: errors.length === 0,
            errors
        };
    }
    /**
     * Get configuration status
     */
    getConfigStatus() {
        if (!this.config.enabled) {
            return { status: 'unconfigured', message: 'AI analysis is disabled' };
        }
        if (!this.config.apiKey) {
            return { status: 'partial', message: 'API key not configured' };
        }
        const validation = this.validateConfig();
        if (!validation.isValid) {
            return { status: 'partial', message: `Configuration errors: ${validation.errors.join(', ')}` };
        }
        return { status: 'configured', message: `AI analysis ready with ${this.config.model}` };
    }
    /**
     * Dispose of the configuration manager
     */
    dispose() {
        this._onDidChangeConfiguration.dispose();
        AIConfigManager.instance = undefined;
    }
}
exports.AIConfigManager = AIConfigManager;
//# sourceMappingURL=aiConfigManager.js.map