import * as vscode from 'vscode';
import { PerformanceMonitor } from '../utils/performanceMonitor';

export interface CodeAnalysisRequest {
    code: string;
    language: string;
    context?: {
        filePath?: string;
        projectType?: string;
        existingIssues?: any[];
        userPreferences?: any;
    };
}

export interface CodeSuggestion {
    id: string;
    type: 'improvement' | 'optimization' | 'security' | 'style' | 'best_practice';
    title: string;
    description: string;
    code: string;
    explanation: string;
    confidence: number;
    impact: 'low' | 'medium' | 'high';
    category: string;
    tags: string[];
    priority: number;
}

export interface CodeAnalysisResult {
    suggestions: CodeSuggestion[];
    summary: {
        totalSuggestions: number;
        criticalIssues: number;
        optimizationOpportunities: number;
        securityConcerns: number;
        overallScore: number;
    };
    metadata: {
        analysisTime: number;
        modelVersion: string;
        confidence: number;
    };
}

export interface AIConfig {
    enabled: boolean;
    model: 'gpt-4' | 'gpt-3.5-turbo' | 'claude-3' | 'local';
    apiKey?: string;
    endpoint?: string;
    maxTokens: number;
    temperature: number;
    timeout: number;
    cacheEnabled: boolean;
    cacheExpiry: number;
    rateLimit: {
        requestsPerMinute: number;
        requestsPerHour: number;
    };
}

export class AIService {
    private static instance: AIService;
    private config: AIConfig;
    private performanceMonitor: PerformanceMonitor;
    private cache: Map<string, { result: CodeAnalysisResult; timestamp: number }>;
    private requestCount: { minute: number; hour: number; lastReset: number };

    private constructor() {
        this.performanceMonitor = PerformanceMonitor.getInstance();
        this.cache = new Map();
        this.requestCount = { minute: 0, hour: 0, lastReset: Date.now() };
        this.loadConfig();
    }

    public static getInstance(): AIService {
        if (!AIService.instance) {
            AIService.instance = new AIService();
        }
        return AIService.instance;
    }

    /**
     * Load AI configuration from VS Code settings
     */
    private loadConfig(): void {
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
            cacheExpiry: config.get('cacheExpiry', 3600000), // 1 hour
            rateLimit: {
                requestsPerMinute: config.get('rateLimit.requestsPerMinute', 60),
                requestsPerHour: config.get('rateLimit.requestsPerHour', 1000)
            }
        };
    }

    /**
     * Analyze code and provide AI-powered suggestions
     */
    public async analyzeCode(request: CodeAnalysisRequest): Promise<CodeAnalysisResult> {
        return this.performanceMonitor.measurePerformance('ai_code_analysis', async () => {
            // Check if AI is enabled
            if (!this.config.enabled) {
                throw new Error('AI analysis is disabled');
            }

            // Check rate limits
            if (!this.checkRateLimit()) {
                throw new Error('Rate limit exceeded. Please try again later.');
            }

            // Check cache first
            const cacheKey = this.generateCacheKey(request);
            if (this.config.cacheEnabled) {
                const cached = this.cache.get(cacheKey);
                if (cached && Date.now() - cached.timestamp < this.config.cacheExpiry) {
                    return cached.result;
                }
            }

            // Perform AI analysis
            const result = await this.performAIAnalysis(request);

            // Cache the result
            if (this.config.cacheEnabled) {
                this.cache.set(cacheKey, { result, timestamp: Date.now() });
            }

            return result;
        });
    }

    /**
     * Perform the actual AI analysis
     */
    private async performAIAnalysis(request: CodeAnalysisRequest): Promise<CodeAnalysisResult> {
        const startTime = Date.now();

        try {
            let result: CodeAnalysisResult;

            switch (this.config.model) {
                case 'gpt-4':
                case 'gpt-3.5-turbo':
                    result = await this.analyzeWithOpenAI(request);
                    break;
                case 'claude-3':
                    result = await this.analyzeWithClaude(request);
                    break;
                case 'local':
                    result = await this.analyzeWithLocalModel(request);
                    break;
                default:
                    throw new Error(`Unsupported AI model: ${this.config.model}`);
            }

            // Add metadata
            result.metadata = {
                analysisTime: Date.now() - startTime,
                modelVersion: this.config.model,
                confidence: this.calculateConfidence(result.suggestions)
            };

            return result;
        } catch (error) {
            this.performanceMonitor.recordError('ai_code_analysis', error);
            throw error;
        }
    }

    /**
     * Analyze code using OpenAI models
     */
    private async analyzeWithOpenAI(request: CodeAnalysisRequest): Promise<CodeAnalysisResult> {
        if (!this.config.apiKey) {
            throw new Error('OpenAI API key not configured');
        }

        const prompt = this.buildOpenAIPrompt(request);
        const response = await this.makeOpenAIRequest(prompt);

        return this.parseOpenAIResponse(response, request);
    }

    /**
     * Analyze code using Claude models
     */
    private async analyzeWithClaude(request: CodeAnalysisRequest): Promise<CodeAnalysisResult> {
        if (!this.config.apiKey) {
            throw new Error('Claude API key not configured');
        }

        const prompt = this.buildClaudePrompt(request);
        const response = await this.makeClaudeRequest(prompt);

        return this.parseClaudeResponse(response, request);
    }

    /**
     * Analyze code using local model (placeholder for future implementation)
     */
    private async analyzeWithLocalModel(request: CodeAnalysisRequest): Promise<CodeAnalysisResult> {
        // This is a placeholder for future local model integration
        // For now, return a basic analysis using rule-based approach
        return this.performRuleBasedAnalysis(request);
    }

    /**
     * Build prompt for OpenAI models
     */
    private buildOpenAIPrompt(request: CodeAnalysisRequest): string {
        const context = request.context || {};
        
        return `You are an expert code reviewer and software engineer. Analyze the following ${request.language} code and provide specific, actionable suggestions for improvement.

Code to analyze:
\`\`\`${request.language}
${request.code}
\`\`\`

Context:
- File: ${context.filePath || 'Unknown'}
- Project Type: ${context.projectType || 'General'}
- Existing Issues: ${context.existingIssues?.length || 0} issues found

Please provide suggestions in the following JSON format:
{
  "suggestions": [
    {
      "id": "unique_id",
      "type": "improvement|optimization|security|style|best_practice",
      "title": "Brief title",
      "description": "Detailed description",
      "code": "Improved code snippet",
      "explanation": "Why this change is beneficial",
      "confidence": 0.95,
      "impact": "low|medium|high",
      "category": "Performance|Security|Readability|Maintainability",
      "tags": ["tag1", "tag2"],
      "priority": 1
    }
  ]
}

Focus on:
1. Code quality and best practices
2. Performance optimizations
3. Security vulnerabilities
4. Readability and maintainability
5. Language-specific idioms and patterns

Provide 3-8 high-quality suggestions with confidence scores above 0.7.`;
    }

    /**
     * Build prompt for Claude models
     */
    private buildClaudePrompt(request: CodeAnalysisRequest): string {
        const context = request.context || {};
        
        return `You are an expert code reviewer and software engineer. Analyze the following ${request.language} code and provide specific, actionable suggestions for improvement.

Code to analyze:
\`\`\`${request.language}
${request.code}
\`\`\`

Context:
- File: ${context.filePath || 'Unknown'}
- Project Type: ${context.projectType || 'General'}
- Existing Issues: ${context.existingIssues?.length || 0} issues found

Please provide suggestions in the following JSON format:
{
  "suggestions": [
    {
      "id": "unique_id",
      "type": "improvement|optimization|security|style|best_practice",
      "title": "Brief title",
      "description": "Detailed description",
      "code": "Improved code snippet",
      "explanation": "Why this change is beneficial",
      "confidence": 0.95,
      "impact": "low|medium|high",
      "category": "Performance|Security|Readability|Maintainability",
      "tags": ["tag1", "tag2"],
      "priority": 1
    }
  ]
}

Focus on:
1. Code quality and best practices
2. Performance optimizations
3. Security vulnerabilities
4. Readability and maintainability
5. Language-specific idioms and patterns

Provide 3-8 high-quality suggestions with confidence scores above 0.7.`;
    }

    /**
     * Make request to OpenAI API
     */
    private async makeOpenAIRequest(prompt: string): Promise<any> {
        const endpoint = this.config.endpoint || 'https://api.openai.com/v1/chat/completions';
        
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.config.apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: this.config.model,
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert code reviewer and software engineer.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                max_tokens: this.config.maxTokens,
                temperature: this.config.temperature
            })
        });

        if (!response.ok) {
            throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
        }

        return await response.json();
    }

    /**
     * Make request to Claude API
     */
    private async makeClaudeRequest(prompt: string): Promise<any> {
        const endpoint = this.config.endpoint || 'https://api.anthropic.com/v1/messages';
        
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.config.apiKey}`,
                'Content-Type': 'application/json',
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-3-sonnet-20240229',
                max_tokens: this.config.maxTokens,
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ]
            })
        });

        if (!response.ok) {
            throw new Error(`Claude API error: ${response.status} ${response.statusText}`);
        }

        return await response.json();
    }

    /**
     * Parse OpenAI API response
     */
    private parseOpenAIResponse(response: any, request: CodeAnalysisRequest): CodeAnalysisResult {
        try {
            const content = response.choices[0]?.message?.content;
            if (!content) {
                throw new Error('Invalid response format from OpenAI');
            }

            // Extract JSON from response
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('No JSON found in OpenAI response');
            }

            const parsed = JSON.parse(jsonMatch[0]);
            return this.validateAndEnhanceSuggestions(parsed, request);
        } catch (error) {
            throw new Error(`Failed to parse OpenAI response: ${error}`);
        }
    }

    /**
     * Parse Claude API response
     */
    private parseClaudeResponse(response: any, request: CodeAnalysisRequest): CodeAnalysisResult {
        try {
            const content = response.content[0]?.text;
            if (!content) {
                throw new Error('Invalid response format from Claude');
            }

            // Extract JSON from response
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('No JSON found in Claude response');
            }

            const parsed = JSON.parse(jsonMatch[0]);
            return this.validateAndEnhanceSuggestions(parsed, request);
        } catch (error) {
            throw new Error(`Failed to parse Claude response: ${error}`);
        }
    }

    /**
     * Validate and enhance suggestions
     */
    private validateAndEnhanceSuggestions(parsed: any, request: CodeAnalysisRequest): CodeAnalysisResult {
        if (!parsed.suggestions || !Array.isArray(parsed.suggestions)) {
            throw new Error('Invalid suggestions format in AI response');
        }

        const suggestions: CodeSuggestion[] = parsed.suggestions.map((s: any, index: number) => ({
            id: s.id || `suggestion_${index}`,
            type: this.validateType(s.type),
            title: s.title || 'Code Improvement',
            description: s.description || 'No description provided',
            code: s.code || '',
            explanation: s.explanation || 'No explanation provided',
            confidence: Math.max(0, Math.min(1, s.confidence || 0.8)),
            impact: this.validateImpact(s.impact),
            category: s.category || 'General',
            tags: Array.isArray(s.tags) ? s.tags : [],
            priority: Math.max(1, Math.min(10, s.priority || 5))
        }));

        // Sort by priority and confidence
        suggestions.sort((a, b) => {
            const priorityDiff = b.priority - a.priority;
            if (priorityDiff !== 0) return priorityDiff;
            return b.confidence - a.confidence;
        });

        return {
            suggestions,
            summary: this.calculateSummary(suggestions),
            metadata: {
                analysisTime: 0,
                modelVersion: this.config.model,
                confidence: 0
            }
        };
    }

    /**
     * Perform rule-based analysis as fallback
     */
    private performRuleBasedAnalysis(request: CodeAnalysisRequest): CodeAnalysisResult {
        const suggestions: CodeSuggestion[] = [];
        
        // Basic code quality checks
        if (request.code.length > 1000) {
            suggestions.push({
                id: 'rule_length',
                type: 'style',
                title: 'Code Length Optimization',
                description: 'Consider breaking down long functions or classes',
                code: request.code,
                explanation: 'Long code blocks can be hard to maintain and understand',
                confidence: 0.8,
                impact: 'medium',
                category: 'Maintainability',
                tags: ['length', 'maintainability'],
                priority: 6
            });
        }

        // Add more rule-based suggestions based on language and patterns
        if (request.language === 'python') {
            if (request.code.includes('import *')) {
                suggestions.push({
                    id: 'rule_import_star',
                    type: 'best_practice',
                    title: 'Avoid Wildcard Imports',
                    description: 'Use specific imports instead of wildcard imports',
                    code: request.code.replace(/from \w+ import \*/g, 'from module import specific_function'),
                    explanation: 'Wildcard imports can cause namespace pollution and make dependencies unclear',
                    confidence: 0.9,
                    impact: 'medium',
                    category: 'Best Practices',
                    tags: ['imports', 'python', 'best-practices'],
                    priority: 7
                });
            }
        }

        return {
            suggestions,
            summary: this.calculateSummary(suggestions),
            metadata: {
                analysisTime: 0,
                modelVersion: 'rule-based',
                confidence: 0.7
            }
        };
    }

    /**
     * Calculate summary statistics
     */
    private calculateSummary(suggestions: CodeSuggestion[]): CodeAnalysisResult['summary'] {
        const criticalIssues = suggestions.filter(s => s.impact === 'high' && s.confidence > 0.8).length;
        const optimizationOpportunities = suggestions.filter(s => s.type === 'optimization').length;
        const securityConcerns = suggestions.filter(s => s.type === 'security').length;
        
        const overallScore = Math.max(0, 100 - (suggestions.length * 5) - (criticalIssues * 20));

        return {
            totalSuggestions: suggestions.length,
            criticalIssues,
            optimizationOpportunities,
            securityConcerns,
            overallScore
        };
    }

    /**
     * Calculate overall confidence score
     */
    private calculateConfidence(suggestions: CodeSuggestion[]): number {
        if (suggestions.length === 0) return 0;
        
        const totalConfidence = suggestions.reduce((sum, s) => sum + s.confidence, 0);
        return totalConfidence / suggestions.length;
    }

    /**
     * Validate suggestion type
     */
    private validateType(type: string): CodeSuggestion['type'] {
        const validTypes: CodeSuggestion['type'][] = ['improvement', 'optimization', 'security', 'style', 'best_practice'];
        return validTypes.includes(type as any) ? type as any : 'improvement';
    }

    /**
     * Validate impact level
     */
    private validateImpact(impact: string): CodeSuggestion['impact'] {
        const validImpacts: CodeSuggestion['impact'][] = ['low', 'medium', 'high'];
        return validImpacts.includes(impact as any) ? impact as any : 'medium';
    }

    /**
     * Generate cache key for request
     */
    private generateCacheKey(request: CodeAnalysisRequest): string {
        const hash = require('crypto').createHash('md5');
        hash.update(JSON.stringify(request));
        return hash.digest('hex');
    }

    /**
     * Check rate limits
     */
    private checkRateLimit(): boolean {
        const now = Date.now();
        
        // Reset counters if needed
        if (now - this.requestCount.lastReset > 60000) { // 1 minute
            this.requestCount.minute = 0;
            this.requestCount.lastReset = now;
        }
        
        if (now - this.requestCount.lastReset > 3600000) { // 1 hour
            this.requestCount.hour = 0;
        }

        // Check limits
        if (this.requestCount.minute >= this.config.rateLimit.requestsPerMinute) {
            return false;
        }
        
        if (this.requestCount.hour >= this.config.rateLimit.requestsPerHour) {
            return false;
        }

        // Increment counters
        this.requestCount.minute++;
        this.requestCount.hour++;
        
        return true;
    }

    /**
     * Get current configuration
     */
    public getConfig(): AIConfig {
        return { ...this.config };
    }

    /**
     * Update configuration
     */
    public updateConfig(newConfig: Partial<AIConfig>): void {
        this.config = { ...this.config, ...newConfig };
        
        // Save to VS Code settings
        const config = vscode.workspace.getConfiguration('codegiene.ai');
        Object.entries(newConfig).forEach(([key, value]) => {
            if (value !== undefined) {
                config.update(key, value, vscode.ConfigurationTarget.Workspace);
            }
        });
    }

    /**
     * Clear cache
     */
    public clearCache(): void {
        this.cache.clear();
    }

    /**
     * Get cache statistics
     */
    public getCacheStats(): { size: number; hitRate: number } {
        return {
            size: this.cache.size,
            hitRate: 0 // TODO: Implement hit rate tracking
        };
    }

    /**
     * Dispose of the service
     */
    public dispose(): void {
        this.cache.clear();
        AIService.instance = undefined as any;
    }
}
