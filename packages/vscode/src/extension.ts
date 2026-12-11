import type MarkdownIt from 'markdown-it';
import * as vscode from 'vscode';
import { markdownItAkshaDiagrams } from 'aksha-diagrams/markdown-it';
import { exportPdfCommand } from './commands/export-pdf.js';
import { exportPngCommand } from './commands/export-png.js';
import { exportSvgCommand } from './commands/export-svg.js';
import {
  openPreviewCommand,
  previewHtmlCommand,
  refreshPreviewCommand,
} from './commands/preview.js';
import { insertTemplateCommand } from './commands/template.js';
import { validateDocumentCommand } from './commands/validate.js';
import {
  AkshaCompletionProvider,
  AkshaSignatureHelpProvider,
} from './providers/completion-provider.js';
import {
  AkshaCodeActionProvider,
  AkshaDiagnosticProvider,
} from './providers/diagnostic-provider.js';
import { AkshaHoverProvider } from './providers/hover-provider.js';
import { AkshaPreviewManager } from './providers/preview-provider.js';
import { ensureVsCodeSvgDom } from './utils/renderer.js';

export function activate(context: vscode.ExtensionContext) {
  console.log('[Aksha Diagrams] Activating VS Code extension...');

  try {
    ensureVsCodeSvgDom(context.extensionPath);
  } catch (err) {
    console.error('[Aksha Diagrams] Failed to initialize svgdom during activation:', err);
  }

  const previewManager = new AkshaPreviewManager(context);
  const diagnosticProvider = new AkshaDiagnosticProvider();
  const selector: vscode.DocumentSelector = [
    { language: 'aksha', scheme: 'file' },
    { language: 'aksha', scheme: 'untitled' },
  ];

  const commandRegistrations: Array<[string, () => unknown]> = [
    ['aksha-diagrams.openPreview', () => openPreviewCommand(previewManager, false)],
    ['aksha-diagrams.openPreviewToSide', () => openPreviewCommand(previewManager, true)],
    ['aksha-diagrams.refreshPreview', () => refreshPreviewCommand(previewManager)],
    ['aksha-diagrams.exportSvg', () => exportSvgCommand(previewManager)],
    ['aksha-diagrams.exportPng', () => exportPngCommand(previewManager)],
    ['aksha-diagrams.exportPdf', () => exportPdfCommand(previewManager)],
    ['aksha-diagrams.validate', () => validateDocumentCommand(diagnosticProvider)],
    ['aksha-diagrams.insertTemplate', () => insertTemplateCommand()],
    ['aksha-diagrams.previewHtml', () => previewHtmlCommand(previewManager)],
  ];

  const registeredDisposables: vscode.Disposable[] = commandRegistrations.map(([id, handler]) => {
    console.log(`[Aksha Diagrams] Registering command: ${id}`);
    return vscode.commands.registerCommand(id, handler);
  });

  context.subscriptions.push(
    previewManager,
    diagnosticProvider,
    vscode.languages.registerCompletionItemProvider(
      selector,
      new AkshaCompletionProvider(),
      '(',
      ',',
      '=',
      ' ',
      '"'
    ),
    vscode.languages.registerSignatureHelpProvider(
      selector,
      new AkshaSignatureHelpProvider(),
      '(',
      ','
    ),
    vscode.languages.registerHoverProvider(selector, new AkshaHoverProvider()),
    vscode.languages.registerCodeActionsProvider(selector, new AkshaCodeActionProvider(), {
      providedCodeActionKinds: [vscode.CodeActionKind.QuickFix],
    }),
    ...registeredDisposables
  );

  console.log(
    `[Aksha Diagrams] Extension activated (${commandRegistrations.length} commands registered).`
  );

  // Official VS Code Markdown Preview integration using existing markdown-it plugin
  return {
    extendMarkdownIt(md: MarkdownIt) {
      ensureVsCodeSvgDom(context.extensionPath);
      return md.use(markdownItAkshaDiagrams);
    },
  };
}

export function deactivate(): void {
  console.log('[Aksha Diagrams] Extension deactivated.');
}
