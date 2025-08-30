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
exports.AICodeGenerationService = void 0;
const vscode = __importStar(require("vscode"));
const aiService_1 = require("./aiService");
const performanceMonitor_1 = require("../utils/performanceMonitor");
class AICodeGenerationService {
    constructor() {
        this.aiService = aiService_1.AIService.getInstance();
        this.performanceMonitor = performanceMonitor_1.PerformanceMonitor.getInstance();
        this.loadConfig();
        this.initializeTemplates();
        this.initializeRefactoringPatterns();
    }
    static getInstance() {
        if (!AICodeGenerationService.instance) {
            AICodeGenerationService.instance = new AICodeGenerationService();
        }
        return AICodeGenerationService.instance;
    }
    /**
     * Load configuration from VS Code settings
     */
    loadConfig() {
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
     * Initialize code templates for common patterns
     */
    initializeTemplates() {
        this.codeTemplates = new Map();
        // Python templates
        this.codeTemplates.set('python', [
            'class_template',
            'function_template',
            'async_function_template',
            'decorator_template',
            'context_manager_template',
            'dataclass_template',
            'enum_template',
            'test_template'
        ]);
        // JavaScript/TypeScript templates
        this.codeTemplates.set('javascript', [
            'class_template',
            'function_template',
            'async_function_template',
            'module_template',
            'test_template',
            'react_component_template'
        ]);
        this.codeTemplates.set('typescript', [
            'interface_template',
            'class_template',
            'function_template',
            'async_function_template',
            'module_template',
            'test_template',
            'react_component_template'
        ]);
        // Java templates
        this.codeTemplates.set('java', [
            'class_template',
            'interface_template',
            'method_template',
            'constructor_template',
            'test_template',
            'builder_template'
        ]);
    }
    /**
     * Initialize refactoring patterns
     */
    initializeRefactoringPatterns() {
        this.refactoringPatterns = new Map();
        // Common refactoring patterns
        this.refactoringPatterns.set('extract_method', [
            'identify_cohesive_code',
            'extract_to_private_method',
            'update_calls',
            'add_documentation'
        ]);
        this.refactoringPatterns.set('extract_class', [
            'identify_responsibilities',
            'create_new_class',
            'move_methods',
            'update_references'
        ]);
        this.refactoringPatterns.set('simplify', [
            'remove_complexity',
            'use_clear_names',
            'eliminate_nesting',
            'apply_single_responsibility'
        ]);
        this.refactoringPatterns.set('optimize', [
            'identify_bottlenecks',
            'apply_algorithms',
            'reduce_complexity',
            'optimize_data_structures'
        ]);
    }
    /**
     * Generate code based on a prompt
     */
    async generateCode(request) {
        return this.performanceMonitor.measurePerformance('ai_code_generation', async () => {
            if (!this.config.enabled) {
                throw new Error('Code generation is disabled');
            }
            const prompt = this.buildGenerationPrompt(request);
            const result = await this.aiService.analyzeCode({
                code: prompt,
                language: request.language,
                context: {
                    filePath: request.context?.filePath,
                    projectType: request.context?.projectType,
                    existingIssues: [],
                    userPreferences: {
                        style: request.context?.codingStyle || this.config.preferredStyle,
                        complexity: request.context?.complexity || this.config.complexityPreference,
                        performance: request.context?.performance || this.config.performancePreference
                    }
                }
            });
            return this.parseGeneratedCode(result, request);
        });
    }
    /**
     * Refactor existing code
     */
    async refactorCode(request) {
        return this.performanceMonitor.measurePerformance('ai_code_refactoring', async () => {
            if (!this.config.enabled) {
                throw new Error('Code refactoring is disabled');
            }
            const prompt = this.buildRefactoringPrompt(request);
            const result = await this.aiService.analyzeCode({
                code: prompt,
                language: request.language,
                context: {
                    filePath: request.context?.filePath,
                    projectType: request.context?.projectType,
                    existingIssues: [],
                    userPreferences: {
                        preserveBehavior: request.context?.preserveBehavior || true,
                        targetPattern: request.context?.targetPattern
                    }
                }
            });
            return this.parseRefactoredCode(result, request);
        });
    }
    /**
     * Generate code completions
     */
    async generateCompletions(request) {
        return this.performanceMonitor.measurePerformance('ai_code_completion', async () => {
            if (!this.config.enabled) {
                throw new Error('Code completion is disabled');
            }
            const prompt = this.buildCompletionPrompt(request);
            const result = await this.aiService.analyzeCode({
                code: prompt,
                language: request.language,
                context: {
                    filePath: request.context?.filePath,
                    projectType: request.context?.projectType,
                    existingIssues: [],
                    userPreferences: {
                        userIntent: request.context?.userIntent
                    }
                }
            });
            return this.parseCodeCompletions(result, request);
        });
    }
    /**
     * Build prompt for code generation
     */
    buildGenerationPrompt(request) {
        const context = request.context || {};
        const style = context.codingStyle || this.config.preferredStyle;
        const complexity = context.complexity || this.config.complexityPreference;
        const performance = context.performance || this.config.performancePreference;
        let prompt = `Generate ${request.language} code for the following request:

Request: ${request.prompt}

Requirements:
- Language: ${request.language}
- Style: ${style}
- Complexity: ${complexity}
- Performance: ${performance}`;
        if (context.targetFramework) {
            prompt += `\n- Framework: ${context.targetFramework}`;
        }
        if (context.dependencies && context.dependencies.length > 0) {
            prompt += `\n- Dependencies: ${context.dependencies.join(', ')}`;
        }
        if (this.config.generateTests) {
            prompt += `\n- Include unit tests`;
        }
        if (this.config.generateDocs) {
            prompt += `\n- Include comprehensive documentation`;
        }
        prompt += `\n\nPlease provide the code in the following JSON format:
{
  "code": "Generated code here",
  "explanation": "Explanation of the approach and design decisions",
  "confidence": 0.95,
  "metadata": {
    "framework": "Framework used if applicable",
    "complexity": "simple|moderate|complex",
    "estimatedLines": 50,
    "estimatedTime": 30,
    "tags": ["tag1", "tag2"]
  }
}

Focus on:
1. Clean, readable code following ${request.language} best practices
2. Proper error handling and edge cases
3. Performance considerations for ${performance} preference
4. Maintainable and extensible design
5. Comprehensive documentation if requested`;
        return prompt;
    }
    /**
     * Build prompt for code refactoring
     */
    buildRefactoringPrompt(request) {
        const context = request.context || {};
        const refactoringType = request.refactoringType;
        let prompt = `Refactor the following ${request.language} code using the ${refactoringType} approach:

Original Code:
\`\`\`${request.language}
${request.code}
\`\`\`

Refactoring Type: ${refactoringType}`;
        if (refactoringType === 'custom' && request.customPrompt) {
            prompt += `\nCustom Requirements: ${request.customPrompt}`;
        }
        if (context.targetPattern) {
            prompt += `\nTarget Pattern: ${context.targetPattern}`;
        }
        if (context.preserveBehavior !== undefined) {
            prompt += `\nPreserve Behavior: ${context.preserveBehavior}`;
        }
        prompt += `\n\nPlease provide the refactored code in the following JSON format:
{
  "refactoredCode": "Refactored code here",
  "explanation": "Explanation of the refactoring changes",
  "confidence": 0.95,
  "changes": {
    "type": "${refactoringType}",
    "description": "What was changed and why",
    "impact": "low|medium|high",
    "risk": "low|medium|high"
  },
  "beforeAfter": {
    "linesBefore": 25,
    "linesAfter": 30,
    "complexityBefore": 8,
    "complexityAfter": 5
  }
}

Focus on:
1. Improving code quality and maintainability
2. Reducing complexity where appropriate
3. Following ${request.language} best practices
4. Maintaining or improving performance
5. Clear documentation of changes`;
        return prompt;
    }
    /**
     * Build prompt for code completion
     */
    buildCompletionPrompt(request) {
        const context = request.context || {};
        const codeBefore = request.code.substring(0, request.cursorPosition);
        const codeAfter = request.code.substring(request.cursorPosition);
        let prompt = `Complete the following ${request.language} code at the cursor position:

Code before cursor:
\`\`\`${request.language}
${codeBefore}
\`\`\`

Code after cursor:
\`\`\`${request.language}
${codeAfter}
\`\`\`

Cursor position: ${request.cursorPosition}`;
        if (context.userIntent) {
            prompt += `\nUser Intent: ${context.userIntent}`;
        }
        if (context.recentCode && context.recentCode.length > 0) {
            prompt += `\nRecent Code Context:\n${context.recentCode.join('\n')}`;
        }
        prompt += `\n\nPlease provide code completions in the following JSON format:
{
  "completions": ["completion1", "completion2", "completion3"],
  "explanation": "Explanation of the completions",
  "confidence": 0.95,
  "context": "What the code is trying to achieve",
  "nextToken": "Most likely next token",
  "suggestions": ["suggestion1", "suggestion2"]
}

Focus on:
1. Contextually appropriate completions
2. Following ${request.language} syntax and patterns
3. Completing the user's intent
4. Providing multiple reasonable alternatives
5. Explaining the reasoning behind suggestions`;
        return prompt;
    }
    /**
     * Parse generated code from AI response
     */
    parseGeneratedCode(result, request) {
        const generatedCodes = [];
        try {
            // Extract code from AI suggestions
            result.suggestions.forEach((suggestion, index) => {
                if (suggestion.code) {
                    const generatedCode = {
                        id: `generated_${index}`,
                        code: suggestion.code,
                        explanation: suggestion.explanation || 'No explanation provided',
                        confidence: suggestion.confidence || 0.8,
                        alternatives: [],
                        metadata: {
                            language: request.language,
                            framework: suggestion.framework || undefined,
                            complexity: this.determineComplexity(suggestion.code),
                            estimatedLines: this.estimateLines(suggestion.code),
                            estimatedTime: this.estimateTime(suggestion.code, request.context?.complexity),
                            tags: suggestion.tags || []
                        }
                    };
                    generatedCodes.push(generatedCode);
                }
            });
            // Generate alternatives if requested
            if (this.config.maxAlternatives > 1 && generatedCodes.length > 0) {
                const baseCode = generatedCodes[0];
                for (let i = 1; i < this.config.maxAlternatives; i++) {
                    const alternative = this.generateAlternative(baseCode, i);
                    if (alternative) {
                        generatedCodes.push(alternative);
                    }
                }
            }
        }
        catch (error) {
            console.error('Failed to parse generated code:', error);
        }
        return generatedCodes;
    }
    /**
     * Parse refactored code from AI response
     */
    parseRefactoredCode(result, request) {
        const refactoredCodes = [];
        try {
            result.suggestions.forEach((suggestion, index) => {
                if (suggestion.code) {
                    const refactoredCode = {
                        id: `refactored_${index}`,
                        originalCode: request.code,
                        refactoredCode: suggestion.code,
                        explanation: suggestion.explanation || 'No explanation provided',
                        confidence: suggestion.confidence || 0.8,
                        changes: {
                            type: request.refactoringType,
                            description: suggestion.description || 'Code refactoring applied',
                            impact: suggestion.impact || 'medium',
                            risk: suggestion.risk || 'low'
                        },
                        beforeAfter: {
                            linesBefore: this.estimateLines(request.code),
                            linesAfter: this.estimateLines(suggestion.code),
                            complexityBefore: this.calculateComplexity(request.code),
                            complexityAfter: this.calculateComplexity(suggestion.code)
                        }
                    };
                    refactoredCodes.push(refactoredCode);
                }
            });
        }
        catch (error) {
            console.error('Failed to parse refactored code:', error);
        }
        return refactoredCodes;
    }
    /**
     * Parse code completions from AI response
     */
    parseCodeCompletions(result, request) {
        const completions = [];
        try {
            result.suggestions.forEach((suggestion, index) => {
                if (suggestion.code) {
                    const completion = {
                        id: `completion_${index}`,
                        completions: [suggestion.code],
                        explanation: suggestion.explanation || 'No explanation provided',
                        confidence: suggestion.confidence || 0.8,
                        context: suggestion.context || 'Code completion',
                        nextToken: suggestion.nextToken || '',
                        suggestions: suggestion.suggestions || []
                    };
                    completions.push(completion);
                }
            });
        }
        catch (error) {
            console.error('Failed to parse code completions:', error);
        }
        return completions;
    }
    /**
     * Generate alternative version of code
     */
    generateAlternative(baseCode, variant) {
        try {
            // Simple variations for demonstration
            const variations = [
                { style: 'functional', complexity: 'simple' },
                { style: 'oop', complexity: 'moderate' },
                { style: 'procedural', complexity: 'complex' }
            ];
            if (variant <= variations.length) {
                const variation = variations[variant - 1];
                return {
                    ...baseCode,
                    id: `${baseCode.id}_alt_${variant}`,
                    explanation: `${baseCode.explanation} (Alternative ${variant}: ${variation.style} style, ${variation.complexity} complexity)`,
                    confidence: baseCode.confidence * 0.9,
                    metadata: {
                        ...baseCode.metadata,
                        complexity: variation.complexity
                    }
                };
            }
        }
        catch (error) {
            console.error('Failed to generate alternative:', error);
        }
        return null;
    }
    /**
     * Determine code complexity
     */
    determineComplexity(code) {
        const lines = code.split('\n').length;
        const hasClasses = code.includes('class ');
        const hasFunctions = code.includes('def ') || code.includes('function ') || code.includes('public ');
        const hasLoops = code.includes('for ') || code.includes('while ');
        const hasConditionals = code.includes('if ') || code.includes('switch ');
        if (lines < 20 && !hasClasses && !hasLoops)
            return 'simple';
        if (lines < 50 && !hasClasses)
            return 'moderate';
        return 'complex';
    }
    /**
     * Estimate number of lines
     */
    estimateLines(code) {
        return code.split('\n').length;
    }
    /**
     * Estimate development time
     */
    estimateTime(code, complexity) {
        const lines = this.estimateLines(code);
        const baseTime = lines * 0.5; // 30 seconds per line base
        switch (complexity) {
            case 'simple': return Math.round(baseTime * 0.7);
            case 'complex': return Math.round(baseTime * 1.5);
            default: return Math.round(baseTime);
        }
    }
    /**
     * Calculate code complexity score
     */
    calculateComplexity(code) {
        let score = 0;
        // Basic complexity factors
        score += code.split('\n').length * 0.1;
        score += (code.match(/if|else|switch/g) || []).length * 0.5;
        score += (code.match(/for|while|do/g) || []).length * 1.0;
        score += (code.match(/try|catch|finally/g) || []).length * 0.8;
        score += (code.match(/class|interface/g) || []).length * 2.0;
        score += (code.match(/function|def|method/g) || []).length * 1.5;
        return Math.round(score * 10) / 10;
    }
    /**
     * Get available code templates
     */
    getAvailableTemplates(language) {
        return this.codeTemplates.get(language) || [];
    }
    /**
     * Get available refactoring patterns
     */
    getAvailableRefactoringPatterns() {
        return Array.from(this.refactoringPatterns.keys());
    }
    /**
     * Update configuration
     */
    updateConfig(newConfig) {
        this.config = { ...this.config, ...newConfig };
    }
    /**
     * Get current configuration
     */
    getConfig() {
        return { ...this.config };
    }
    /**
     * Dispose of the service
     */
    dispose() {
        AICodeGenerationService.instance = undefined;
    }
}
exports.AICodeGenerationService = AICodeGenerationService;
//# sourceMappingURL=aiCodeGenerationService.js.map