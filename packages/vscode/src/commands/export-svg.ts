import * as path from 'node:path';
import * as vscode from 'vscode';
import { AkshaPreviewManager } from '../providers/preview-provider.js';
import { getDefaultPreviewTheme, getDefaultSvgUri, isAkshaDocument } from '../utils/document.js';
import { renderAkshaDocument } from '../utils/renderer.js';

export async function exportSvgCommand(previewManager?: AkshaPreviewManager): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor || !isAkshaDocument(editor.document)) {
    if (previewManager) {
      await previewManager.exportLastSvg();
      return;
    }
    void vscode.window.showInformationMessage('Open an `.ad` file to export as SVG.');
    return;
  }

  const theme = getDefaultPreviewTheme();
  const { result } = await renderAkshaDocument(editor.document.getText(), {
    theme: theme === 'default' ? undefined : theme,
  });

  const target = await vscode.window.showSaveDialog({
    defaultUri: getDefaultSvgUri(editor.document.uri),
    filters: { 'SVG Vector Image': ['svg'] },
    title: 'Export Aksha Diagram as SVG',
  });

  if (!target) return;

  await vscode.workspace.fs.writeFile(target, Buffer.from(result.svg, 'utf8'));
  void vscode.window.showInformationMessage(`Exported ${path.basename(target.fsPath)}`);
}
