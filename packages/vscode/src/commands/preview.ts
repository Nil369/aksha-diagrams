import * as vscode from 'vscode';
import { AkshaPreviewManager } from '../providers/preview-provider.js';
import { isAkshaDocument, isHtmlDocument } from '../utils/document.js';

export async function openPreviewCommand(
  previewManager: AkshaPreviewManager,
  beside: boolean
): Promise<void> {
  const editor =
    (vscode.window.activeTextEditor && isAkshaDocument(vscode.window.activeTextEditor.document)
      ? vscode.window.activeTextEditor
      : undefined) ??
    vscode.window.visibleTextEditors.find((e) => isAkshaDocument(e.document));

  if (!editor) {
    void vscode.window.showInformationMessage('Open an `.ad` Aksha Diagram file to preview it.');
    return;
  }
  const col = beside ? vscode.ViewColumn.Beside : vscode.ViewColumn.Active;
  await previewManager.openPreview(editor.document, col, 'ad');
}

export async function refreshPreviewCommand(
  previewManager: AkshaPreviewManager
): Promise<void> {
  await previewManager.refresh();
}

export async function previewHtmlCommand(
  previewManager: AkshaPreviewManager
): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor || !isHtmlDocument(editor.document)) {
    void vscode.window.showInformationMessage('Open an `.html` file containing Aksha `<pre class="language-ad">` or `<code class="language-ad">` blocks.');
    return;
  }
  await previewManager.openPreview(editor.document, vscode.ViewColumn.Beside, 'html');
}
