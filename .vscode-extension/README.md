# Codegiene AI - VS Code Extension

AI-powered code hygiene platform for Visual Studio Code.

## Features

- **Real-time Code Analysis**: Scan files and workspaces for code quality issues
- **Multiple Analyzers**: Integrates with Pylint, Bandit, Semgrep, and Radon
- **Health Score Dashboard**: Visual representation of code quality metrics
- **Issue Management**: Organized view of all detected issues by severity and type
- **Auto-scan**: Option to automatically scan files on save
- **Quick Actions**: Right-click context menu for quick file scanning

## Commands

- `Codegiene: Scan Current File` - Analyze the currently open file
- `Codegiene: Scan Workspace` - Analyze the entire workspace
- `Codegiene: Show Health Score` - Display detailed health metrics
- `Codegiene: Configure` - Configure extension settings

## Views

- **Issues Panel**: Shows all detected code issues organized by severity
- **Health Score Panel**: Displays code quality metrics and breakdowns

## Requirements

- VS Code 1.74.0 or higher
- Codegiene CLI installed and available in PATH
- Python 3.9+ with Poetry

## Installation

1. Install the Codegiene CLI:
   ```bash
   pip install codegiene
   ```

2. Install this extension from the VS Code marketplace

3. Ensure the `codegiene` command is available in your PATH

## Configuration

The extension can be configured through VS Code settings:

- `codegiene.enabled`: Enable/disable the extension
- `codegiene.autoScan`: Automatically scan files on save
- `codegiene.showNotifications`: Show notifications for scan results
- `codegiene.maxIssues`: Maximum number of issues to display
- `codegiene.analyzers`: Enable/disable specific analyzers

## Usage

1. Open a workspace in VS Code
2. Use the command palette to run Codegiene commands
3. View results in the dedicated panels
4. Click on issues to navigate to the problematic code

## Development

To build the extension:

```bash
npm install
npm run compile
```

To run in development mode:

```bash
npm run watch
```

## License

MIT License - see LICENSE file for details.
