import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Codegiene Extension Test Suite', () => {
    vscode.window.showInformationMessage('Start all tests.');

    test('Extension should be present', () => {
        assert.ok(vscode.extensions.getExtension('codegiene.codegiene'));
    });

    test('Should activate', async () => {
        const ext = vscode.extensions.getExtension('codegiene.codegiene');
        await ext?.activate();
        assert.ok(ext?.isActive);
    });

    test('Should register all commands', async () => {
        const commands = await vscode.commands.getCommands();
        assert.ok(commands.includes('codegiene.scanFile'));
        assert.ok(commands.includes('codegiene.scanWorkspace'));
        assert.ok(commands.includes('codegiene.showHealth'));
        assert.ok(commands.includes('codegiene.configure'));
    });
});
