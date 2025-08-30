import * as vscode from 'vscode';
import { AIService } from './aiService';
import { PerformanceMonitor } from '../utils/performanceMonitor';

export interface CodeGenerationRequest {
    prompt: string;
    language: string;
    context?: {
        filePath?: string;
        projectType?: string;
        existingCode?: string;
        imports?: string[];
        dependencies?: string[];
        targetFramework?: string;
        codingStyle?: 'functional' | 'oop' | 'procedural' | 'reactive';
        complexity?: 'simple' | 'moderate' | 'complex';
        performance?: 'optimized' | 'balanced' | 'readable';
    };
}

export interface CodeRefactoringRequest {
    code: string;
    language: string;
    refactoringType: 'extract_method' | 'extract_class' | 'simplify' | 'optimize' | 'modernize' | 'custom';
    customPrompt?: string;
    context?: {
        filePath?: string;
        projectType?: string;
        targetPattern?: string;
        preserveBehavior?: boolean;
    };
}

export interface CodeCompletionRequest {
    code: string;
    language: string;
    cursorPosition: number;
    context?: {
        filePath?: string;
        projectType?: string;
        imports?: string[];
        recentCode?: string[];
        userIntent?: string;
    };
}

export interface GeneratedCode {
    id: string;
    code: string;
    explanation: string;
    confidence: number;
    alternatives?: string[];
    metadata: {
        language: string;
        framework?: string;
        complexity: 'simple' | 'moderate' | 'complex';
        estimatedLines: number;
        estimatedTime: number; // in minutes
        tags: string[];
    };
}

export interface RefactoredCode {
    id: string;
    originalCode: string;
    refactoredCode: string;
    explanation: string;
    confidence: number;
    changes: {
        type: 'extraction' | 'simplification' | 'optimization' | 'modernization' | 'custom';
        description: string;
        impact: 'low' | 'medium' | 'high';
        risk: 'low' | 'medium' | 'high';
    };
    beforeAfter: {
        linesBefore: number;
        linesAfter: number;
        complexityBefore: number;
        complexityAfter: number;
    };
}

export interface CodeCompletion {
    id: string;
    completions: string[];
    explanation: string;
    confidence: number;
    context: string;
    nextToken?: string;
    suggestions: string[];
}

export interface CodeGenerationConfig {
    enabled: boolean;
    maxAlternatives: number;
    includeExplanations: boolean;
    generateTests: boolean;
    generateDocs: boolean;
    preferredStyle: 'functional' | 'oop' | 'procedural' | 'reactive';
    complexityPreference: 'simple' | 'moderate' | 'complex';
    performancePreference: 'optimized' | 'balanced' | 'readable';
}

export class AICodeGenerationService {
    private static instance: AICodeGenerationService;
    private aiService: AIService;
    private performanceMonitor: PerformanceMonitor;
    private config: CodeGenerationConfig;
    private codeTemplates: Map<string, string[]>;
    private refactoringPatterns: Map<string, string[]>;

    private constructor() {
        this.aiService = AIService.getInstance();
        this.performanceMonitor = PerformanceMonitor.getInstance();
        this.loadConfig();
        this.initializeTemplates();
        this.initializeRefactoringPatterns();
    }

    public static getInstance(): AICodeGenerationService {
        if (!AICodeGenerationService.instance) {
            AICodeGenerationService.instance = new AICodeGenerationService();
        }
        return AICodeGenerationService.instance;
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
     * Initialize code templates for common patterns
     */
    private initializeTemplates(): void {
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
    private initializeRefactoringPatterns(): void {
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
    public async generateCode(request: CodeGenerationRequest): Promise<GeneratedCode[]> {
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
    public async refactorCode(request: CodeRefactoringRequest): Promise<RefactoredCode[]> {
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
    public async generateCompletions(request: CodeCompletionRequest): Promise<CodeCompletion[]> {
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
    private buildGenerationPrompt(request: CodeGenerationRequest): string {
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
    private buildRefactoringPrompt(request: CodeRefactoringRequest): string {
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
    private buildCompletionPrompt(request: CodeCompletionRequest): string {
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
    private parseGeneratedCode(result: any, request: CodeGenerationRequest): GeneratedCode[] {
        const generatedCodes: GeneratedCode[] = [];

        try {
            // Extract code from AI suggestions
            result.suggestions.forEach((suggestion: any, index: number) => {
                if (suggestion.code) {
                    const generatedCode: GeneratedCode = {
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

        } catch (error) {
            console.error('Failed to parse generated code:', error);
        }

        return generatedCodes;
    }

    /**
     * Parse refactored code from AI response
     */
    private parseRefactoredCode(result: any, request: CodeRefactoringRequest): RefactoredCode[] {
        const refactoredCodes: RefactoredCode[] = [];

        try {
            result.suggestions.forEach((suggestion: any, index: number) => {
                if (suggestion.code) {
                    const refactoredCode: RefactoredCode = {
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

        } catch (error) {
            console.error('Failed to parse refactored code:', error);
        }

        return refactoredCodes;
    }

    /**
     * Parse code completions from AI response
     */
    private parseCodeCompletions(result: any, request: CodeCompletionRequest): CodeCompletion[] {
        const completions: CodeCompletion[] = [];

        try {
            result.suggestions.forEach((suggestion: any, index: number) => {
                if (suggestion.code) {
                    const completion: CodeCompletion = {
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

        } catch (error) {
            console.error('Failed to parse code completions:', error);
        }

        return completions;
    }

    /**
     * Generate alternative version of code
     */
    private generateAlternative(baseCode: GeneratedCode, variant: number): GeneratedCode | null {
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
                        complexity: variation.complexity as any
                    }
                };
            }
        } catch (error) {
            console.error('Failed to generate alternative:', error);
        }

        return null;
    }

    /**
     * Determine code complexity
     */
    private determineComplexity(code: string): 'simple' | 'moderate' | 'complex' {
        const lines = code.split('\n').length;
        const hasClasses = code.includes('class ');
        const hasFunctions = code.includes('def ') || code.includes('function ') || code.includes('public ');
        const hasLoops = code.includes('for ') || code.includes('while ');
        const hasConditionals = code.includes('if ') || code.includes('switch ');

        if (lines < 20 && !hasClasses && !hasLoops) return 'simple';
        if (lines < 50 && !hasClasses) return 'moderate';
        return 'complex';
    }

    /**
     * Estimate number of lines
     */
    private estimateLines(code: string): number {
        return code.split('\n').length;
    }

    /**
     * Estimate development time
     */
    private estimateTime(code: string, complexity?: string): number {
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
    private calculateComplexity(code: string): number {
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
    public getAvailableTemplates(language: string): string[] {
        return this.codeTemplates.get(language) || [];
    }

    /**
     * Get available refactoring patterns
     */
    public getAvailableRefactoringPatterns(): string[] {
        return Array.from(this.refactoringPatterns.keys());
    }

    /**
     * Update configuration
     */
    public updateConfig(newConfig: Partial<CodeGenerationConfig>): void {
        this.config = { ...this.config, ...newConfig };
    }

    /**
     * Get current configuration
     */
    public getConfig(): CodeGenerationConfig {
        return { ...this.config };
    }

    /**
     * Dispose of the service
     */
    public dispose(): void {
        AICodeGenerationService.instance = undefined as any;
    }
}
