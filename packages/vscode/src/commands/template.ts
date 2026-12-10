import * as vscode from 'vscode';
import { DIAGRAM_TEMPLATES } from '../language/snippets.js';

export async function insertTemplateCommand(): Promise<void> {
  const picked = await vscode.window.showQuickPick(
    DIAGRAM_TEMPLATES.map((t) => ({
      label: t.label,
      description: t.domain,
      detail: t.description,
      template: t,
    })),
    {
      placeHolder: 'Select an Aksha Diagram template to insert',
      matchOnDescription: true,
      matchOnDetail: true,
    }
  );

  if (!picked) return;

  const editor = vscode.window.activeTextEditor;
  if (!editor) {
    const doc = await vscode.workspace.openTextDocument({
      language: 'aksha',
      content: picked.template.body,
    });
    await vscode.window.showTextDocument(doc);
    return;
  }

  await editor.edit((editBuilder) => {
    editBuilder.insert(editor.selection.active, picked.template.body);
  });
}
