import * as vscode from 'vscode';
import { AkshaPreviewManager } from '../providers/preview-provider.js';
import { isAkshaDocument } from '../utils/document.js';

export async function exportPdfCommand(previewManager: AkshaPreviewManager): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (editor && isAkshaDocument(editor.document)) {
    await previewManager.exportDocumentPdf(editor.document);
    return;
  }
  await previewManager.exportDocumentPdf();
}
