import * as vscode from 'vscode';
import { AIService } from './aiService';
import { PerformanceMonitor } from '../utils/performanceMonitor';

export interface RefactoringRequest {
    code: string;
    language: string;
    refactoringType: 'extract_method' | 'extract_class' | 'extract_variable' | 'inline_method' | 'inline_class' | 'rename' | 'move_method' | 'move_class' | 'split_class' | 'merge_classes' | 'simplify_conditional' | 'remove_duplication' | 'improve_naming' | 'optimize_performance' | 'improve_readability';
    context?: {
        targetAudience?: 'beginner' | 'intermediate' | 'expert';
        refactoringStyle?: 'conservative' | 'moderate' | 'aggressive';
        includeTests?: boolean;
        includeDocumentation?: boolean;
        preserveBehavior?: boolean;
        performanceFocus?: boolean;
        readabilityFocus?: boolean;
        maintainabilityFocus?: boolean;
        projectType?: string;
        framework?: string;
        conventions?: string[];
    };
}

export interface RefactoringSuggestion {
    id: string;
    type: RefactoringRequest['refactoringType'];
    title: string;
    description: string;
    explanation: string;
    originalCode: string;
    refactoredCode: string;
    confidence: number;
    impact: 'low' | 'medium' | 'high';
    priority: number;
    estimatedEffort: 'low' | 'medium' | 'high';
    risk: 'low' | 'medium' | 'high';
    benefits: string[];
    tradeoffs: string[];
    beforeMetrics: {
        lines: number;
        complexity: number;
        maintainability: number;
        readability: number;
    };
    afterMetrics: {
        lines: number;
        complexity: number;
        maintainability: number;
        readability: number;
    };
    tags: string[];
    metadata: {
        language: string;
        framework?: string;
        patterns: string[];
        antiPatterns: string[];
        bestPractices: string[];
    };
}

export interface RefactoringResult {
    suggestions: RefactoringSuggestion[];
    summary: {
        totalSuggestions: number;
        highPriorityCount: number;
        mediumPriorityCount: number;
        lowPriorityCount: number;
        estimatedTimeSavings: number;
        overallImpact: 'low' | 'medium' | 'high';
        confidence: number;
    };
    analysis: {
        codeQuality: number;
        maintainability: number;
        readability: number;
        performance: number;
        security: number;
    };
    metadata: {
        language: string;
        fileSize: number;
        complexity: number;
        refactoringOpportunities: number;
    };
}

export interface RefactoringConfig {
    enabled: boolean;
    defaultStyle: 'conservative' | 'moderate' | 'aggressive';
    defaultAudience: 'beginner' | 'intermediate' | 'expert';
    includeTests: boolean;
    includeDocumentation: boolean;
    preserveBehavior: boolean;
    performanceFocus: boolean;
    readabilityFocus: boolean;
    maintainabilityFocus: boolean;
    maxSuggestions: number;
    confidenceThreshold: number;
    riskTolerance: 'low' | 'medium' | 'high';
    autoApplyLowRisk: boolean;
    preferredPatterns: string[];
    avoidedPatterns: string[];
}

export class AIRefactoringService {
    private static instance: AIRefactoringService;
    private aiService: AIService;
    private performanceMonitor: PerformanceMonitor;
    private config: RefactoringConfig;

    private constructor() {
        this.aiService = AIService.getInstance();
        this.performanceMonitor = PerformanceMonitor.getInstance();
        this.config = this.loadConfig();
    }

    public static getInstance(): AIRefactoringService {
        if (!AIRefactoringService.instance) {
            AIRefactoringService.instance = new AIRefactoringService();
        }
        return AIRefactoringService.instance;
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

    public async suggestRefactoring(request: RefactoringRequest): Promise<RefactoringResult> {
        if (!this.config.enabled) {
            throw new Error('AI refactoring service is disabled');
        }

        const startTime = Date.now();
        
        try {
            const beforeMetrics = this.analyzeCodeMetrics(request.code, request.language);
            const suggestions = await this.generateRefactoringSuggestions(request);
            const filteredSuggestions = this.filterSuggestions(suggestions);
            
            const enhancedSuggestions = filteredSuggestions.map(suggestion => ({
                ...suggestion,
                afterMetrics: this.analyzeCodeMetrics(suggestion.refactoredCode, request.language)
            }));

            const summary = this.calculateSummary(enhancedSuggestions);
            const analysis = this.calculateAnalysis(enhancedSuggestions, beforeMetrics);
            const metadata = this.generateMetadata(request, beforeMetrics);

            const result: RefactoringResult = {
                suggestions: enhancedSuggestions,
                summary,
                analysis,
                metadata
            };

            this.performanceMonitor.recordMetric('refactoring_suggestion_generation', {
                duration: Date.now() - startTime,
                success: true,
                metadata: {
                    language: request.language,
                    refactoringType: request.refactoringType,
                    suggestionsCount: enhancedSuggestions.length
                }
            });

            return result;

        } catch (error) {
            this.performanceMonitor.recordMetric('refactoring_suggestion_generation', {
                duration: Date.now() - startTime,
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error'
            });
            throw error;
        }
    }

    private async generateRefactoringSuggestions(request: RefactoringRequest): Promise<RefactoringSuggestion[]> {
        try {
            const aiResult = await this.aiService.analyzeCode({
                code: request.code,
                language: request.language,
                context: {
                    ...request.context
                }
            });

            return this.parseRefactoringSuggestions(aiResult, request);

        } catch (error) {
            return this.generateRuleBasedSuggestions(request);
        }
    }

    private parseRefactoringSuggestions(aiResult: any, request: RefactoringRequest): RefactoringSuggestion[] {
        const suggestions: RefactoringSuggestion[] = [];
        
        try {
            if (aiResult.suggestions && Array.isArray(aiResult.suggestions)) {
                for (const suggestion of aiResult.suggestions) {
                    const parsed = this.parseSingleSuggestion(suggestion, request);
                    if (parsed) {
                        suggestions.push(parsed);
                    }
                }
            }
        } catch (error) {
            console.warn('Failed to parse AI refactoring suggestions:', error);
        }

        return suggestions;
    }

    private parseSingleSuggestion(suggestion: any, request: RefactoringRequest): RefactoringSuggestion | null {
        try {
            return {
                id: suggestion.id || `refactor_${Date.now()}_${Math.random()}`,
                type: request.refactoringType,
                title: suggestion.title || 'Refactoring Suggestion',
                description: suggestion.description || '',
                explanation: suggestion.explanation || '',
                originalCode: suggestion.originalCode || request.code,
                refactoredCode: suggestion.refactoredCode || '',
                confidence: suggestion.confidence || 0.5,
                impact: suggestion.impact || 'medium',
                priority: suggestion.priority || 5,
                estimatedEffort: suggestion.estimatedEffort || 'medium',
                risk: suggestion.risk || 'medium',
                benefits: suggestion.benefits || [],
                tradeoffs: suggestion.tradeoffs || [],
                beforeMetrics: suggestion.beforeMetrics || this.analyzeCodeMetrics(request.code, request.language),
                afterMetrics: suggestion.afterMetrics || this.analyzeCodeMetrics(request.code, request.language),
                tags: suggestion.tags || [],
                metadata: {
                    language: request.language,
                    framework: suggestion.framework,
                    patterns: suggestion.patterns || [],
                    antiPatterns: suggestion.antiPatterns || [],
                    bestPractices: suggestion.bestPractices || []
                }
            };
        } catch (error) {
            console.warn('Failed to parse single refactoring suggestion:', error);
            return null;
        }
    }

    private generateRuleBasedSuggestions(request: RefactoringRequest): RefactoringSuggestion[] {
        const suggestions: RefactoringSuggestion[] = [];
        const { code, language, refactoringType } = request;

        if (refactoringType === 'extract_method' && this.shouldExtractMethod(code, language)) {
            suggestions.push(this.createExtractMethodSuggestion(code, language));
        }

        if (refactoringType === 'improve_naming' && this.hasPoorNaming(code, language)) {
            suggestions.push(this.createImproveNamingSuggestion(code, language));
        }

        return suggestions;
    }

    private shouldExtractMethod(code: string, language: string): boolean {
        const lines = code.split('\n').filter(line => line.trim().length > 0);
        return lines.length > 15;
    }

    private hasPoorNaming(code: string, language: string): boolean {
        const poorNames = /\b[a-z]\b/g;
        const unclearNames = /\b(temp|var|data|stuff|thing)\b/gi;
        return poorNames.test(code) || unclearNames.test(code);
    }

    private createExtractMethodSuggestion(code: string, language: string): RefactoringSuggestion {
        return {
            id: `extract_method_${Date.now()}`,
            type: 'extract_method',
            title: 'Extract Long Method',
            description: 'This method is quite long and could benefit from being broken down into smaller, more focused methods.',
            explanation: 'Long methods are harder to understand, test, and maintain. Consider extracting logical sections into separate methods.',
            originalCode: code,
            refactoredCode: this.generateExtractMethodExample(code, language),
            confidence: 0.8,
            impact: 'high',
            priority: 8,
            estimatedEffort: 'medium',
            risk: 'low',
            benefits: ['Improved readability', 'Better testability', 'Easier maintenance'],
            tradeoffs: ['Slight increase in method calls'],
            beforeMetrics: this.analyzeCodeMetrics(code, language),
            afterMetrics: this.analyzeCodeMetrics(code, language),
            tags: ['extract', 'method', 'readability'],
            metadata: {
                language,
                patterns: ['extract_method'],
                antiPatterns: ['long_methods'],
                bestPractices: ['single_responsibility']
            }
        };
    }

    private createImproveNamingSuggestion(code: string, language: string): RefactoringSuggestion {
        return {
            id: `improve_naming_${Date.now()}`,
            type: 'improve_naming',
            title: 'Improve Variable and Function Names',
            description: 'Some variables and functions have unclear names that could be more descriptive.',
            explanation: 'Clear, descriptive names make code more readable and self-documenting.',
            originalCode: code,
            refactoredCode: this.generateImproveNamingExample(code, language),
            confidence: 0.9,
            impact: 'medium',
            priority: 6,
            estimatedEffort: 'low',
            risk: 'low',
            benefits: ['Better readability', 'Self-documenting code', 'Easier maintenance'],
            tradeoffs: ['Slightly longer names'],
            beforeMetrics: this.analyzeCodeMetrics(code, language),
            afterMetrics: this.analyzeCodeMetrics(code, language),
            tags: ['naming', 'readability', 'maintainability'],
            metadata: {
                language,
                patterns: ['meaningful_names'],
                antiPatterns: ['unclear_names'],
                bestPractices: ['clear_documentation']
            }
        };
    }

    private generateExtractMethodExample(code: string, language: string): string {
        if (language === 'python') {
            return `def process_data(data):
    """Process the input data and return results."""
    validated_data = validate_data(data)
    processed_data = transform_data(validated_data)
    return processed_data

def validate_data(data):
    """Validate the input data."""
    # Validation logic here
    pass

def transform_data(data):
    """Transform the validated data."""
    # Transformation logic here
    pass`;
        }
        
        if (language === 'javascript') {
            return `function processData(data) {
    const validatedData = validateData(data);
    const processedData = transformData(validatedData);
    return processedData;
}

function validateData(data) {
    // Validation logic here
}

function transformData(data) {
    // Transformation logic here
}`;
        }

        return code;
    }

    private generateImproveNamingExample(code: string, language: string): string {
        return code
            .replace(/\b(a|b|c|d|e|f|g|h|i|j|k|l|m|n|o|p|q|r|s|t|u|v|w|x|y|z)\b/g, (match) => {
                const betterNames: { [key: string]: string } = {
                    'a': 'array', 'b': 'buffer', 'c': 'count', 'd': 'data',
                    'e': 'element', 'f': 'flag', 'g': 'group', 'h': 'height',
                    'i': 'index', 'j': 'j', 'k': 'key', 'l': 'length',
                    'm': 'message', 'n': 'number', 'o': 'object', 'p': 'parameter',
                    'q': 'query', 'r': 'result', 's': 'string', 't': 'type',
                    'u': 'user', 'v': 'value', 'w': 'width', 'x': 'x',
                    'y': 'y', 'z': 'z'
                };
                return betterNames[match] || match;
            })
            .replace(/\b(temp|var|data|stuff|thing)\b/gi, (match) => {
                const betterNames: { [key: string]: string } = {
                    'temp': 'temporary', 'var': 'variable', 'data': 'userData',
                    'stuff': 'items', 'thing': 'item'
                };
                return betterNames[match.toLowerCase()] || match;
            });
    }

    private filterSuggestions(suggestions: RefactoringSuggestion[]): RefactoringSuggestion[] {
        return suggestions
            .filter(suggestion => suggestion.confidence >= this.config.confidenceThreshold)
            .sort((a, b) => b.priority - a.priority)
            .slice(0, this.config.maxSuggestions);
    }

    private calculateSummary(suggestions: RefactoringSuggestion[]): RefactoringResult['summary'] {
        const highPriority = suggestions.filter(s => s.priority >= 8).length;
        const mediumPriority = suggestions.filter(s => s.priority >= 5 && s.priority < 8).length;
        const lowPriority = suggestions.filter(s => s.priority < 5).length;

        const estimatedTimeSavings = suggestions.reduce((total, s) => {
            const effortMultiplier = { low: 0.5, medium: 1, high: 2 };
            return total + effortMultiplier[s.estimatedEffort];
        }, 0);

        const overallImpact = this.calculateOverallImpact(suggestions);
        const confidence = suggestions.reduce((total, s) => total + s.confidence, 0) / suggestions.length;

        return {
            totalSuggestions: suggestions.length,
            highPriorityCount: highPriority,
            mediumPriorityCount: mediumPriority,
            lowPriorityCount: lowPriority,
            estimatedTimeSavings,
            overallImpact,
            confidence
        };
    }

    private calculateOverallImpact(suggestions: RefactoringSuggestion[]): 'low' | 'medium' | 'high' {
        const impactScores = { low: 1, medium: 2, high: 3 };
        const totalScore = suggestions.reduce((total, s) => total + impactScores[s.impact], 0);
        const averageScore = totalScore / suggestions.length;

        if (averageScore >= 2.5) return 'high';
        if (averageScore >= 1.5) return 'medium';
        return 'low';
    }

    private calculateAnalysis(suggestions: RefactoringSuggestion[], beforeMetrics: any): RefactoringResult['analysis'] {
        if (suggestions.length === 0) {
            return {
                codeQuality: beforeMetrics.quality || 0,
                maintainability: beforeMetrics.maintainability || 0,
                readability: beforeMetrics.readability || 0,
                performance: beforeMetrics.performance || 0,
                security: beforeMetrics.security || 0
            };
        }

        const afterMetrics = suggestions.reduce((total, s) => ({
            quality: total.quality + (s.afterMetrics as any).quality || 0,
            maintainability: total.maintainability + s.afterMetrics.maintainability,
            readability: total.readability + s.afterMetrics.readability,
            performance: total.performance + 100,
            security: total.security + 100
        }), { quality: 0, maintainability: 0, readability: 0, performance: 0, security: 0 });

        return {
            codeQuality: afterMetrics.quality / suggestions.length,
            maintainability: afterMetrics.maintainability / suggestions.length,
            readability: afterMetrics.readability / suggestions.length,
            performance: 100,
            security: 100
        };
    }

    private generateMetadata(request: RefactoringRequest, metrics: any): RefactoringResult['metadata'] {
        return {
            language: request.language,
            fileSize: request.code.length,
            complexity: metrics.complexity || 0,
            refactoringOpportunities: this.countRefactoringOpportunities(request.code, request.language)
        };
    }

    private countRefactoringOpportunities(code: string, language: string): number {
        let opportunities = 0;
        
        if (this.shouldExtractMethod(code, language)) opportunities++;
        if (this.hasPoorNaming(code, language)) opportunities++;

        return opportunities;
    }

    private analyzeCodeMetrics(code: string, language: string): any {
        const lines = code.split('\n').filter(line => line.trim().length > 0);
        const complexity = this.calculateComplexity(code, language);
        
        return {
            lines: lines.length,
            complexity,
            maintainability: Math.max(0, 100 - complexity * 10),
            readability: Math.max(0, 100 - lines.length * 2),
            quality: Math.max(0, 100 - complexity * 5 - lines.length),
            performance: 100,
            security: 100
        };
    }

    private calculateComplexity(code: string, language: string): number {
        let complexity = 1;
        
        const controlFlow = /(if|else|for|while|switch|case|catch|finally)/g;
        const matches = code.match(controlFlow);
        if (matches) complexity += matches.length;

        const nestedLevels = (code.match(/\{/g) || []).length;
        complexity += nestedLevels * 0.5;

        const operators = /(&&|\|\||[+\-*/=<>!]=?)/g;
        const operatorMatches = code.match(operators);
        if (operatorMatches) complexity += operatorMatches.length * 0.1;

        return Math.round(complexity * 10) / 10;
    }

    public getAvailableRefactoringTypes(language: string): string[] {
        return [
            'extract_method', 'extract_class', 'extract_variable', 'inline_method',
            'inline_class', 'rename', 'move_method', 'move_class', 'split_class',
            'merge_classes', 'simplify_conditional', 'remove_duplication',
            'improve_naming', 'optimize_performance', 'improve_readability'
        ];
    }

    public updateConfig(newConfig: Partial<RefactoringConfig>): void {
        this.config = { ...this.config, ...newConfig };
        
        const workspaceConfig = vscode.workspace.getConfiguration('codegiene.refactoring');
        for (const [key, value] of Object.entries(newConfig)) {
            workspaceConfig.update(key, value, vscode.ConfigurationTarget.Workspace);
        }
    }

    public getConfig(): RefactoringConfig {
        return { ...this.config };
    }

    public dispose(): void {
        // Cleanup resources if needed
    }
}
