import * as path from 'node:path';
import * as vscode from 'vscode';
import { AkshaPreviewManager } from '../providers/preview-provider.js';
import { getDefaultPreviewTheme, getDefaultSvgUri, isAkshaDocument } from '../utils/document.js';
import { renderAkshaMultiDocument } from '../utils/renderer.js';

export async function exportSvgCommand(previewManager?: AkshaPreviewManager): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (previewManager) {
    await previewManager.exportLastSvg();
    return;
  }

  if (!editor || !isAkshaDocument(editor.document)) {
    void vscode.window.showInformationMessage('Open an `.ad` file to export as SVG.');
    return;
  }

  const theme = getDefaultPreviewTheme();
  const { items } = await renderAkshaMultiDocument(editor.document.getText(), {
    theme: theme === 'default' ? undefined : theme,
  });
  const diagrams = items.filter((it) => it.kind === 'diagram' && it.result);
  if (diagrams.length === 0) {
    void vscode.window.showWarningMessage('No Aksha diagram found in this `.ad` file.');
    return;
  }

  const chosen = diagrams[0];
  const suffix = diagrams.length > 1 ? `fig${chosen.index ?? 1}` : undefined;
  const target = await vscode.window.showSaveDialog({
    defaultUri: getDefaultSvgUri(editor.document.uri, suffix),
    filters: { 'SVG Vector Image': ['svg'] },
    title: 'Export Aksha Diagram as SVG',
  });

  if (!target) return;

  await vscode.workspace.fs.writeFile(target, Buffer.from(chosen.result!.svg, 'utf8'));
  const choice = await vscode.window.showInformationMessage(
    `Exported SVG to ${target.fsPath}`,
    'Reveal in Explorer',
    'Open File'
  );
  if (choice === 'Reveal in Explorer') {
    await vscode.commands.executeCommand('revealFileInOS', target);
  } else if (choice === 'Open File') {
    await vscode.env.openExternal(target);
  }
}
