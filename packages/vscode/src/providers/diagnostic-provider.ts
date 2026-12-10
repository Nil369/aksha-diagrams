import * as vscode from 'vscode';
import type { DiagnosticSeverity } from 'aksha-diagrams/language';
import { computeAkshaCodeActions, computeAkshaDiagnostics } from '../language/diagnostics.js';
import { isAkshaDocument, isDiagnosticsEnabled } from '../utils/document.js';

function mapSeverity(sev: DiagnosticSeverity): vscode.DiagnosticSeverity {
  switch (sev) {
    case 'error':
      return vscode.DiagnosticSeverity.Error;
    case 'warning':
      return vscode.DiagnosticSeverity.Warning;
    default:
      return vscode.DiagnosticSeverity.Information;
  }
}

export class AkshaDiagnosticProvider implements vscode.Disposable {
  private readonly collection: vscode.DiagnosticCollection;
  private readonly disposables: vscode.Disposable[] = [];

  constructor() {
    this.collection = vscode.languages.createDiagnosticCollection('aksha');

    this.disposables.push(
      this.collection,
      vscode.workspace.onDidOpenTextDocument((doc) => this.update(doc)),
      vscode.workspace.onDidChangeTextDocument((e) => this.update(e.document)),
      vscode.workspace.onDidSaveTextDocument((doc) => this.update(doc)),
      vscode.workspace.onDidCloseTextDocument((doc) => this.collection.delete(doc.uri)),
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration('aksha.diagnostics.enable')) {
          this.refreshAll();
        }
      })
    );

    this.refreshAll();
  }

  public refreshAll(): void {
    for (const doc of vscode.workspace.textDocuments) {
      this.update(doc);
    }
  }

  public update(doc: vscode.TextDocument): number {
    if (!isAkshaDocument(doc)) return 0;

    if (!isDiagnosticsEnabled()) {
      this.collection.delete(doc.uri);
      return 0;
    }

    const rawDiags = computeAkshaDiagnostics(doc.getText());
    const vsDiags = rawDiags.map((d) => {
      const lineIdx = Math.max(0, Math.min(d.line - 1, doc.lineCount - 1));
      const lineLen = doc.lineAt(lineIdx).text.length;
      const start = Math.max(0, Math.min(d.startCol, lineLen));
      const end = Math.max(start, Math.min(d.endCol, lineLen));
      const range = new vscode.Range(lineIdx, start, lineIdx, end);
      const diag = new vscode.Diagnostic(range, d.message, mapSeverity(d.severity));
      diag.source = 'aksha-diagrams';
      diag.code = d.code;
      return diag;
    });

    this.collection.set(doc.uri, vsDiags);
    return vsDiags.length;
  }

  dispose(): void {
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}

export class AkshaCodeActionProvider implements vscode.CodeActionProvider {
  provideCodeActions(document: vscode.TextDocument): vscode.CodeAction[] {
    if (!isAkshaDocument(document)) return [];
    const source = document.getText();
    const diags = computeAkshaDiagnostics(source);
    const items = computeAkshaCodeActions(source, diags);

    return items.map((item) => {
      const action = new vscode.CodeAction(item.title, vscode.CodeActionKind.QuickFix);
      const edit = new vscode.WorkspaceEdit();
      const lineIdx = Math.max(0, Math.min(item.line - 1, document.lineCount - 1));
      const range = new vscode.Range(lineIdx, item.startCol, lineIdx, item.endCol);
      edit.replace(document.uri, range, item.replacement);
      action.edit = edit;
      return action;
    });
  }
}
