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
exports.AIRefactoringService = void 0;
const vscode = __importStar(require("vscode"));
const aiService_1 = require("./aiService");
const performanceMonitor_1 = require("../utils/performanceMonitor");
class AIRefactoringService {
    constructor() {
        this.aiService = aiService_1.AIService.getInstance();
        this.performanceMonitor = performanceMonitor_1.PerformanceMonitor.getInstance();
        this.config = this.loadConfig();
    }
    static getInstance() {
        if (!AIRefactoringService.instance) {
            AIRefactoringService.instance = new AIRefactoringService();
        }
        return AIRefactoringService.instance;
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
    async suggestRefactoring(request) {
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
            const result = {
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
        }
        catch (error) {
            this.performanceMonitor.recordMetric('refactoring_suggestion_generation', {
                duration: Date.now() - startTime,
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error'
            });
            throw error;
        }
    }
    async generateRefactoringSuggestions(request) {
        try {
            const aiResult = await this.aiService.analyzeCode({
                code: request.code,
                language: request.language,
                context: {
                    ...request.context
                }
            });
            return this.parseRefactoringSuggestions(aiResult, request);
        }
        catch (error) {
            return this.generateRuleBasedSuggestions(request);
        }
    }
    parseRefactoringSuggestions(aiResult, request) {
        const suggestions = [];
        try {
            if (aiResult.suggestions && Array.isArray(aiResult.suggestions)) {
                for (const suggestion of aiResult.suggestions) {
                    const parsed = this.parseSingleSuggestion(suggestion, request);
                    if (parsed) {
                        suggestions.push(parsed);
                    }
                }
            }
        }
        catch (error) {
            console.warn('Failed to parse AI refactoring suggestions:', error);
        }
        return suggestions;
    }
    parseSingleSuggestion(suggestion, request) {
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
        }
        catch (error) {
            console.warn('Failed to parse single refactoring suggestion:', error);
            return null;
        }
    }
    generateRuleBasedSuggestions(request) {
        const suggestions = [];
        const { code, language, refactoringType } = request;
        if (refactoringType === 'extract_method' && this.shouldExtractMethod(code, language)) {
            suggestions.push(this.createExtractMethodSuggestion(code, language));
        }
        if (refactoringType === 'improve_naming' && this.hasPoorNaming(code, language)) {
            suggestions.push(this.createImproveNamingSuggestion(code, language));
        }
        return suggestions;
    }
    shouldExtractMethod(code, language) {
        const lines = code.split('\n').filter(line => line.trim().length > 0);
        return lines.length > 15;
    }
    hasPoorNaming(code, language) {
        const poorNames = /\b[a-z]\b/g;
        const unclearNames = /\b(temp|var|data|stuff|thing)\b/gi;
        return poorNames.test(code) || unclearNames.test(code);
    }
    createExtractMethodSuggestion(code, language) {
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
    createImproveNamingSuggestion(code, language) {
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
    generateExtractMethodExample(code, language) {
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
    generateImproveNamingExample(code, language) {
        return code
            .replace(/\b(a|b|c|d|e|f|g|h|i|j|k|l|m|n|o|p|q|r|s|t|u|v|w|x|y|z)\b/g, (match) => {
            const betterNames = {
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
            const betterNames = {
                'temp': 'temporary', 'var': 'variable', 'data': 'userData',
                'stuff': 'items', 'thing': 'item'
            };
            return betterNames[match.toLowerCase()] || match;
        });
    }
    filterSuggestions(suggestions) {
        return suggestions
            .filter(suggestion => suggestion.confidence >= this.config.confidenceThreshold)
            .sort((a, b) => b.priority - a.priority)
            .slice(0, this.config.maxSuggestions);
    }
    calculateSummary(suggestions) {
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
    calculateOverallImpact(suggestions) {
        const impactScores = { low: 1, medium: 2, high: 3 };
        const totalScore = suggestions.reduce((total, s) => total + impactScores[s.impact], 0);
        const averageScore = totalScore / suggestions.length;
        if (averageScore >= 2.5)
            return 'high';
        if (averageScore >= 1.5)
            return 'medium';
        return 'low';
    }
    calculateAnalysis(suggestions, beforeMetrics) {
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
            quality: total.quality + s.afterMetrics.quality || 0,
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
    generateMetadata(request, metrics) {
        return {
            language: request.language,
            fileSize: request.code.length,
            complexity: metrics.complexity || 0,
            refactoringOpportunities: this.countRefactoringOpportunities(request.code, request.language)
        };
    }
    countRefactoringOpportunities(code, language) {
        let opportunities = 0;
        if (this.shouldExtractMethod(code, language))
            opportunities++;
        if (this.hasPoorNaming(code, language))
            opportunities++;
        return opportunities;
    }
    analyzeCodeMetrics(code, language) {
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
    calculateComplexity(code, language) {
        let complexity = 1;
        const controlFlow = /(if|else|for|while|switch|case|catch|finally)/g;
        const matches = code.match(controlFlow);
        if (matches)
            complexity += matches.length;
        const nestedLevels = (code.match(/\{/g) || []).length;
        complexity += nestedLevels * 0.5;
        const operators = /(&&|\|\||[+\-*/=<>!]=?)/g;
        const operatorMatches = code.match(operators);
        if (operatorMatches)
            complexity += operatorMatches.length * 0.1;
        return Math.round(complexity * 10) / 10;
    }
    getAvailableRefactoringTypes(language) {
        return [
            'extract_method', 'extract_class', 'extract_variable', 'inline_method',
            'inline_class', 'rename', 'move_method', 'move_class', 'split_class',
            'merge_classes', 'simplify_conditional', 'remove_duplication',
            'improve_naming', 'optimize_performance', 'improve_readability'
        ];
    }
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
        const workspaceConfig = vscode.workspace.getConfiguration('codegiene.refactoring');
        for (const [key, value] of Object.entries(newConfig)) {
            workspaceConfig.update(key, value, vscode.ConfigurationTarget.Workspace);
        }
    }
    getConfig() {
        return { ...this.config };
    }
    dispose() {
        // Cleanup resources if needed
    }
}
exports.AIRefactoringService = AIRefactoringService;
//# sourceMappingURL=aiRefactoringService.js.map