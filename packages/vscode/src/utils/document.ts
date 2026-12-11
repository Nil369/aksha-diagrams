import * as path from 'node:path';
import * as vscode from 'vscode';

export function isAkshaDocument(doc: vscode.TextDocument | undefined): doc is vscode.TextDocument {
  if (!doc) return false;
  return doc.languageId === 'aksha' || doc.fileName.toLowerCase().endsWith('.ad');
}

export function isHtmlDocument(doc: vscode.TextDocument | undefined): doc is vscode.TextDocument {
  if (!doc) return false;
  return doc.languageId === 'html' || /\.html?$/i.test(doc.fileName);
}

export function getDefaultSvgUri(docUri: vscode.Uri, suffix?: string): vscode.Uri {
  const parsed = path.parse(docUri.fsPath);
  const tag = suffix ? `-${suffix}` : '';
  return vscode.Uri.file(path.join(parsed.dir, `${parsed.name}${tag}.svg`));
}

export function getDefaultPngUri(docUri: vscode.Uri, suffix?: string): vscode.Uri {
  const parsed = path.parse(docUri.fsPath);
  const tag = suffix ? `-${suffix}` : '';
  return vscode.Uri.file(path.join(parsed.dir, `${parsed.name}${tag}.png`));
}

export function getDefaultPdfUri(docUri: vscode.Uri): vscode.Uri {
  const parsed = path.parse(docUri.fsPath);
  return vscode.Uri.file(path.join(parsed.dir, `${parsed.name}.pdf`));
}

export function getDefaultPreviewTheme(): string {
  return vscode.workspace.getConfiguration('aksha').get<string>('preview.defaultTheme', 'default');
}

export function isAutoRefreshEnabled(): boolean {
  return vscode.workspace.getConfiguration('aksha').get<boolean>('preview.autoRefresh', true);
}

export function getDebounceMs(): number {
  return vscode.workspace.getConfiguration('aksha').get<number>('preview.debounceMs', 180);
}

export function isDiagnosticsEnabled(): boolean {
  return vscode.workspace.getConfiguration('aksha').get<boolean>('diagnostics.enable', true);
}
