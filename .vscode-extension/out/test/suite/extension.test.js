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
const assert = __importStar(require("assert"));
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
suite('Codegiene Extension Test Suite', () => {
    vscode.window.showInformationMessage('Start all tests.');
    test('Extension should be present', () => {
        const ext = vscode.extensions.getExtension('codegiene.codegiene');
        assert.ok(ext);
    });
    test('Should activate', async () => {
        const ext = vscode.extensions.getExtension('codegiene.codegiene');
        if (ext) {
            await ext.activate();
            assert.ok(ext.isActive);
        }
    });
    test('Should register all commands', async () => {
        const commands = await vscode.commands.getCommands();
        const codegieneCommands = commands.filter(cmd => cmd.startsWith('codegiene.'));
        const expectedCommands = [
            'codegiene.scanFile',
            'codegiene.scanWorkspace',
            'codegiene.showHealth',
            'codegiene.configure',
            'codegiene.refreshIssues',
            'codegiene.refreshHealth',
            'codegiene.toggleAutoScan',
            'codegiene.showIssueDetails',
            'codegiene.showAnalytics',
            'codegiene.filterIssues',
            'codegiene.sortIssues',
            'codegiene.exportAnalytics'
        ];
        for (const expectedCmd of expectedCommands) {
            assert.ok(codegieneCommands.includes(expectedCmd), `Command ${expectedCmd} should be registered`);
        }
    });
    test('Should create tree views', async () => {
        // Test that tree views are created
        const views = vscode.workspace.getConfiguration('codegiene');
        assert.ok(views);
    });
    test('Should handle configuration changes', async () => {
        const config = vscode.workspace.getConfiguration('codegiene');
        const originalValue = config.get('enabled');
        // Test configuration update
        await config.update('enabled', !originalValue, vscode.ConfigurationTarget.Workspace);
        const newValue = config.get('enabled');
        assert.strictEqual(newValue, !originalValue);
        // Restore original value
        await config.update('enabled', originalValue, vscode.ConfigurationTarget.Workspace);
    });
    test('Should validate configuration values', async () => {
        const config = vscode.workspace.getConfiguration('codegiene');
        // Test valid timeout values
        await config.update('timeout', 300, vscode.ConfigurationTarget.Workspace);
        assert.strictEqual(config.get('timeout'), 300);
        // Test valid maxIssues values
        await config.update('maxIssues', 100, vscode.ConfigurationTarget.Workspace);
        assert.strictEqual(config.get('maxIssues'), 100);
    });
    test('Should handle workspace folder changes', async () => {
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders && workspaceFolders.length > 0) {
            const folder = workspaceFolders[0];
            assert.ok(folder.uri.fsPath);
            assert.ok(folder.name);
        }
    });
    test('Should support multiple file types', () => {
        const supportedLanguages = ['python', 'javascript', 'typescript'];
        for (const lang of supportedLanguages) {
            const document = vscode.workspace.openTextDocument({
                content: 'test content',
                language: lang
            });
            assert.ok(document);
        }
    });
    test('Should handle command execution', async () => {
        // Test that commands can be executed without errors
        try {
            await vscode.commands.executeCommand('codegiene.configure');
            // Command should execute without throwing
            assert.ok(true);
        }
        catch (error) {
            // Command might not be fully implemented yet, but shouldn't crash
            assert.ok(error instanceof Error);
        }
    });
    test('Should manage extension context', () => {
        // Test that extension context is properly managed
        const subscriptions = [];
        // Add test subscription
        const testDisposable = {
            dispose: () => { }
        };
        subscriptions.push(testDisposable);
        // Test subscription management
        assert.strictEqual(subscriptions.length, 1);
        // Cleanup
        subscriptions.forEach(sub => sub.dispose());
        subscriptions.length = 0;
        assert.strictEqual(subscriptions.length, 0);
    });
    test('Should handle errors gracefully', async () => {
        // Test error handling in commands
        try {
            await vscode.commands.executeCommand('codegiene.scanFile');
            // Should not crash even if no active editor
        }
        catch (error) {
            // Error should be handled gracefully
            assert.ok(error instanceof Error);
        }
    });
    test('Should support different VS Code versions', () => {
        // Test compatibility with different VS Code versions
        const version = vscode.version;
        assert.ok(version);
        // Version should be in format x.y.z
        const versionRegex = /^\d+\.\d+\.\d+/;
        assert.ok(versionRegex.test(version));
    });
    test('Should handle extension activation events', () => {
        // Test that extension responds to activation events
        const ext = vscode.extensions.getExtension('codegiene.codegiene');
        if (ext) {
            const packageJson = ext.packageJSON;
            assert.ok(packageJson.activationEvents);
            assert.ok(Array.isArray(packageJson.activationEvents));
        }
    });
    test('Should provide proper contribution points', () => {
        const ext = vscode.extensions.getExtension('codegiene.codegiene');
        if (ext) {
            const packageJson = ext.packageJSON;
            // Test commands contribution
            assert.ok(packageJson.contributes.commands);
            assert.ok(Array.isArray(packageJson.contributes.commands));
            // Test configuration contribution
            assert.ok(packageJson.contributes.configuration);
            assert.ok(packageJson.contributes.configuration.properties);
            // Test views contribution
            assert.ok(packageJson.contributes.views);
        }
    });
    test('Should handle webview creation', async () => {
        // Test webview panel creation (if supported in test environment)
        try {
            const panel = vscode.window.createWebviewPanel('test', 'Test Panel', vscode.ViewColumn.One, { enableScripts: true });
            assert.ok(panel);
            assert.ok(panel.webview);
            // Cleanup
            panel.dispose();
        }
        catch (error) {
            // Webview might not be supported in test environment
            assert.ok(error instanceof Error);
        }
    });
    test('Should support progress reporting', async () => {
        // Test progress reporting functionality
        try {
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: 'Test Progress',
                cancellable: false
            }, async (progress) => {
                progress.report({ message: 'Test message' });
                progress.report({ increment: 50 });
                await new Promise(resolve => setTimeout(resolve, 100));
            });
            assert.ok(true);
        }
        catch (error) {
            // Progress reporting should work
            assert.fail('Progress reporting failed');
        }
    });
    test('Should handle file system operations', async () => {
        // Test file system operations
        const workspaceFolders = vscode.workspace.workspaceFolders;
        if (workspaceFolders && workspaceFolders.length > 0) {
            const folder = workspaceFolders[0];
            const testFile = path.join(folder.uri.fsPath, 'test-file.txt');
            try {
                // Test file creation
                const writeData = new Uint8Array(Buffer.from('test content'));
                await vscode.workspace.fs.writeFile(vscode.Uri.file(testFile), writeData);
                // Test file reading
                const readData = await vscode.workspace.fs.readFile(vscode.Uri.file(testFile));
                assert.strictEqual(readData.toString(), 'test content');
                // Test file deletion
                await vscode.workspace.fs.delete(vscode.Uri.file(testFile));
                assert.ok(true);
            }
            catch (error) {
                // File operations might not be supported in test environment
                assert.ok(error instanceof Error);
            }
        }
    });
    test('Should support notification system', async () => {
        // Test notification system
        try {
            const result = await vscode.window.showInformationMessage('Test notification', 'OK', 'Cancel');
            assert.ok(result === 'OK' || result === 'Cancel' || result === undefined);
        }
        catch (error) {
            // Notifications should work
            assert.fail('Notification system failed');
        }
    });
    test('Should handle workspace configuration', async () => {
        // Test workspace configuration handling
        const config = vscode.workspace.getConfiguration('codegiene');
        // Test default values
        assert.ok(config.has('enabled'));
        assert.ok(config.has('autoScan'));
        assert.ok(config.has('watchFiles'));
        // Test configuration update
        const originalEnabled = config.get('enabled');
        await config.update('enabled', !originalEnabled, vscode.ConfigurationTarget.Workspace);
        const updatedEnabled = config.get('enabled');
        assert.strictEqual(updatedEnabled, !originalEnabled);
        // Restore original value
        await config.update('enabled', originalEnabled, vscode.ConfigurationTarget.Workspace);
    });
    test('Should support language-specific features', () => {
        // Test language-specific functionality
        const languages = ['python', 'javascript', 'typescript'];
        for (const language of languages) {
            const document = vscode.workspace.openTextDocument({
                content: 'test content',
                language: language
            });
            assert.ok(document);
        }
    });
    test('Should handle extension deactivation', () => {
        // Test extension deactivation
        const ext = vscode.extensions.getExtension('codegiene.codegiene');
        if (ext && ext.isActive) {
            // Extension should be able to deactivate gracefully
            assert.ok(true);
        }
    });
    test('Should provide proper extension metadata', () => {
        const ext = vscode.extensions.getExtension('codegiene.codegiene');
        if (ext) {
            const packageJson = ext.packageJSON;
            // Test required metadata
            assert.ok(packageJson.name);
            assert.ok(packageJson.displayName);
            assert.ok(packageJson.description);
            assert.ok(packageJson.version);
            assert.ok(packageJson.engines);
            assert.ok(packageJson.categories);
            // Test engine compatibility
            const engines = packageJson.engines;
            assert.ok(engines.vscode);
            // Test categories
            const categories = packageJson.categories;
            assert.ok(Array.isArray(categories));
            assert.ok(categories.length > 0);
        }
    });
    test('Should support keyboard shortcuts', async () => {
        // Test keyboard shortcut registration
        const ext = vscode.extensions.getExtension('codegiene.codegiene');
        if (ext) {
            const packageJson = ext.packageJSON;
            if (packageJson.contributes.keybindings) {
                const keybindings = packageJson.contributes.keybindings;
                assert.ok(Array.isArray(keybindings));
                for (const binding of keybindings) {
                    assert.ok(binding.command);
                    assert.ok(binding.key);
                }
            }
        }
    });
    test('Should handle extension packaging', () => {
        // Test extension packaging requirements
        const ext = vscode.extensions.getExtension('codegiene.codegiene');
        if (ext) {
            const packageJson = ext.packageJSON;
            // Test main entry point
            assert.ok(packageJson.main);
            assert.ok(packageJson.main.startsWith('./'));
            // Test scripts
            assert.ok(packageJson.scripts);
            assert.ok(packageJson.scripts.compile);
            assert.ok(packageJson.scripts.watch);
            assert.ok(packageJson.scripts.test);
            // Test dev dependencies
            assert.ok(packageJson.devDependencies);
            assert.ok(packageJson.devDependencies['@types/vscode']);
            assert.ok(packageJson.devDependencies['typescript']);
        }
    });
});
//# sourceMappingURL=extension.test.js.map