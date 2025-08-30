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
exports.CodegieneService = void 0;
const vscode = __importStar(require("vscode"));
const child_process = __importStar(require("child_process"));
class CodegieneService {
    constructor() {
        this.results = new Map();
        this.healthScores = new Map();
    }
    async scanFile(filePath) {
        try {
            const result = await this.runCodegieneCommand(['scan', filePath, '--json']);
            if (result) {
                this.results.set(filePath, result);
                return result;
            }
        }
        catch (error) {
            console.error('Failed to scan file:', error);
            vscode.window.showErrorMessage(`Failed to scan file: ${error}`);
        }
        return null;
    }
    async scanWorkspace(workspacePath) {
        try {
            const result = await this.runCodegieneCommand(['scan', workspacePath, '--json']);
            if (result) {
                this.results.set(workspacePath, result);
                return result;
            }
        }
        catch (error) {
            console.error('Failed to scan workspace:', error);
            vscode.window.showErrorMessage(`Failed to scan workspace: ${error}`);
        }
        return null;
    }
    async getHealthScore(workspacePath) {
        try {
            const result = await this.runCodegieneCommand(['health', workspacePath, '--json']);
            if (result) {
                this.results.set(workspacePath, result);
                return result;
            }
        }
        catch (error) {
            console.error('Failed to get health score:', error);
            vscode.window.showErrorMessage(`Failed to get health score: ${error}`);
        }
        return null;
    }
    async runCodegieneCommand(args) {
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
                            const result = JSON.parse(jsonOutput);
                            resolve(result);
                        }
                        else {
                            // Fallback: try to parse the entire output
                            const result = JSON.parse(stdout);
                            resolve(result);
                        }
                    }
                    catch (parseError) {
                        console.error('Failed to parse Codegiene output:', parseError);
                        console.log('Raw output:', stdout);
                        reject(new Error('Failed to parse Codegiene output'));
                    }
                }
                else {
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
    getResults(filePath) {
        if (filePath) {
            return this.results.get(filePath);
        }
        // Return the most recent result
        return Array.from(this.results.values()).pop();
    }
    getAllResults() {
        return Array.from(this.results.values());
    }
    clearResults() {
        this.results.clear();
        this.healthScores.clear();
    }
    getStoredHealthScore(workspacePath) {
        return this.healthScores.get(workspacePath);
    }
    setHealthScore(workspacePath, score) {
        this.healthScores.set(workspacePath, score);
    }
    isCodegieneAvailable() {
        try {
            child_process.execSync('codegiene --version', { stdio: 'ignore' });
            return true;
        }
        catch {
            return false;
        }
    }
    async checkCodegieneInstallation() {
        if (!this.isCodegieneAvailable()) {
            const action = await vscode.window.showErrorMessage('Codegiene CLI is not installed or not in PATH. Would you like to install it?', 'Install Codegiene', 'Cancel');
            if (action === 'Install Codegiene') {
                await this.showInstallationInstructions();
            }
            return false;
        }
        return true;
    }
    async showInstallationInstructions() {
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
exports.CodegieneService = CodegieneService;
//# sourceMappingURL=codegieneService.js.map