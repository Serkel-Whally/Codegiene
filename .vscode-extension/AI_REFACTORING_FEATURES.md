# AI Refactoring Features

## Overview

The AI Refactoring module provides intelligent code refactoring suggestions powered by large language models. It analyzes code patterns, identifies improvement opportunities, and generates refactored versions with explanations and risk assessments.

## Architecture

### Core Components

1. **AIRefactoringService** (`src/services/aiRefactoringService.ts`)
   - Main service for AI-powered refactoring
   - Handles code analysis and suggestion generation
   - Integrates with external LLM APIs

2. **AIRefactoringProvider** (`src/providers/aiRefactoringProvider.ts`)
   - VS Code Tree Data Provider for displaying refactoring suggestions
   - Manages the hierarchical view of suggestions
   - Handles user interactions (apply, copy, etc.)

3. **AIRefactoringConfigManager** (`src/config/aiRefactoringConfigManager.ts`)
   - Manages refactoring-specific configuration settings
   - Provides interactive configuration dialog
   - Handles configuration change events

### Data Structures

```typescript
interface RefactoringRequest {
  code: string;
  language: string;
  refactoringType: string;
  context?: string;
}

interface RefactoringSuggestion {
  id: string;
  title: string;
  description: string;
  originalCode: string;
  refactoredCode: string;
  explanation: string;
  benefits: string[];
  risks: string[];
  confidence: number;
  complexity: 'low' | 'medium' | 'high';
  estimatedTime: number;
  category: string;
  tags: string[];
}

interface RefactoringResult {
  suggestions: RefactoringSuggestion[];
  summary: string;
  totalSuggestions: number;
  averageConfidence: number;
}
```

## Features

### 1. Intelligent Code Analysis
- Analyzes code structure and patterns
- Identifies refactoring opportunities
- Assesses code complexity and maintainability
- Evaluates performance implications

### 2. Multiple Refactoring Types
- **Extract Method/Class/Variable**: Break down complex code
- **Inline Method/Class**: Simplify overly abstracted code
- **Rename**: Improve naming conventions
- **Move Method/Class**: Better organization
- **Split/Merge Classes**: Optimize class structure
- **Simplify Conditionals**: Reduce complexity
- **Remove Duplication**: DRY principle application
- **Improve Naming**: Better readability
- **Optimize Performance**: Performance-focused refactoring
- **Improve Readability**: Clarity-focused changes

### 3. Risk Assessment
- Confidence scoring for each suggestion
- Risk level classification (low/medium/high)
- Detailed explanation of potential issues
- Safety recommendations

### 4. Interactive UI
- Tree view with hierarchical organization
- Quick apply/copy actions
- Detailed explanations and comparisons
- Before/after code preview

## Usage

### Basic Workflow

1. **Generate Suggestions**
   ```bash
   # Via Command Palette
   Codegiene: Generate Refactoring Suggestions
   
   # Via Keyboard Shortcut
   Ctrl+Shift+R (Windows/Linux)
   Cmd+Shift+R (macOS)
   ```

2. **Select Refactoring Type**
   - Choose from available refactoring types
   - System will analyze current code
   - Generate targeted suggestions

3. **Review Suggestions**
   - Browse through generated suggestions
   - Read explanations and risk assessments
   - Compare original vs refactored code

4. **Apply Changes**
   - Apply suggestions directly to code
   - Copy refactored code to clipboard
   - Review changes before committing

### Advanced Features

#### Configuration
```json
{
  "codegiene.refactoring.enabled": true,
  "codegiene.refactoring.defaultStyle": "moderate",
  "codegiene.refactoring.defaultAudience": "intermediate",
  "codegiene.refactoring.includeTests": true,
  "codegiene.refactoring.includeDocumentation": true,
  "codegiene.refactoring.preserveBehavior": true,
  "codegiene.refactoring.performanceFocus": false,
  "codegiene.refactoring.readabilityFocus": true,
  "codegiene.refactoring.maintainabilityFocus": true,
  "codegiene.refactoring.maxSuggestions": 10,
  "codegiene.refactoring.confidenceThreshold": 0.7,
  "codegiene.refactoring.riskTolerance": "medium",
  "codegiene.refactoring.autoApplyLowRisk": false,
  "codegiene.refactoring.preferredPatterns": [],
  "codegiene.refactoring.avoidedPatterns": []
}
```

#### Custom Patterns
- Define preferred refactoring patterns
- Specify patterns to avoid
- Customize behavior based on project needs

## Commands

### Available Commands

1. **`codegiene.generateRefactoringSuggestions`**
   - Generate refactoring suggestions for current code
   - Prompts for refactoring type selection
   - Analyzes and generates suggestions

2. **`codegiene.applyRefactoring`**
   - Apply selected refactoring suggestion
   - Replaces code in active editor
   - Preserves undo history

3. **`codegiene.copyRefactoredCode`**
   - Copy refactored code to clipboard
   - Useful for manual application
   - Preserves original code

4. **`codegiene.configureRefactoring`**
   - Open configuration dialog
   - Modify refactoring settings
   - Save preferences

5. **`codegiene.clearRefactoring`**
   - Clear all refactoring suggestions
   - Reset the refactoring view
   - Free up memory

6. **`codegiene.refreshRefactoring`**
   - Refresh the refactoring view
   - Update displayed suggestions
   - Re-analyze current state

### Keyboard Shortcuts

- `Ctrl+Shift+R` / `Cmd+Shift+R`: Generate refactoring suggestions
- `Ctrl+Shift+T` / `Cmd+Shift+T`: Configure refactoring settings

## Configuration

### Style Options

1. **Conservative**
   - Minimal changes
   - High confidence requirements
   - Focus on safety

2. **Moderate**
   - Balanced approach
   - Good confidence threshold
   - Balanced risk/reward

3. **Aggressive**
   - Significant changes
   - Lower confidence requirements
   - Higher risk tolerance

### Audience Targeting

1. **Beginner**
   - Simple explanations
   - Basic refactoring patterns
   - Educational focus

2. **Intermediate**
   - Standard patterns
   - Balanced complexity
   - Practical focus

3. **Expert**
   - Advanced patterns
   - Complex refactoring
   - Performance focus

### Focus Areas

- **Performance**: Optimize execution speed
- **Readability**: Improve code clarity
- **Maintainability**: Enhance long-term maintainability
- **Tests**: Include test generation
- **Documentation**: Include documentation updates

## Integration

### With Other Codegiene Features

1. **Code Analysis Integration**
   - Uses existing analysis results
   - Leverages health scores
   - Incorporates issue findings

2. **AI Service Integration**
   - Shares AI service infrastructure
   - Uses common caching mechanisms
   - Leverages rate limiting

3. **Performance Monitoring**
   - Tracks refactoring performance
   - Monitors suggestion quality
   - Reports usage metrics

### External Dependencies

1. **LLM APIs**
   - OpenAI GPT-4/3.5
   - Anthropic Claude
   - Local fallback models

2. **VS Code APIs**
   - Text Editor API
   - Tree Data Provider API
   - Configuration API
   - Webview API

## Development

### Adding New Refactoring Types

1. **Update RefactoringRequest Interface**
   ```typescript
   interface RefactoringRequest {
     // Add new refactoring type
     refactoringType: string | 'newType';
   }
   ```

2. **Extend AIRefactoringService**
   ```typescript
   class AIRefactoringService {
     async generateSuggestions(request: RefactoringRequest): Promise<RefactoringResult> {
       // Add handling for new type
       if (request.refactoringType === 'newType') {
         return this.generateNewTypeSuggestions(request);
       }
     }
   }
   ```

3. **Update UI Components**
   - Add to refactoring type selection
   - Update command palette options
   - Extend configuration options

### Testing

1. **Unit Tests**
   ```bash
   npm run test:unit
   ```

2. **Integration Tests**
   ```bash
   npm run test:integration
   ```

3. **UI Tests**
   ```bash
   npm run test:ui
   ```

### Performance Considerations

1. **Caching**
   - Cache analysis results
   - Cache suggestion generation
   - Implement smart invalidation

2. **Rate Limiting**
   - Respect API rate limits
   - Implement backoff strategies
   - Queue requests when needed

3. **Memory Management**
   - Clear old suggestions
   - Limit suggestion count
   - Monitor memory usage

## Troubleshooting

### Common Issues

1. **No Suggestions Generated**
   - Check AI service configuration
   - Verify code language support
   - Review confidence threshold

2. **Poor Quality Suggestions**
   - Adjust confidence threshold
   - Modify style preferences
   - Review focus areas

3. **Performance Issues**
   - Reduce max suggestions
   - Enable caching
   - Check API rate limits

### Debug Mode

Enable debug logging:
```json
{
  "codegiene.debug": true,
  "codegiene.logLevel": "debug"
}
```

## Future Enhancements

1. **Batch Refactoring**
   - Refactor multiple files
   - Cross-file refactoring
   - Project-wide improvements

2. **Custom Refactoring Patterns**
   - User-defined patterns
   - Team-specific rules
   - Framework-specific patterns

3. **Refactoring History**
   - Track applied refactoring
   - Rollback capabilities
   - Refactoring analytics

4. **Collaborative Refactoring**
   - Team refactoring sessions
   - Code review integration
   - Refactoring approval workflows

## Contributing

1. **Code Style**
   - Follow TypeScript best practices
   - Use ESLint configuration
   - Maintain test coverage

2. **Documentation**
   - Update this document
   - Add JSDoc comments
   - Include examples

3. **Testing**
   - Add unit tests
   - Include integration tests
   - Test edge cases
