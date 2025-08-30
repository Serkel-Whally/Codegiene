# Codegiene AI VS Code Extension

## Overview

The Codegiene AI VS Code Extension provides real-time code quality analysis and health monitoring directly within Visual Studio Code. It integrates with the Codegiene CLI to provide comprehensive code hygiene insights.

## Architecture

### Core Components

1. **Extension Entry Point** (`extension.ts`)
   - Manages extension lifecycle
   - Registers commands and event handlers
   - Coordinates between VS Code and Codegiene services

2. **Codegiene Service** (`codegieneService.ts`)
   - Communicates with Codegiene CLI
   - Manages analysis results and health metrics
   - Handles CLI availability checks

3. **Tree Data Providers**
   - **Issues Provider** (`codegieneProvider.ts`): Displays code issues organized by severity
   - **Health Provider** (`codegieneHealthProvider.ts`): Shows code quality metrics and breakdowns

### Data Flow

```
VS Code Extension → CodegieneService → Codegiene CLI → Analysis Results → Tree Views
```

## Features

### Commands

- **`codegiene.scanFile`**: Analyze the currently open file
- **`codegiene.scanWorkspace`**: Analyze the entire workspace
- **`codegiene.showHealth`**: Display detailed health metrics
- **`codegiene.configure`**: Configure extension settings

### Views

#### Issues Panel
- Groups issues by severity (Critical, High, Medium, Low)
- Shows file path and line number for each issue
- Click to navigate to problematic code
- Displays analyzer source for each issue

#### Health Score Panel
- Overall health score (0-100)
- Summary statistics (total issues, files analyzed, duration)
- Breakdown by severity and type
- Analyzer usage information

### Configuration

The extension can be configured through VS Code settings:

```json
{
    "codegiene.enabled": true,
    "codegiene.autoScan": false,
    "codegiene.showNotifications": true,
    "codegiene.maxIssues": 100,
    "codegiene.analyzers": {
        "pylint": true,
        "bandit": true,
        "semgrep": true,
        "complexity": true
    }
}
```

## Development

### Prerequisites

- Node.js 16+
- VS Code 1.74.0+
- Codegiene CLI installed

### Setup

1. Clone the repository
2. Navigate to `.vscode-extension` directory
3. Install dependencies: `npm install`
4. Compile: `npm run compile`

### Build Commands

- `npm run compile`: Build the extension
- `npm run watch`: Watch for changes and rebuild
- `npm run lint`: Run ESLint
- `npm run test`: Run tests

### Debugging

1. Open the extension folder in VS Code
2. Press F5 to launch extension host
3. Use the demo workspace for testing

### Testing

The extension includes a comprehensive test suite:

- Unit tests for core functionality
- Integration tests for CLI communication
- UI tests for tree data providers

## Integration Points

### Codegiene CLI

The extension communicates with the Codegiene CLI through:

- **File Analysis**: `codegiene scan <file> --json`
- **Workspace Analysis**: `codegiene scan <workspace> --json`
- **Health Metrics**: `codegiene health <workspace> --json`

### VS Code API

The extension leverages VS Code APIs for:

- **Tree Views**: Custom data providers for issues and health
- **Commands**: Command palette integration
- **Configuration**: Workspace and user settings
- **Notifications**: Progress indicators and user feedback

## Error Handling

### CLI Unavailable

If the Codegiene CLI is not available:
1. Shows installation instructions
2. Disables analysis features
3. Provides helpful error messages

### Analysis Failures

- Graceful degradation for individual analyzer failures
- User-friendly error messages
- Fallback to available analyzers

### Timeout Handling

- Configurable timeouts for analysis operations
- Progress indicators for long-running operations
- Cancellation support

## Performance Considerations

### Lazy Loading

- Tree views load data on demand
- Analysis results cached for performance
- Incremental updates for large workspaces

### Resource Management

- Configurable file size limits
- Parallel analysis with worker limits
- Memory-efficient issue storage

## Security

### Input Validation

- Sanitizes file paths and user inputs
- Validates CLI output before processing
- Prevents code injection attacks

### CLI Execution

- Safe subprocess execution
- Timeout limits for external processes
- Environment variable isolation

## Future Enhancements

### Planned Features

1. **Real-time Analysis**: Live feedback as you type
2. **Quick Fixes**: Automated issue resolution suggestions
3. **Custom Rules**: User-defined analysis rules
4. **Team Collaboration**: Shared analysis results
5. **Integration APIs**: Webhook and API support

### Performance Improvements

1. **Incremental Analysis**: Only analyze changed files
2. **Background Processing**: Non-blocking analysis
3. **Result Caching**: Persistent analysis cache
4. **Smart Filtering**: Intelligent issue prioritization

## Contributing

### Development Guidelines

1. Follow TypeScript best practices
2. Use VS Code extension patterns
3. Maintain comprehensive test coverage
4. Document all public APIs

### Testing Strategy

1. Unit tests for business logic
2. Integration tests for CLI communication
3. UI tests for tree data providers
4. End-to-end tests for user workflows

## Troubleshooting

### Common Issues

1. **CLI Not Found**: Ensure Codegiene CLI is in PATH
2. **Analysis Failures**: Check analyzer availability
3. **Performance Issues**: Adjust timeout and worker limits
4. **UI Not Updating**: Refresh tree views manually

### Debug Information

Enable debug logging in VS Code settings:

```json
{
    "codegiene.verbose": true
}
```

## License

MIT License - see LICENSE file for details.
