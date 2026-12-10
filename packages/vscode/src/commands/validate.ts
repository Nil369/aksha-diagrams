import * as vscode from 'vscode';
import { AkshaDiagnosticProvider } from '../providers/diagnostic-provider.js';
import { isAkshaDocument } from '../utils/document.js';

export function validateDocumentCommand(diagnosticProvider: AkshaDiagnosticProvider): void {
  const editor = vscode.window.activeTextEditor;
  if (!editor || !isAkshaDocument(editor.document)) {
    void vscode.window.showInformationMessage('Open an `.ad` file to validate.');
    return;
  }

  const count = diagnosticProvider.update(editor.document);
  if (count === 0) {
    void vscode.window.showInformationMessage('Aksha Diagram validation passed with 0 issues.');
  } else {
    void vscode.window.showWarningMessage(
      `Aksha Diagram validation found ${count} issue${count === 1 ? '' : 's'}. Check the Problems panel.`
    );
  }
}
