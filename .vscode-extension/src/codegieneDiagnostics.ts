import * as vscode from 'vscode';
import { CodegieneIssue } from './codegieneService';

export class CodegieneDiagnostics {
    private diagnosticCollection: vscode.DiagnosticCollection;
    private readonly severityMap = {
        'critical': vscode.DiagnosticSeverity.Error,
        'high': vscode.DiagnosticSeverity.Error,
        'medium': vscode.DiagnosticSeverity.Warning,
        'low': vscode.DiagnosticSeverity.Information
    };

    constructor() {
        this.diagnosticCollection = vscode.languages.createDiagnosticCollection('codegiene');
    }

    updateDiagnostics(uri: vscode.Uri, issues: CodegieneIssue[]): void {
        const diagnostics: vscode.Diagnostic[] = [];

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

    private createDiagnostic(issue: CodegieneIssue): vscode.Diagnostic | null {
        try {
            const range = new vscode.Range(
                Math.max(0, issue.line - 1),
                Math.max(0, issue.column - 1),
                Math.max(0, issue.line - 1),
                Math.max(0, issue.column + 50) // Extend range for better visibility
            );

            const severity = this.severityMap[issue.severity as keyof typeof this.severityMap] || vscode.DiagnosticSeverity.Information;

            const diagnostic = new vscode.Diagnostic(
                range,
                `${issue.code}: ${issue.message}`,
                severity
            );

            diagnostic.source = `Codegiene (${issue.analyzer})`;
            diagnostic.code = issue.code;
            diagnostic.relatedInformation = [
                new vscode.DiagnosticRelatedInformation(
                    new vscode.Location(vscode.Uri.file(issue.file_path), range),
                    `Analyzer: ${issue.analyzer}`
                )
            ];

            // Add tags for better categorization
            diagnostic.tags = [];
            if (issue.severity === 'critical' || issue.severity === 'high') {
                diagnostic.tags.push(vscode.DiagnosticTag.Unnecessary);
            }

            return diagnostic;
        } catch (error) {
            console.error('Error creating diagnostic:', error);
            return null;
        }
    }

    clearDiagnostics(uri?: vscode.Uri): void {
        if (uri) {
            this.diagnosticCollection.delete(uri);
        } else {
            this.diagnosticCollection.clear();
        }
    }

    getDiagnosticCollection(): vscode.DiagnosticCollection {
        return this.diagnosticCollection;
    }

    dispose(): void {
        this.diagnosticCollection.dispose();
    }
}
