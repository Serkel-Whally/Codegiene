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
exports.CodegieneDiagnostics = void 0;
const vscode = __importStar(require("vscode"));
class CodegieneDiagnostics {
    constructor() {
        this.severityMap = {
            'critical': vscode.DiagnosticSeverity.Error,
            'high': vscode.DiagnosticSeverity.Error,
            'medium': vscode.DiagnosticSeverity.Warning,
            'low': vscode.DiagnosticSeverity.Information
        };
        this.diagnosticCollection = vscode.languages.createDiagnosticCollection('codegiene');
    }
    updateDiagnostics(uri, issues) {
        const diagnostics = [];
        for (const issue of issues) {
            if (issue.file_path === uri.fsPath) {
                const diagnostic = this.createDiagnostic(issue);
                if (diagnostic) {
                    diagnostics.push(diagnostic);
                }
            }
        }
        this.diagnosticCollection.set(uri, diagnostics);
    }
    createDiagnostic(issue) {
        try {
            const range = new vscode.Range(Math.max(0, issue.line - 1), Math.max(0, issue.column - 1), Math.max(0, issue.line - 1), Math.max(0, issue.column + 50) // Extend range for better visibility
            );
            const severity = this.severityMap[issue.severity] || vscode.DiagnosticSeverity.Information;
            const diagnostic = new vscode.Diagnostic(range, `${issue.code}: ${issue.message}`, severity);
            diagnostic.source = `Codegiene (${issue.analyzer})`;
            diagnostic.code = issue.code;
            diagnostic.relatedInformation = [
                new vscode.DiagnosticRelatedInformation(new vscode.Location(vscode.Uri.file(issue.file_path), range), `Analyzer: ${issue.analyzer}`)
            ];
            // Add tags for better categorization
            diagnostic.tags = [];
            if (issue.severity === 'critical' || issue.severity === 'high') {
                diagnostic.tags.push(vscode.DiagnosticTag.Unnecessary);
            }
            return diagnostic;
        }
        catch (error) {
            console.error('Error creating diagnostic:', error);
            return null;
        }
    }
    clearDiagnostics(uri) {
        if (uri) {
            this.diagnosticCollection.delete(uri);
        }
        else {
            this.diagnosticCollection.clear();
        }
    }
    getDiagnosticCollection() {
        return this.diagnosticCollection;
    }
    dispose() {
        this.diagnosticCollection.dispose();
    }
}
exports.CodegieneDiagnostics = CodegieneDiagnostics;
//# sourceMappingURL=codegieneDiagnostics.js.map