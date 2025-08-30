import * as vscode from 'vscode';
import * as child_process from 'child_process';
import * as path from 'path';

export interface CodegieneIssue {
    message: string;
    file_path: string;
    line: number;
    column: number;
    issue_type: string;
    severity: string;
    code: string;
    analyzer: string;
    category: string;
    suggestion?: string;
    rule_id?: string;
    end_line?: number;
    end_column?: number;
}

export interface CodegieneResult {
    path: string;
    total_issues: number;
    issues: CodegieneIssue[];
    analyzers_used: string[];
    analyzers_available: string[];
    duration_seconds?: number;
    files_analyzed: number;
    issues_by_severity?: { [key: string]: number };
    issues_by_type?: { [key: string]: number };
    get_health_score?: () => number;
}

export class CodegieneService {
    private results: Map<string, CodegieneResult> = new Map();
    private healthScores: Map<string, number> = new Map();

    constructor() {}

    async scanFile(filePath: string): Promise<CodegieneResult | null> {
        try {
            const result = await this.runCodegieneCommand(['scan', filePath, '--json']);
            if (result) {
                this.results.set(filePath, result);
                return result;
            }
        } catch (error) {
            console.error('Failed to scan file:', error);
            vscode.window.showErrorMessage(`Failed to scan file: ${error}`);
        }
        return null;
    }

    async scanWorkspace(workspacePath: string): Promise<CodegieneResult | null> {
        try {
            const result = await this.runCodegieneCommand(['scan', workspacePath, '--json']);
            if (result) {
                this.results.set(workspacePath, result);
                return result;
            }
        } catch (error) {
            console.error('Failed to scan workspace:', error);
            vscode.window.showErrorMessage(`Failed to scan workspace: ${error}`);
        }
        return null;
    }

    async getHealthScore(workspacePath: string): Promise<CodegieneResult | null> {
        try {
            const result = await this.runCodegieneCommand(['health', workspacePath, '--json']);
            if (result) {
                this.results.set(workspacePath, result);
                return result;
            }
        } catch (error) {
            console.error('Failed to get health score:', error);
            vscode.window.showErrorMessage(`Failed to get health score: ${error}`);
        }
        return null;
    }

    private async runCodegieneCommand(args: string[]): Promise<CodegieneResult | null> {
        return new Promise((resolve, reject) => {
            const command = 'codegiene';
            const process = child_process.spawn(command, args, {
                cwd: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath || process.cwd(),
                env: { ...process.env }
            });

            let stdout = '';
            let stderr = '';

            process.stdout.on('data', (data) => {
                stdout += data.toString();
            });

            process.stderr.on('data', (data) => {
                stderr += data.toString();
            });

            process.on('close', (code) => {
                if (code === 0) {
                    try {
                        // Try to parse JSON output
                        const lines = stdout.trim().split('\n');
                        let jsonOutput = '';
                        
                        // Find the JSON part (usually after the last non-JSON line)
                        for (let i = lines.length - 1; i >= 0; i--) {
                            const line = lines[i].trim();
                            if (line.startsWith('{') && line.endsWith('}')) {
                                jsonOutput = line;
                                break;
                            }
                        }
                        
                        if (jsonOutput) {
                            const result = JSON.parse(jsonOutput) as CodegieneResult;
                            resolve(result);
                        } else {
                            // Fallback: try to parse the entire output
                            const result = JSON.parse(stdout) as CodegieneResult;
                            resolve(result);
                        }
                    } catch (parseError) {
                        console.error('Failed to parse Codegiene output:', parseError);
                        console.log('Raw output:', stdout);
                        reject(new Error('Failed to parse Codegiene output'));
                    }
                } else {
                    console.error('Codegiene command failed:', stderr);
                    reject(new Error(`Codegiene command failed with code ${code}: ${stderr}`));
                }
            });

            process.on('error', (error) => {
                console.error('Failed to start Codegiene process:', error);
                reject(new Error(`Failed to start Codegiene process: ${error.message}`));
            });

            // Set a timeout
            setTimeout(() => {
                process.kill();
                reject(new Error('Codegiene command timed out'));
            }, 300000); // 5 minutes timeout
        });
    }

    getResults(filePath?: string): CodegieneResult | undefined {
        if (filePath) {
            return this.results.get(filePath);
        }
        // Return the most recent result
        return Array.from(this.results.values()).pop();
    }

    getAllResults(): CodegieneResult[] {
        return Array.from(this.results.values());
    }

    clearResults(): void {
        this.results.clear();
        this.healthScores.clear();
    }

    getStoredHealthScore(workspacePath: string): number | undefined {
        return this.healthScores.get(workspacePath);
    }

    setHealthScore(workspacePath: string, score: number): void {
        this.healthScores.set(workspacePath, score);
    }

    isCodegieneAvailable(): boolean {
        try {
            child_process.execSync('codegiene --version', { stdio: 'ignore' });
            return true;
        } catch {
            return false;
        }
    }

    async checkCodegieneInstallation(): Promise<boolean> {
        if (!this.isCodegieneAvailable()) {
            const action = await vscode.window.showErrorMessage(
                'Codegiene CLI is not installed or not in PATH. Would you like to install it?',
                'Install Codegiene',
                'Cancel'
            );

            if (action === 'Install Codegiene') {
                await this.showInstallationInstructions();
            }
            return false;
        }
        return true;
    }

    private async showInstallationInstructions(): Promise<void> {
        const message = `
Codegiene CLI Installation:

1. Install Python 3.9+ if not already installed
2. Install Poetry: pip install poetry
3. Install Codegiene: pip install codegiene

Or install from source:
1. Clone the repository
2. Run: poetry install
3. Run: poetry run codegiene --help

Make sure the 'codegiene' command is available in your PATH.
        `;

        await vscode.window.showInformationMessage(message);
    }
}
