import * as vscode from 'vscode';
import { AkshaPreviewManager } from '../providers/preview-provider.js';
import { isAkshaDocument } from '../utils/document.js';

export async function exportPngCommand(
  previewManager: AkshaPreviewManager
): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (editor && isAkshaDocument(editor.document)) {
    await previewManager.exportLastPng(editor.document);
    return;
  }
  await previewManager.exportLastPng();
}
