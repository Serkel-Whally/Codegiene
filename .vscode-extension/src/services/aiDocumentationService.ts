import * as vscode from 'vscode';
import { AIService } from './aiService';
import { PerformanceMonitor } from '../utils/performanceMonitor';

export interface DocumentationRequest {
    code: string;
    language: string;
    documentationType: 'inline_comments' | 'function_docs' | 'class_docs' | 'api_docs' | 'readme' | 'examples' | 'tutorial';
    context?: {
        filePath?: string;
        projectType?: string;
        targetAudience?: 'beginner' | 'intermediate' | 'expert';
        documentationStyle?: 'minimal' | 'standard' | 'comprehensive';
        includeExamples?: boolean;
        includeDiagrams?: boolean;
        framework?: string;
        conventions?: string[];
    };
}

export interface CommentGenerationRequest {
    code: string;
    language: string;
    commentType: 'inline' | 'block' | 'function' | 'class' | 'module';
    context?: {
        filePath?: string;
        projectType?: string;
        commentStyle?: 'brief' | 'detailed' | 'academic';
        includeParameters?: boolean;
        includeReturns?: boolean;
        includeExamples?: boolean;
        includeWarnings?: boolean;
    };
}

export interface ExampleGenerationRequest {
    code: string;
    language: string;
    exampleType: 'usage' | 'test' | 'integration' | 'migration' | 'tutorial';
    context?: {
        filePath?: string;
        projectType?: string;
        complexity?: 'simple' | 'moderate' | 'complex';
        targetFramework?: string;
        includeSetup?: boolean;
        includeTeardown?: boolean;
        includeErrorHandling?: boolean;
    };
}

export interface GeneratedDocumentation {
    id: string;
    type: 'inline_comments' | 'function_docs' | 'class_docs' | 'api_docs' | 'readme' | 'examples' | 'tutorial';
    content: string;
    explanation: string;
    confidence: number;
    metadata: {
        language: string;
        framework?: string;
        estimatedLines: number;
        complexity: 'simple' | 'moderate' | 'complex';
        targetAudience: 'beginner' | 'intermediate' | 'expert';
        includesExamples: boolean;
        includesDiagrams: boolean;
        tags: string[];
    };
    sections?: {
        overview?: string;
        parameters?: string;
        returns?: string;
        examples?: string;
        notes?: string;
        warnings?: string;
        related?: string;
    };
}

export interface GeneratedComments {
    id: string;
    type: 'inline' | 'block' | 'function' | 'class' | 'module';
    originalCode: string;
    commentedCode: string;
    explanation: string;
    confidence: number;
    metadata: {
        language: string;
        commentStyle: 'brief' | 'detailed' | 'academic';
        includesParameters: boolean;
        includesReturns: boolean;
        includesExamples: boolean;
        includesWarnings: boolean;
        estimatedLines: number;
    };
    comments: {
        type: string;
        content: string;
        lineNumber?: number;
        context?: string;
    }[];
}

export interface GeneratedExamples {
    id: string;
    type: 'usage' | 'test' | 'integration' | 'migration' | 'tutorial';
    originalCode: string;
    examples: string[];
    explanation: string;
    confidence: number;
    metadata: {
        language: string;
        framework?: string;
        complexity: 'simple' | 'moderate' | 'complex';
        includesSetup: boolean;
        includesTeardown: boolean;
        includesErrorHandling: boolean;
        estimatedLines: number;
    };
    sections?: {
        setup?: string;
        mainExample?: string;
        variations?: string[];
        errorHandling?: string;
        teardown?: string;
        notes?: string;
    };
}

export interface DocumentationConfig {
    enabled: boolean;
    defaultStyle: 'minimal' | 'standard' | 'comprehensive';
    defaultAudience: 'beginner' | 'intermediate' | 'expert';
    includeExamples: boolean;
    includeDiagrams: boolean;
    commentStyle: 'brief' | 'detailed' | 'academic';
    autoGenerateOnSave: boolean;
    preferredFrameworks: string[];
    documentationTemplates: Map<string, string[]>;
}

export class AIDocumentationService {
    private static instance: AIDocumentationService;
    private aiService: AIService;
    private performanceMonitor: PerformanceMonitor;
    private config: DocumentationConfig;
    private documentationTemplates: Map<string, string[]>;
    private commentTemplates: Map<string, string[]>;
    private exampleTemplates: Map<string, string[]>;

    private constructor() {
        this.aiService = AIService.getInstance();
        this.performanceMonitor = PerformanceMonitor.getInstance();
        this.loadConfig();
        this.initializeTemplates();
    }

    public static getInstance(): AIDocumentationService {
        if (!AIDocumentationService.instance) {
            AIDocumentationService.instance = new AIDocumentationService();
        }
        return AIDocumentationService.instance;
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
     * Initialize documentation templates
     */
    private initializeTemplates(): void {
        this.documentationTemplates = new Map();
        this.commentTemplates = new Map();
        this.exampleTemplates = new Map();

        // Documentation templates
        this.documentationTemplates.set('python', [
            'docstring_google',
            'docstring_numpy',
            'docstring_sphinx',
            'readme_template',
            'api_docs_template',
            'tutorial_template'
        ]);

        this.documentationTemplates.set('javascript', [
            'jsdoc_template',
            'esdoc_template',
            'readme_template',
            'api_docs_template',
            'tutorial_template'
        ]);

        this.documentationTemplates.set('typescript', [
            'tsdoc_template',
            'jsdoc_template',
            'readme_template',
            'api_docs_template',
            'tutorial_template'
        ]);

        this.documentationTemplates.set('java', [
            'javadoc_template',
            'readme_template',
            'api_docs_template',
            'tutorial_template'
        ]);

        // Comment templates
        this.commentTemplates.set('python', [
            'inline_comment',
            'block_comment',
            'function_docstring',
            'class_docstring',
            'module_docstring'
        ]);

        this.commentTemplates.set('javascript', [
            'inline_comment',
            'block_comment',
            'jsdoc_function',
            'jsdoc_class',
            'jsdoc_module'
        ]);

        this.commentTemplates.set('typescript', [
            'inline_comment',
            'block_comment',
            'tsdoc_function',
            'tsdoc_class',
            'tsdoc_interface'
        ]);

        // Example templates
        this.exampleTemplates.set('python', [
            'basic_usage',
            'advanced_usage',
            'unit_test',
            'integration_test',
            'migration_example',
            'tutorial_step'
        ]);

        this.exampleTemplates.set('javascript', [
            'basic_usage',
            'advanced_usage',
            'unit_test',
            'integration_test',
            'migration_example',
            'tutorial_step'
        ]);
    }

    /**
     * Generate comprehensive documentation
     */
    public async generateDocumentation(request: DocumentationRequest): Promise<GeneratedDocumentation[]> {
        return this.performanceMonitor.measurePerformance('ai_documentation_generation', async () => {
            if (!this.config.enabled) {
                throw new Error('Documentation generation is disabled');
            }

            const prompt = this.buildDocumentationPrompt(request);
            const result = await this.aiService.analyzeCode({
                code: prompt,
                language: request.language,
                context: {
                    filePath: request.context?.filePath,
                    projectType: request.context?.projectType,
                    existingIssues: [],
                    userPreferences: {
                        documentationStyle: request.context?.documentationStyle || this.config.defaultStyle,
                        targetAudience: request.context?.targetAudience || this.config.defaultAudience,
                        includeExamples: request.context?.includeExamples ?? this.config.includeExamples,
                        includeDiagrams: request.context?.includeDiagrams ?? this.config.includeDiagrams
                    }
                }
            });

            return this.parseGeneratedDocumentation(result, request);
        });
    }

    /**
     * Generate code comments
     */
    public async generateComments(request: CommentGenerationRequest): Promise<GeneratedComments[]> {
        return this.performanceMonitor.measurePerformance('ai_comment_generation', async () => {
            if (!this.config.enabled) {
                throw new Error('Comment generation is disabled');
            }

            const prompt = this.buildCommentPrompt(request);
            const result = await this.aiService.analyzeCode({
                code: prompt,
                language: request.language,
                context: {
                    filePath: request.context?.filePath,
                    projectType: request.context?.projectType,
                    existingIssues: [],
                    userPreferences: {
                        commentStyle: request.context?.commentStyle || this.config.commentStyle,
                        includeParameters: request.context?.includeParameters ?? true,
                        includeReturns: request.context?.includeReturns ?? true,
                        includeExamples: request.context?.includeExamples ?? this.config.includeExamples
                    }
                }
            });

            return this.parseGeneratedComments(result, request);
        });
    }

    /**
     * Generate code examples
     */
    public async generateExamples(request: ExampleGenerationRequest): Promise<GeneratedExamples[]> {
        return this.performanceMonitor.measurePerformance('ai_example_generation', async () => {
            if (!this.config.enabled) {
                throw new Error('Example generation is disabled');
            }

            const prompt = this.buildExamplePrompt(request);
            const result = await this.aiService.analyzeCode({
                code: prompt,
                language: request.language,
                context: {
                    filePath: request.context?.filePath,
                    projectType: request.context?.projectType,
                    existingIssues: [],
                    userPreferences: {
                        complexity: request.context?.complexity || 'moderate',
                        includeSetup: request.context?.includeSetup ?? true,
                        includeTeardown: request.context?.includeTeardown ?? false,
                        includeErrorHandling: request.context?.includeErrorHandling ?? true
                    }
                }
            });

            return this.parseGeneratedExamples(result, request);
        });
    }

    /**
     * Build prompt for documentation generation
     */
    private buildDocumentationPrompt(request: DocumentationRequest): string {
        const context = request.context || {};
        const style = context.documentationStyle || this.config.defaultStyle;
        const audience = context.targetAudience || this.config.defaultAudience;
        const includeExamples = context.includeExamples ?? this.config.includeExamples;
        const includeDiagrams = context.includeDiagrams ?? this.config.includeDiagrams;

        let prompt = `Generate ${request.documentationType} documentation for the following ${request.language} code:

Code:
\`\`\`${request.language}
${request.code}
\`\`\`

Documentation Type: ${request.documentationType}
Style: ${style}
Target Audience: ${audience}`;

        if (context.framework) {
            prompt += `\nFramework: ${context.framework}`;
        }

        if (context.conventions && context.conventions.length > 0) {
            prompt += `\nConventions: ${context.conventions.join(', ')}`;
        }

        if (includeExamples) {
            prompt += `\n- Include practical examples`;
        }

        if (includeDiagrams) {
            prompt += `\n- Include ASCII diagrams or flow charts`;
        }

        prompt += `\n\nPlease provide the documentation in the following JSON format:
{
  "content": "Generated documentation content",
  "explanation": "Explanation of the documentation approach",
  "confidence": 0.95,
  "metadata": {
    "language": "${request.language}",
    "framework": "Framework if applicable",
    "estimatedLines": 50,
    "complexity": "simple|moderate|complex",
    "targetAudience": "${audience}",
    "includesExamples": ${includeExamples},
    "includesDiagrams": ${includeDiagrams},
    "tags": ["tag1", "tag2"]
  },
  "sections": {
    "overview": "Brief overview",
    "parameters": "Parameter descriptions if applicable",
    "returns": "Return value descriptions if applicable",
    "examples": "Usage examples if applicable",
    "notes": "Important notes if applicable",
    "warnings": "Warnings if applicable",
    "related": "Related functions/classes if applicable"
  }
}

Focus on:
1. Clear, ${audience}-friendly explanations
2. Following ${request.language} documentation conventions
3. Practical examples and use cases
4. Comprehensive coverage of functionality
5. Professional and maintainable documentation style`;

        return prompt;
    }

    /**
     * Build prompt for comment generation
     */
    private buildCommentPrompt(request: CommentGenerationRequest): string {
        const context = request.context || {};
        const style = context.commentStyle || this.config.commentStyle;
        const includeParameters = context.includeParameters ?? true;
        const includeReturns = context.includeReturns ?? true;
        const includeExamples = context.includeExamples ?? this.config.includeExamples;

        let prompt = `Generate ${request.commentType} comments for the following ${request.language} code:

Code:
\`\`\`${request.language}
${request.code}
\`\`\`

Comment Type: ${request.commentType}
Style: ${style}`;

        if (includeParameters) {
            prompt += `\n- Include parameter descriptions`;
        }

        if (includeReturns) {
            prompt += `\n- Include return value descriptions`;
        }

        if (includeExamples) {
            prompt += `\n- Include usage examples`;
        }

        prompt += `\n\nPlease provide the commented code in the following JSON format:
{
  "commentedCode": "Code with comments inserted",
  "explanation": "Explanation of the commenting approach",
  "confidence": 0.95,
  "metadata": {
    "language": "${request.language}",
    "commentStyle": "${style}",
    "includesParameters": ${includeParameters},
    "includesReturns": ${includeReturns},
    "includesExamples": ${includeExamples},
    "estimatedLines": 50
  },
  "comments": [
    {
      "type": "inline|block|function|class|module",
      "content": "Comment content",
      "lineNumber": 5,
      "context": "What this comment explains"
    }
  ]
}

Focus on:
1. Clear and concise explanations
2. Following ${request.language} commenting conventions
3. Meaningful context for each comment
4. Professional and maintainable style
5. Appropriate level of detail for ${style} style`;

        return prompt;
    }

    /**
     * Build prompt for example generation
     */
    private buildExamplePrompt(request: ExampleGenerationRequest): string {
        const context = request.context || {};
        const complexity = context.complexity || 'moderate';
        const includeSetup = context.includeSetup ?? true;
        const includeTeardown = context.includeTeardown ?? false;
        const includeErrorHandling = context.includeErrorHandling ?? true;

        let prompt = `Generate ${request.exampleType} examples for the following ${request.language} code:

Code:
\`\`\`${request.language}
${request.code}
\`\`\`

Example Type: ${request.exampleType}
Complexity: ${complexity}`;

        if (context.targetFramework) {
            prompt += `\nFramework: ${context.targetFramework}`;
        }

        if (includeSetup) {
            prompt += `\n- Include setup code`;
        }

        if (includeTeardown) {
            prompt += `\n- Include teardown code`;
        }

        if (includeErrorHandling) {
            prompt += `\n- Include error handling examples`;
        }

        prompt += `\n\nPlease provide the examples in the following JSON format:
{
  "examples": ["Example 1", "Example 2", "Example 3"],
  "explanation": "Explanation of the examples",
  "confidence": 0.95,
  "metadata": {
    "language": "${request.language}",
    "framework": "Framework if applicable",
    "complexity": "${complexity}",
    "includesSetup": ${includeSetup},
    "includesTeardown": ${includeTeardown},
    "includesErrorHandling": ${includeErrorHandling},
    "estimatedLines": 50
  },
  "sections": {
    "setup": "Setup code if applicable",
    "mainExample": "Main example code",
    "variations": ["Variation 1", "Variation 2"],
    "errorHandling": "Error handling examples if applicable",
    "teardown": "Teardown code if applicable",
    "notes": "Important notes about the examples"
  }
}

Focus on:
1. Practical and realistic examples
2. Clear setup and teardown procedures
3. Proper error handling patterns
4. Following ${request.language} best practices
5. Examples appropriate for ${complexity} complexity level`;

        return prompt;
    }

    /**
     * Parse generated documentation from AI response
     */
    private parseGeneratedDocumentation(result: any, request: DocumentationRequest): GeneratedDocumentation[] {
        const generatedDocs: GeneratedDocumentation[] = [];

        try {
            result.suggestions.forEach((suggestion: any, index: number) => {
                if (suggestion.content) {
                    const generatedDoc: GeneratedDocumentation = {
                        id: `doc_${index}`,
                        type: request.documentationType,
                        content: suggestion.content,
                        explanation: suggestion.explanation || 'No explanation provided',
                        confidence: suggestion.confidence || 0.8,
                        metadata: {
                            language: request.language,
                            framework: suggestion.framework || undefined,
                            estimatedLines: this.estimateLines(suggestion.content),
                            complexity: this.determineComplexity(suggestion.content),
                            targetAudience: request.context?.targetAudience || this.config.defaultAudience,
                            includesExamples: request.context?.includeExamples ?? this.config.includeExamples,
                            includesDiagrams: request.context?.includeDiagrams ?? this.config.includeDiagrams,
                            tags: suggestion.tags || []
                        },
                        sections: suggestion.sections || {}
                    };

                    generatedDocs.push(generatedDoc);
                }
            });

        } catch (error) {
            console.error('Failed to parse generated documentation:', error);
        }

        return generatedDocs;
    }

    /**
     * Parse generated comments from AI response
     */
    private parseGeneratedComments(result: any, request: CommentGenerationRequest): GeneratedComments[] {
        const generatedComments: GeneratedComments[] = [];

        try {
            result.suggestions.forEach((suggestion: any, index: number) => {
                if (suggestion.commentedCode) {
                    const generatedComment: GeneratedComments = {
                        id: `comment_${index}`,
                        type: request.commentType,
                        originalCode: request.code,
                        commentedCode: suggestion.commentedCode,
                        explanation: suggestion.explanation || 'No explanation provided',
                        confidence: suggestion.confidence || 0.8,
                        metadata: {
                            language: request.language,
                            commentStyle: request.context?.commentStyle || this.config.commentStyle,
                            includesParameters: request.context?.includeParameters ?? true,
                            includesReturns: request.context?.includeReturns ?? true,
                            includesExamples: request.context?.includeExamples ?? this.config.includeExamples,
                            estimatedLines: this.estimateLines(suggestion.commentedCode)
                        },
                        comments: suggestion.comments || []
                    };

                    generatedComments.push(generatedComment);
                }
            });

        } catch (error) {
            console.error('Failed to parse generated comments:', error);
        }

        return generatedComments;
    }

    /**
     * Parse generated examples from AI response
     */
    private parseGeneratedExamples(result: any, request: ExampleGenerationRequest): GeneratedExamples[] {
        const generatedExamples: GeneratedExamples[] = [];

        try {
            result.suggestions.forEach((suggestion: any, index: number) => {
                if (suggestion.examples && suggestion.examples.length > 0) {
                    const generatedExample: GeneratedExamples = {
                        id: `example_${index}`,
                        type: request.exampleType,
                        originalCode: request.code,
                        examples: suggestion.examples,
                        explanation: suggestion.explanation || 'No explanation provided',
                        confidence: suggestion.confidence || 0.8,
                        metadata: {
                            language: request.language,
                            framework: suggestion.framework || undefined,
                            complexity: request.context?.complexity || 'moderate',
                            includesSetup: request.context?.includeSetup ?? true,
                            includesTeardown: request.context?.includeTeardown ?? false,
                            includesErrorHandling: request.context?.includeErrorHandling ?? true,
                            estimatedLines: this.estimateLines(suggestion.examples.join('\n'))
                        },
                        sections: suggestion.sections || {}
                    };

                    generatedExamples.push(generatedExample);
                }
            });

        } catch (error) {
            console.error('Failed to parse generated examples:', error);
        }

        return generatedExamples;
    }

    /**
     * Determine content complexity
     */
    private determineComplexity(content: string): 'simple' | 'moderate' | 'complex' {
        const lines = content.split('\n').length;
        const hasCodeBlocks = content.includes('```');
        const hasDiagrams = content.includes('ASCII') || content.includes('flow');
        const hasExamples = content.includes('Example') || content.includes('Usage');

        if (lines < 30 && !hasCodeBlocks && !hasDiagrams) return 'simple';
        if (lines < 80 && !hasDiagrams) return 'moderate';
        return 'complex';
    }

    /**
     * Estimate number of lines
     */
    private estimateLines(content: string): number {
        return content.split('\n').length;
    }

    /**
     * Get available documentation templates
     */
    public getAvailableDocumentationTemplates(language: string): string[] {
        return this.documentationTemplates.get(language) || [];
    }

    /**
     * Get available comment templates
     */
    public getAvailableCommentTemplates(language: string): string[] {
        return this.commentTemplates.get(language) || [];
    }

    /**
     * Get available example templates
     */
    public getAvailableExampleTemplates(language: string): string[] {
        return this.exampleTemplates.get(language) || [];
    }

    /**
     * Update configuration
     */
    public updateConfig(newConfig: Partial<DocumentationConfig>): void {
        this.config = { ...this.config, ...newConfig };
    }

    /**
     * Get current configuration
     */
    public getConfig(): DocumentationConfig {
        return { ...this.config };
    }

    /**
     * Dispose of the service
     */
    public dispose(): void {
        AIDocumentationService.instance = undefined as any;
    }
}
