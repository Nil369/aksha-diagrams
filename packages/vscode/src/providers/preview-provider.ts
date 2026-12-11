import * as crypto from 'node:crypto';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { escapeHtml, renderInlineRichTextHtml } from 'aksha-diagrams';
import type { Diagnostic } from 'aksha-diagrams/language';
import {
  getDebounceMs,
  getDefaultPdfUri,
  getDefaultPngUri,
  getDefaultPreviewTheme,
  getDefaultSvgUri,
  isAkshaDocument,
  isAutoRefreshEnabled,
  isHtmlDocument,
} from '../utils/document.js';
import { buildPdfFromJpegPages, type PdfJpegPageInput } from '../utils/pdf.js';
import {
  renderAkshaMultiDocument,
  transformHtmlWithAkshaDiagrams,
} from '../utils/renderer.js';

type PreviewMode = 'ad' | 'html';

interface RenderedCard {
  index: number;
  svg: string;
  domain: string;
  theme: string;
  width: number;
  height: number;
  title?: string;
  caption?: string;
  startLine?: number;
}

export class AkshaPreviewManager implements vscode.Disposable {
  private panel: vscode.WebviewPanel | undefined;
  private targetUri: vscode.Uri | undefined;
  private mode: PreviewMode = 'ad';
  private themeOverride: string | undefined;
  private lastSvg = '';
  private renderedCards: RenderedCard[] = [];
  private pendingPngExport = false;
  private pendingPdfExport = false;
  private debounceTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly disposables: vscode.Disposable[] = [];

  constructor(private readonly context: vscode.ExtensionContext) {
    this.disposables.push(
      vscode.workspace.onDidChangeTextDocument((e) => {
        if (!this.panel || !isAutoRefreshEnabled()) return;
        if (this.targetUri && e.document.uri.toString() === this.targetUri.toString()) {
          this.scheduleUpdate(e.document);
        }
      }),
      vscode.window.onDidChangeActiveTextEditor((editor) => {
        if (!this.panel || !editor) return;
        if (this.mode === 'ad' && isAkshaDocument(editor.document)) {
          this.targetUri = editor.document.uri;
          void this.renderDocument(editor.document);
        } else if (this.mode === 'html' && isHtmlDocument(editor.document)) {
          this.targetUri = editor.document.uri;
          void this.renderDocument(editor.document);
        }
      })
    );
  }

  public async openPreview(
    document: vscode.TextDocument,
    viewColumn: vscode.ViewColumn,
    mode: PreviewMode = 'ad'
  ): Promise<void> {
    this.targetUri = document.uri;
    this.mode = mode;

    if (this.panel) {
      this.panel.reveal(viewColumn, true);
    } else {
      this.panel = vscode.window.createWebviewPanel(
        'akshaDiagramPreview',
        this.getPanelTitle(document, mode),
        viewColumn,
        {
          enableScripts: true,
          retainContextWhenHidden: true,
          localResourceRoots: [this.context.extensionUri],
        }
      );

      this.panel.iconPath = vscode.Uri.joinPath(this.context.extensionUri, 'media', 'icon.png');

      this.panel.onDidDispose(
        () => {
          this.panel = undefined;
          if (this.debounceTimer) clearTimeout(this.debounceTimer);
        },
        null,
        this.disposables
      );

      this.panel.webview.onDidReceiveMessage(
        async (msg: {
          type: string;
          theme?: string;
          line?: number;
          index?: number;
          svg?: string;
          dataBase64?: string;
          pages?: PdfJpegPageInput[];
          error?: string;
        }) => {
          if (msg.type === 'refresh') {
            await this.refresh();
          } else if (msg.type === 'setTheme') {
            this.themeOverride = msg.theme === 'auto' ? undefined : msg.theme;
            await this.refresh();
          } else if (msg.type === 'exportSvg') {
            await this.exportLastSvg(msg.index, msg.svg);
          } else if (msg.type === 'exportPdf') {
            await this.exportDocumentPdf();
          } else if (msg.type === 'savePng' && msg.dataBase64) {
            await this.savePngBase64(msg.dataBase64, msg.index);
          } else if (msg.type === 'savePdf' && Array.isArray(msg.pages)) {
            await this.savePdfPages(msg.pages);
          } else if (msg.type === 'copySuccess') {
            void vscode.window.showInformationMessage(
              msg.index ? `Copied SVG of Figure ${msg.index} to clipboard.` : 'Copied SVG to clipboard.'
            );
          } else if (msg.type === 'pngError') {
            void vscode.window.showErrorMessage(`PNG export failed: ${msg.error ?? 'Unknown error'}`);
          } else if (msg.type === 'pdfError') {
            void vscode.window.showErrorMessage(`PDF export failed: ${msg.error ?? 'Unknown error'}`);
          } else if (msg.type === 'revealLine' && typeof msg.line === 'number' && this.targetUri) {
            const doc = await vscode.workspace.openTextDocument(this.targetUri);
            const editor = await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
            const lineIdx = Math.max(0, Math.min(msg.line - 1, doc.lineCount - 1));
            const pos = new vscode.Position(lineIdx, 0);
            editor.selection = new vscode.Selection(pos, pos);
            editor.revealRange(new vscode.Range(pos, pos), vscode.TextEditorRevealType.InCenter);
          }
        },
        null,
        this.disposables
      );
    }

    await this.renderDocument(document);
  }

  public async refresh(): Promise<void> {
    if (!this.targetUri) {
      const active = vscode.window.activeTextEditor?.document;
      if (active) {
        this.targetUri = active.uri;
        this.mode = isHtmlDocument(active) ? 'html' : 'ad';
      } else {
        return;
      }
    }
    const doc = await vscode.workspace.openTextDocument(this.targetUri);
    await this.renderDocument(doc);
  }

  private async ensureRenderedCards(): Promise<void> {
    if (this.renderedCards.length === 0 && this.targetUri) {
      const doc = await vscode.workspace.openTextDocument(this.targetUri);
      const activeTheme = this.themeOverride ?? getDefaultPreviewTheme();
      const { items } = await renderAkshaMultiDocument(doc.getText(), {
        theme: activeTheme === 'default' ? undefined : activeTheme,
      });
      this.renderedCards = items
        .filter((it) => it.kind === 'diagram' && it.result)
        .map((it) => ({
          index: it.index ?? 1,
          svg: it.result!.svg,
          domain: it.result!.domain,
          theme: it.result!.theme,
          width: it.result!.width,
          height: it.result!.height,
          title: it.title ?? it.result!.meta.title,
          caption: it.caption ?? it.result!.meta.caption,
          startLine: it.startLine,
        }));
      this.lastSvg = this.renderedCards[0]?.svg ?? '';
    }
  }

  public async exportLastSvg(cardIndex?: number, inlineSvg?: string): Promise<void> {
    await this.ensureRenderedCards();

    let svgToExport = inlineSvg;
    let exportIndex = cardIndex;

    if (!svgToExport && typeof exportIndex === 'number') {
      svgToExport = this.renderedCards.find((c) => c.index === exportIndex)?.svg;
    }

    if (!svgToExport && this.renderedCards.length > 1) {
      const picks = [
        ...this.renderedCards.map((c) => ({
          label: `Figure ${c.index}${c.title ? `: ${c.title}` : ''}`,
          description: `${c.domain} · ${c.width}×${c.height}`,
          detail: c.caption,
          cardIndex: c.index,
          all: false,
        })),
        {
          label: `$(files) Export all ${this.renderedCards.length} figures as separate SVGs...`,
          description: 'Saves each figure canvas cleanly to a chosen folder',
          detail: undefined as string | undefined,
          cardIndex: 0,
          all: true,
        },
      ];
      const picked = await vscode.window.showQuickPick(picks, {
        placeHolder: 'Select which diagram canvas to export as SVG',
      });
      if (!picked) return;
      if (picked.all) {
        const folders = await vscode.window.showOpenDialog({
          canSelectFiles: false,
          canSelectFolders: true,
          canSelectMany: false,
          openLabel: 'Export All SVGs Here',
        });
        if (!folders || folders.length === 0) return;
        const baseName = this.targetUri
          ? path.parse(this.targetUri.fsPath).name
          : 'aksha-diagram';
        for (const card of this.renderedCards) {
          const outUri = vscode.Uri.file(
            path.join(folders[0].fsPath, `${baseName}-fig${card.index}.svg`)
          );
          await vscode.workspace.fs.writeFile(outUri, Buffer.from(card.svg, 'utf8'));
        }
        void this.notifyExportSuccess(
          `Exported ${this.renderedCards.length} SVG files to ${folders[0].fsPath}`,
          folders[0],
          true
        );
        return;
      }
      exportIndex = picked.cardIndex;
      svgToExport = this.renderedCards.find((c) => c.index === exportIndex)?.svg;
    }

    if (!svgToExport) {
      svgToExport = this.lastSvg;
    }
    if (!svgToExport) {
      void vscode.window.showWarningMessage('No Aksha diagram SVG available to export.');
      return;
    }

    const suffix =
      this.renderedCards.length > 1 && typeof exportIndex === 'number'
        ? `fig${exportIndex}`
        : undefined;
    const defaultUri = this.targetUri ? getDefaultSvgUri(this.targetUri, suffix) : undefined;
    const target = await vscode.window.showSaveDialog({
      defaultUri,
      filters: { 'SVG Image': ['svg'] },
      title: exportIndex
        ? `Export Figure ${exportIndex} as SVG`
        : 'Export Aksha Diagram as SVG',
    });
    if (!target) return;

    await vscode.workspace.fs.writeFile(target, Buffer.from(svgToExport, 'utf8'));
    void this.notifyExportSuccess(`Exported SVG to ${target.fsPath}`, target);
  }

  public async exportLastPng(document?: vscode.TextDocument): Promise<void> {
    if (document) {
      this.targetUri = document.uri;
      this.mode = 'ad';
    }
    if (!this.panel) {
      if (!document && !this.targetUri) {
        void vscode.window.showWarningMessage('Open an `.ad` file to export as PNG.');
        return;
      }
      const doc = document ?? (await vscode.workspace.openTextDocument(this.targetUri!));
      this.pendingPngExport = true;
      await this.openPreview(doc, vscode.ViewColumn.Beside, 'ad');
      return;
    }
    if (document && this.panel) {
      this.pendingPngExport = true;
      await this.renderDocument(document);
      return;
    }
    if (this.renderedCards.length > 1) {
      const picked = await vscode.window.showQuickPick(
        this.renderedCards.map((c) => ({
          label: `Figure ${c.index}${c.title ? `: ${c.title}` : ''}`,
          description: `${c.domain} · ${c.width}×${c.height}`,
          detail: c.caption,
          cardIndex: c.index,
        })),
        { placeHolder: 'Select which diagram canvas to export as PNG' }
      );
      if (!picked) return;
      await this.panel.webview.postMessage({ type: 'requestPngExport', index: picked.cardIndex });
      return;
    }
    await this.panel.webview.postMessage({ type: 'requestPngExport', index: 1 });
  }

  private async savePngBase64(dataBase64: string, cardIndex?: number): Promise<void> {
    const suffix =
      this.renderedCards.length > 1 && typeof cardIndex === 'number'
        ? `fig${cardIndex}`
        : undefined;
    const defaultUri = this.targetUri ? getDefaultPngUri(this.targetUri, suffix) : undefined;
    const target = await vscode.window.showSaveDialog({
      defaultUri,
      filters: { 'PNG Image': ['png'] },
      title: cardIndex ? `Export Figure ${cardIndex} as PNG` : 'Export Aksha Diagram as PNG',
    });
    if (!target) return;

    const buf = Buffer.from(dataBase64, 'base64');
    await vscode.workspace.fs.writeFile(target, buf);
    void this.notifyExportSuccess(`Exported PNG to ${target.fsPath}`, target);
  }

  public async exportDocumentPdf(document?: vscode.TextDocument): Promise<void> {
    if (document) {
      this.targetUri = document.uri;
      this.mode = 'ad';
    }
    if (!this.panel) {
      if (!document && !this.targetUri) {
        void vscode.window.showWarningMessage('Open an `.ad` file to export as PDF.');
        return;
      }
      const doc = document ?? (await vscode.workspace.openTextDocument(this.targetUri!));
      this.pendingPdfExport = true;
      await this.openPreview(doc, vscode.ViewColumn.Beside, 'ad');
      return;
    }
    if (document && this.panel) {
      this.pendingPdfExport = true;
      await this.renderDocument(document);
      return;
    }
    await this.panel.webview.postMessage({ type: 'requestPdfExport' });
  }

  private async savePdfPages(pages: PdfJpegPageInput[]): Promise<void> {
    const defaultUri = this.targetUri ? getDefaultPdfUri(this.targetUri) : undefined;
    const target = await vscode.window.showSaveDialog({
      defaultUri,
      filters: { 'PDF Document': ['pdf'] },
      title: 'Export Whole .ad Document as PDF',
    });
    if (!target) return;

    const pdfBytes = buildPdfFromJpegPages(pages);
    await vscode.workspace.fs.writeFile(target, pdfBytes);
    void this.notifyExportSuccess(
      `Exported ${pages.length}-page PDF to ${target.fsPath}`,
      target
    );
  }

  private async notifyExportSuccess(
    message: string,
    target: vscode.Uri,
    isFolder = false
  ): Promise<void> {
    const actions = isFolder ? ['Open Folder'] : ['Reveal in Explorer', 'Open File'];
    const choice = await vscode.window.showInformationMessage(message, ...actions);
    if (choice === 'Reveal in Explorer') {
      await vscode.commands.executeCommand('revealFileInOS', target);
    } else if (choice === 'Open File' || choice === 'Open Folder') {
      await vscode.env.openExternal(target);
    }
  }

  private scheduleUpdate(document: vscode.TextDocument): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    const delay = getDebounceMs();
    this.debounceTimer = setTimeout(() => {
      void this.renderDocument(document);
    }, delay);
  }

  private getPanelTitle(document: vscode.TextDocument, mode: PreviewMode): string {
    const base = path.basename(document.fileName);
    return mode === 'html' ? `HTML Preview: ${base}` : `Preview: ${base}`;
  }

  private async renderDocument(document: vscode.TextDocument): Promise<void> {
    if (!this.panel) return;
    this.panel.title = this.getPanelTitle(document, this.mode);

    const nonce = crypto.randomBytes(16).toString('base64');
    const cspSource = this.panel.webview.cspSource;
    const activeTheme = this.themeOverride ?? getDefaultPreviewTheme();

    if (this.mode === 'html') {
      try {
        const transformed = await transformHtmlWithAkshaDiagrams(document.getText(), {
          theme: activeTheme === 'default' ? undefined : activeTheme,
        });
        this.panel.webview.html = this.buildHtmlPreviewDocument(
          transformed.html,
          transformed.count,
          transformed.errors,
          nonce,
          cspSource
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.panel.webview.html = this.buildErrorWebview(msg, nonce, cspSource);
      }
      return;
    }

    try {
      const { items, diagnostics } = await renderAkshaMultiDocument(document.getText(), {
        theme: activeTheme === 'default' ? undefined : activeTheme,
      });

      const diagramItems = items.filter((it) => it.kind === 'diagram' && it.result);
      const proseItems = items.filter((it) => it.kind === 'prose' && it.prose);

      this.renderedCards = diagramItems.map((it) => ({
        index: it.index ?? 1,
        svg: it.result!.svg,
        domain: it.result!.domain,
        theme: it.result!.theme,
        width: it.result!.width,
        height: it.result!.height,
        title: it.title ?? it.result!.meta.title,
        caption: it.caption ?? it.result!.meta.caption,
        startLine: it.startLine,
      }));
      this.lastSvg = this.renderedCards[0]?.svg ?? '';

      const shouldAutoExportPng = this.pendingPngExport;
      const shouldAutoExportPdf = this.pendingPdfExport;
      this.pendingPngExport = false;
      this.pendingPdfExport = false;

      if (this.renderedCards.length === 1 && proseItems.length === 0) {
        const card = this.renderedCards[0];
        this.panel.webview.html = this.buildDiagramWebview(
          card.svg,
          card.domain,
          card.theme,
          card.width,
          card.height,
          card.title,
          card.caption,
          diagnostics,
          this.themeOverride ?? 'auto',
          shouldAutoExportPng,
          shouldAutoExportPdf,
          nonce,
          cspSource
        );
      } else {
        this.panel.webview.html = this.buildMultiDiagramWebview(
          items,
          diagnostics,
          this.themeOverride ?? 'auto',
          shouldAutoExportPng,
          shouldAutoExportPdf,
          nonce,
          cspSource
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.panel.webview.html = this.buildErrorWebview(msg, nonce, cspSource);
    }
  }

  private getStageBackground(theme: string): string {
    if (theme === 'light') return '#ffffff';
    if (theme === 'paper') return '#fffbeb';
    if (theme === 'blueprint') return '#0c2d57';
    if (theme === 'dark') return '#0f172a';
    return 'var(--surface)';
  }

  private buildDiagHtml(diagnostics: Diagnostic[]): string {
    const errorDiags = diagnostics.filter((d) => d.severity === 'error' || d.severity === 'warning');
    return errorDiags.length > 0
      ? `<div class="diag-banner">
          <strong>${errorDiags.length} diagnostic${errorDiags.length === 1 ? '' : 's'}:</strong>
          <ul>${errorDiags
            .slice(0, 6)
            .map(
              (d) =>
                `<li><button type="button" class="diag-link" data-line="${d.line}">Line ${d.line}</button> [${escapeHtml(d.severity)}] ${escapeHtml(d.message)}</li>`
            )
            .join('')}</ul>
        </div>`
      : '';
  }

  private buildDiagramWebview(
    svg: string,
    domain: string,
    theme: string,
    width: number,
    height: number,
    title: string | undefined,
    caption: string | undefined,
    diagnostics: Diagnostic[],
    selectedTheme: string,
    autoExportPng: boolean,
    autoExportPdf: boolean,
    nonce: string,
    cspSource: string
  ): string {
    const diagHtml = this.buildDiagHtml(diagnostics);

    const themeOptions = ['auto', 'default', 'light', 'dark', 'blueprint', 'paper']
      .map(
        (t) =>
          `<option value="${t}"${selectedTheme === t ? ' selected' : ''}>Theme: ${t}</option>`
      )
      .join('');

    const stageTitleHtml = title
      ? `<div class="stage-title">${renderInlineRichTextHtml(title)}</div>`
      : '';
    const stageCaptionHtml = caption
      ? `<figcaption class="stage-caption">${renderInlineRichTextHtml(caption)}</figcaption>`
      : '';

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src ${cspSource} data: blob:;" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Aksha Diagram Preview</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: var(--vscode-editor-background, #0f172a);
      --fg: var(--vscode-editor-foreground, #e2e8f0);
      --border: var(--vscode-panel-border, rgba(148,163,184,0.28));
      --surface: var(--vscode-editorWidget-background, rgba(30,41,59,0.75));
      --accent: var(--vscode-button-background, #7c3aed);
      --accent-fg: var(--vscode-button-foreground, #ffffff);
      --muted: var(--vscode-descriptionForeground, #94a3b8);
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: var(--bg);
      color: var(--fg);
      font-family: var(--vscode-font-family, system-ui, sans-serif);
      display: flex;
      flex-direction: column;
    }
    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
      z-index: 10;
    }
    .toolbar-group {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .badge {
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid var(--border);
      color: var(--muted);
    }
    button, select {
      background: var(--vscode-dropdown-background, #1e293b);
      color: var(--vscode-dropdown-foreground, var(--fg));
      border: 1px solid var(--vscode-dropdown-border, var(--border));
      border-radius: 5px;
      padding: 4px 9px;
      font-size: 12px;
      cursor: pointer;
    }
    button {
      background: transparent;
      color: var(--fg);
      border-color: var(--border);
    }
    select option {
      background-color: var(--vscode-dropdown-listBackground, var(--vscode-dropdown-background, #1e293b));
      color: var(--vscode-dropdown-foreground, #f1f5f9);
    }
    body.vscode-light select {
      background: var(--vscode-dropdown-background, #ffffff);
      color: var(--vscode-dropdown-foreground, #0f172a);
    }
    body.vscode-light select option {
      background-color: var(--vscode-dropdown-listBackground, var(--vscode-dropdown-background, #ffffff));
      color: var(--vscode-dropdown-foreground, #0f172a);
    }
    button:hover, select:hover {
      border-color: var(--accent);
    }
    button.primary {
      background: var(--accent);
      color: var(--accent-fg);
      border-color: transparent;
    }
    .diag-banner {
      background: rgba(239, 68, 68, 0.12);
      border-bottom: 1px solid rgba(239, 68, 68, 0.35);
      padding: 6px 12px;
      font-size: 12px;
      max-height: 110px;
      overflow-y: auto;
    }
    .diag-banner ul {
      margin: 4px 0 0 16px;
      padding: 0;
    }
    .diag-link {
      border: none;
      padding: 0 4px;
      text-decoration: underline;
      color: #60a5fa;
      font-size: 12px;
    }
    .viewport {
      flex: 1;
      position: relative;
      overflow: hidden;
      cursor: grab;
      background-image: radial-gradient(rgba(148,163,184,0.22) 1px, transparent 1px);
      background-size: 20px 20px;
    }
    .viewport.dragging {
      cursor: grabbing;
    }
    .stage {
      position: absolute;
      top: 50%;
      left: 50%;
      transform-origin: center center;
      margin: 0;
      background: ${this.getStageBackground(theme)};
      border: 1px solid var(--border);
      border-radius: 10px;
      box-shadow: 0 10px 32px rgba(0,0,0,0.22);
      padding: 14px;
    }
    .stage-title {
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 8px;
      text-align: center;
      color: ${theme === 'light' || theme === 'paper' ? '#0f172a' : '#f1f5f9'};
    }
    .stage svg:not(.ad-inline-math) {
      display: block;
      width: ${width}px;
      height: ${height}px;
      max-width: none;
    }
    .ad-inline-math {
      display: inline-block;
      width: auto;
      max-width: none;
      overflow: visible;
      pointer-events: none;
    }
    .ad-inline-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.88em;
      padding: 1px 5px;
      border-radius: 4px;
      background: rgba(148, 163, 184, 0.16);
      border: 1px solid var(--border);
    }
    .stage-caption {
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px dashed ${theme === 'light' || theme === 'paper' ? 'rgba(100,116,139,0.35)' : 'rgba(148,163,184,0.28)'};
      font-size: 12.5px;
      line-height: 1.4;
      font-style: italic;
      text-align: center;
      max-width: ${width}px;
      color: ${theme === 'light' || theme === 'paper' ? '#475569' : '#cbd5e1'};
    }
    .zoom-readout {
      min-width: 48px;
      text-align: center;
      font-size: 12px;
      color: var(--muted);
    }
    .anatomy-hud {
      position: fixed;
      left: 14px;
      bottom: 14px;
      z-index: 25;
      max-width: min(560px, calc(100vw - 28px));
      padding: 6px 11px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: color-mix(in srgb, var(--surface) 92%, transparent);
      backdrop-filter: blur(8px);
      font-size: 12px;
      line-height: 1.35;
      color: var(--fg);
      box-shadow: 0 4px 16px rgba(0,0,0,0.2);
      display: none;
    }
    .anatomy-hud.is-visible { display: block; }
    .anatomy-hud em { color: var(--muted); margin-left: 4px; }
    .anatomy-hud .hud-layer {
      display: inline-block;
      margin-left: 6px;
      padding: 1px 6px;
      border-radius: 999px;
      font-size: 10px;
      text-transform: uppercase;
      background: rgba(59,130,246,0.18);
      color: #60a5fa;
    }
    .ad-anatomy-target.is-active-hover .ad-anatomy-hit {
      fill: rgba(245, 158, 11, 0.28);
      stroke: #f59e0b;
      stroke-width: 2;
    }
  </style>
</head>
<body>
  <header class="toolbar">
    <div class="toolbar-group">
      <span class="badge">${escapeHtml(domain)}</span>
      <span class="badge">${width}×${height}</span>
      <select id="themeSelect" aria-label="Preview Theme">${themeOptions}</select>
    </div>
    <div class="toolbar-group">
      <button type="button" id="toggleLabelsBtn" title="Toggle Anatomical Labels" style="display:none;">Labels: On</button>
      <button type="button" id="zoomOutBtn" title="Zoom Out">-</button>
      <span class="zoom-readout" id="zoomLabel">100%</span>
      <button type="button" id="zoomInBtn" title="Zoom In">+</button>
      <button type="button" id="fitBtn" title="Fit to Screen">Fit</button>
      <button type="button" id="resetBtn" title="Reset Zoom & Pan">100%</button>
      <button type="button" id="fullscreenBtn" title="Toggle Fullscreen">Fullscreen</button>
      <button type="button" id="refreshBtn" title="Refresh Preview">Refresh</button>
      <button type="button" id="copyBtn" title="Copy SVG to Clipboard">Copy SVG</button>
      <button type="button" id="exportPngBtn" title="Export PNG">Export PNG</button>
      <button type="button" id="exportPdfBtn" title="Export Document as PDF">Export PDF</button>
      <button type="button" class="primary" id="exportBtn" title="Export SVG">Export SVG</button>
    </div>
  </header>
  ${diagHtml}
  <main class="viewport" id="viewport">
    <figure class="stage" id="stage">${stageTitleHtml}${svg}${stageCaptionHtml}</figure>
    <div class="anatomy-hud" id="anatomyHud"></div>
  </main>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    const viewport = document.getElementById('viewport');
    const stage = document.getElementById('stage');
    const zoomLabel = document.getElementById('zoomLabel');

    let scale = 1;
    let panX = 0;
    let panY = 0;
    let dragging = false;
    let startX = 0;
    let startY = 0;

    function applyTransform() {
      stage.style.transform = 'translate(calc(-50% + ' + panX + 'px), calc(-50% + ' + panY + 'px)) scale(' + scale + ')';
      zoomLabel.textContent = Math.round(scale * 100) + '%';
    }

    function fitToScreen() {
      const vw = viewport.clientWidth - 40;
      const vh = viewport.clientHeight - 40;
      const sw = stage.offsetWidth || ${width};
      const sh = stage.offsetHeight || ${height};
      scale = Math.max(0.2, Math.min(3, Math.min(vw / sw, vh / sh)));
      panX = 0;
      panY = 0;
      applyTransform();
    }

    document.getElementById('zoomInBtn').addEventListener('click', () => {
      scale = Math.min(5, scale * 1.18);
      applyTransform();
    });
    document.getElementById('zoomOutBtn').addEventListener('click', () => {
      scale = Math.max(0.15, scale / 1.18);
      applyTransform();
    });
    document.getElementById('fitBtn').addEventListener('click', fitToScreen);
    document.getElementById('resetBtn').addEventListener('click', () => {
      scale = 1;
      panX = 0;
      panY = 0;
      applyTransform();
    });
    document.getElementById('fullscreenBtn').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
    document.getElementById('refreshBtn').addEventListener('click', () => {
      vscode.postMessage({ type: 'refresh' });
    });
    document.getElementById('copyBtn').addEventListener('click', async () => {
      const svgEl = stage.querySelector('svg');
      if (!svgEl) return;
      const serialized = new XMLSerializer().serializeToString(svgEl);
      try {
        await navigator.clipboard.writeText(serialized);
        vscode.postMessage({ type: 'copySuccess', index: 1 });
      } catch {}
    });

    // Interactive Anatomy HUD & Label Toggle
    const toggleLabelsBtn = document.getElementById('toggleLabelsBtn');
    const anatomyHud = document.getElementById('anatomyHud');
    const svgRoot = stage.querySelector('svg');
    const hasAnatomy = Boolean(svgRoot && svgRoot.querySelector('.ad-anatomy-root'));
    if (hasAnatomy && svgRoot && toggleLabelsBtn && anatomyHud) {
      let labelsOn = true;
      let pinnedId = null;
      toggleLabelsBtn.style.display = '';
      anatomyHud.textContent = 'Hover or click an anatomical structure to inspect';
      anatomyHud.classList.add('is-visible');

      toggleLabelsBtn.addEventListener('click', () => {
        labelsOn = !labelsOn;
        toggleLabelsBtn.textContent = labelsOn ? 'Labels: On' : 'Labels: Off';
        svgRoot.querySelectorAll('.ad-anatomy-callouts, .ad-anatomy-legend, .ad-bio-callout').forEach((el) => {
          el.style.display = labelsOn ? '' : 'none';
        });
      });

      const showStructure = (id) => {
        svgRoot.querySelectorAll('[data-structure-id]').forEach((el) => {
          const sid = el.getAttribute('data-structure-id');
          const match = Boolean(id && sid === id);
          el.classList.toggle('is-active-hover', match);
          el.style.opacity = id ? (match ? '1' : '0.4') : '';
        });
        if (!id) {
          anatomyHud.textContent = 'Hover or click an anatomical structure to inspect';
          return;
        }
        const m = svgRoot.querySelector('[data-structure-id="' + CSS.escape(id) + '"]');
        if (!m) return;
        const lbl = m.getAttribute('data-label') || id;
        const sci = m.getAttribute('data-scientific');
        const layer = m.getAttribute('data-layer');
        const desc = m.getAttribute('data-description');
        anatomyHud.innerHTML = '';
        const strong = document.createElement('strong');
        strong.textContent = lbl;
        anatomyHud.appendChild(strong);
        if (sci && sci !== lbl) {
          const em = document.createElement('em');
          em.textContent = '(' + sci + ')';
          anatomyHud.appendChild(em);
        }
        if (layer) {
          const tag = document.createElement('span');
          tag.className = 'hud-layer';
          tag.textContent = layer;
          anatomyHud.appendChild(tag);
        }
        if (desc) {
          anatomyHud.appendChild(document.createTextNode(' — ' + desc));
        }
      };

      svgRoot.addEventListener('mouseover', (e) => {
        if (pinnedId) return;
        const target = e.target && e.target.closest ? e.target.closest('[data-structure-id]') : null;
        if (target) showStructure(target.getAttribute('data-structure-id'));
      });
      svgRoot.addEventListener('mouseleave', () => {
        if (!pinnedId) showStructure(null);
      });
      svgRoot.addEventListener('click', (e) => {
        const target = e.target && e.target.closest ? e.target.closest('[data-structure-id]') : null;
        if (!target) { pinnedId = null; showStructure(null); return; }
        const id = target.getAttribute('data-structure-id');
        pinnedId = pinnedId === id ? null : id;
        showStructure(pinnedId);
      });
    }
    window.addEventListener('resize', fitToScreen);
    document.getElementById('exportBtn').addEventListener('click', () => {
      vscode.postMessage({ type: 'exportSvg', index: 1 });
    });
    document.getElementById('exportPngBtn').addEventListener('click', () => {
      void exportPngNow();
    });
    document.getElementById('exportPdfBtn').addEventListener('click', () => {
      void exportSinglePdfNow();
    });
    document.getElementById('themeSelect').addEventListener('change', (e) => {
      vscode.postMessage({ type: 'setTheme', theme: e.target.value });
    });

    async function exportPngNow() {
      try {
        const svgEl = stage.querySelector('svg');
        if (!svgEl) {
          vscode.postMessage({ type: 'pngError', error: 'No SVG element found in preview.' });
          return;
        }
        const vb = svgEl.viewBox && svgEl.viewBox.baseVal;
        const w = Math.max(1, Math.round((vb && vb.width > 0 ? vb.width : ${width}) || 600));
        const h = Math.max(1, Math.round((vb && vb.height > 0 ? vb.height : ${height}) || 380));
        const activeTheme = '${escapeHtml(theme)}';
        const isDarkBody = document.body.classList.contains('vscode-dark') || document.body.classList.contains('vscode-high-contrast');
        const palettes = {
          light: { fg: '#0f172a', bg: '#ffffff', muted: '#475569', surface: '#f8fafc', border: '#cbd5e1', grid: 'rgba(148,163,184,0.25)', accent: '#2563eb', accent2: '#7c3aed' },
          dark: { fg: '#f1f5f9', bg: '#0f172a', muted: '#94a3b8', surface: '#1e293b', border: '#334155', grid: 'rgba(148,163,184,0.2)', accent: '#60a5fa', accent2: '#a78bfa' },
          blueprint: { fg: '#e0f2fe', bg: '#0c2d57', muted: '#93c5fd', surface: 'rgba(56,189,248,0.12)', border: 'rgba(125,211,252,0.5)', grid: 'rgba(125,211,252,0.18)', accent: '#38bdf8', accent2: '#fde047' },
          paper: { fg: '#1c1917', bg: '#fffbeb', muted: '#57534e', surface: '#fef3c7', border: '#d6d3d1', grid: '#e7e5e4', accent: '#b45309', accent2: '#1d4ed8' }
        };
        const pal = palettes[activeTheme] || (isDarkBody ? palettes.dark : palettes.light);
        const clone = svgEl.cloneNode(true);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('width', String(w));
        clone.setAttribute('height', String(h));
        if (!clone.getAttribute('viewBox')) {
          clone.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        }
        const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
        styleEl.textContent = ':root, svg { --ad-fg:' + pal.fg + '; --ad-bg:' + pal.bg + '; --ad-muted:' + pal.muted + '; --ad-surface:' + pal.surface + '; --ad-border:' + pal.border + '; --ad-grid:' + pal.grid + '; --ad-accent:' + pal.accent + '; --ad-accent-2:' + pal.accent2 + '; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }';
        clone.insertBefore(styleEl, clone.firstChild);

        const svgStr = new XMLSerializer().serializeToString(clone);
        const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const scaleFactor = 2;
        await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = w * scaleFactor;
            canvas.height = h * scaleFactor;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              URL.revokeObjectURL(url);
              reject(new Error('Canvas 2D context unavailable'));
              return;
            }
            ctx.fillStyle = pal.bg;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.scale(scaleFactor, scaleFactor);
            ctx.drawImage(img, 0, 0, w, h);
            URL.revokeObjectURL(url);
            const dataUrl = canvas.toDataURL('image/png');
            const base64 = dataUrl.replace(/^data:image\\/png;base64,/, '');
            vscode.postMessage({ type: 'savePng', dataBase64: base64 });
            resolve();
          };
          img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('SVG rasterization failed'));
          };
          img.src = url;
        });
      } catch (err) {
        vscode.postMessage({ type: 'pngError', error: err && err.message ? err.message : String(err) });
      }
    }

    async function exportSinglePdfNow() {
      try {
        const svgEl = stage.querySelector('svg');
        if (!svgEl) {
          vscode.postMessage({ type: 'pdfError', error: 'No SVG found in preview.' });
          return;
        }
        const vb = svgEl.viewBox && svgEl.viewBox.baseVal;
        const w = Math.max(1, Math.round((vb && vb.width > 0 ? vb.width : ${width}) || 600));
        const h = Math.max(1, Math.round((vb && vb.height > 0 ? vb.height : ${height}) || 380));
        const activeTheme = '${escapeHtml(theme)}';
        const palettes = {
          light: { fg: '#0f172a', bg: '#ffffff', muted: '#475569', surface: '#f8fafc', border: '#cbd5e1', grid: 'rgba(148,163,184,0.25)', accent: '#2563eb', accent2: '#7c3aed' },
          dark: { fg: '#f1f5f9', bg: '#0f172a', muted: '#94a3b8', surface: '#1e293b', border: '#334155', grid: 'rgba(148,163,184,0.2)', accent: '#60a5fa', accent2: '#a78bfa' },
          blueprint: { fg: '#e0f2fe', bg: '#0c2d57', muted: '#93c5fd', surface: 'rgba(56,189,248,0.12)', border: 'rgba(125,211,252,0.5)', grid: 'rgba(125,211,252,0.18)', accent: '#38bdf8', accent2: '#fde047' },
          paper: { fg: '#1c1917', bg: '#fffbeb', muted: '#57534e', surface: '#fef3c7', border: '#d6d3d1', grid: '#e7e5e4', accent: '#b45309', accent2: '#1d4ed8' }
        };
        const pal = palettes[activeTheme] || palettes.light;
        const clone = svgEl.cloneNode(true);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('width', String(w));
        clone.setAttribute('height', String(h));
        if (!clone.getAttribute('viewBox')) clone.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
        styleEl.textContent = ':root, svg { --ad-fg:' + pal.fg + '; --ad-bg:' + pal.bg + '; --ad-muted:' + pal.muted + '; --ad-surface:' + pal.surface + '; --ad-border:' + pal.border + '; --ad-grid:' + pal.grid + '; --ad-accent:' + pal.accent + '; --ad-accent-2:' + pal.accent2 + '; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }';
        clone.insertBefore(styleEl, clone.firstChild);

        const svgStr = new XMLSerializer().serializeToString(clone);
        const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const pw = 1190, ph = 1684, margin = 90;
        const titleText = ${JSON.stringify(title ?? '')};
        const captionText = ${JSON.stringify(caption ?? '')};

        await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = pw;
            canvas.height = ph;
            const ctx = canvas.getContext('2d');
            if (!ctx) { URL.revokeObjectURL(url); reject(new Error('Canvas 2D unavailable')); return; }
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, pw, ph);
            let y = margin;
            if (titleText) {
              ctx.fillStyle = '#0f172a';
              ctx.font = '700 34px system-ui, Segoe UI, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(titleText, pw / 2, y + 32, pw - margin * 2);
              y += 64;
            }
            const maxW = pw - margin * 2;
            const maxH = ph - y - margin - (captionText ? 90 : 40);
            const fit = Math.min(maxW / w, maxH / h, 2.5);
            const dw = Math.round(w * fit);
            const dh = Math.round(h * fit);
            const dx = Math.round((pw - dw) / 2);
            ctx.fillStyle = pal.bg;
            ctx.fillRect(dx - 8, y - 8, dw + 16, dh + 16);
            ctx.drawImage(img, dx, y, dw, dh);
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(dx - 8, y - 8, dw + 16, dh + 16);
            y += dh + 28;
            if (captionText) {
              ctx.fillStyle = '#475569';
              ctx.font = 'italic 22px system-ui, Segoe UI, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(captionText, pw / 2, y + 20, pw - margin * 2);
            }
            ctx.fillStyle = '#94a3b8';
            ctx.font = '18px system-ui, Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('Page 1 of 1 · Aksha Diagrams Studio', pw / 2, ph - 36);
            URL.revokeObjectURL(url);
            const jpegB64 = canvas.toDataURL('image/jpeg', 0.94).replace(/^data:image\\/jpeg;base64,/, '');
            vscode.postMessage({ type: 'savePdf', pages: [{ dataBase64: jpegB64, pixelWidth: pw, pixelHeight: ph }] });
            resolve();
          };
          img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('SVG rasterization failed')); };
          img.src = url;
        });
      } catch (err) {
        vscode.postMessage({ type: 'pdfError', error: err && err.message ? err.message : String(err) });
      }
    }

    window.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'requestPngExport') {
        void exportPngNow();
      } else if (event.data && event.data.type === 'requestPdfExport') {
        void exportSinglePdfNow();
      }
    });

    if (${autoExportPng ? 'true' : 'false'}) {
      setTimeout(() => {
        void exportPngNow();
      }, 60);
    }
    if (${autoExportPdf ? 'true' : 'false'}) {
      setTimeout(() => {
        void exportSinglePdfNow();
      }, 80);
    }

    document.querySelectorAll('.diag-link').forEach((btn) => {
      btn.addEventListener('click', () => {
        vscode.postMessage({ type: 'revealLine', line: Number(btn.getAttribute('data-line')) });
      });
    });

    viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      scale = Math.max(0.15, Math.min(5, scale * factor));
      applyTransform();
    }, { passive: false });

    viewport.addEventListener('mousedown', (e) => {
      dragging = true;
      startX = e.clientX - panX;
      startY = e.clientY - panY;
      viewport.classList.add('dragging');
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      panX = e.clientX - startX;
      panY = e.clientY - startY;
      applyTransform();
    });
    window.addEventListener('mouseup', () => {
      dragging = false;
      viewport.classList.remove('dragging');
    });

    fitToScreen();
  </script>
</body>
</html>`;
  }

  private buildMultiDiagramWebview(
    items: Awaited<ReturnType<typeof renderAkshaMultiDocument>>['items'],
    diagnostics: Diagnostic[],
    selectedTheme: string,
    autoExportPng: boolean,
    autoExportPdf: boolean,
    nonce: string,
    cspSource: string
  ): string {
    const diagHtml = this.buildDiagHtml(diagnostics);
    const themeOptions = ['auto', 'default', 'light', 'dark', 'blueprint', 'paper']
      .map(
        (t) =>
          `<option value="${t}"${selectedTheme === t ? ' selected' : ''}>Theme: ${t}</option>`
      )
      .join('');

    const diagramCount = items.filter((it) => it.kind === 'diagram').length;

    const blocksHtml = items
      .map((item) => {
        if (item.kind === 'prose' && item.prose) {
          const p = item.prose;
          const richHtml = renderInlineRichTextHtml(p.text);
          if (p.kind === 'h1') {
            return `<h1 class="doc-h1" data-prose-kind="h1" data-reveal-line="${p.line}" title="Jump to line ${p.line}">${richHtml}</h1>`;
          }
          if (p.kind === 'h2' || p.kind === 'section') {
            return `<h2 class="doc-h2" data-prose-kind="${p.kind}" data-reveal-line="${p.line}" title="Jump to line ${p.line}">${richHtml}</h2>`;
          }
          if (p.kind === 'h3' || p.kind === 'heading') {
            return `<h3 class="doc-h3" data-prose-kind="${p.kind}" data-reveal-line="${p.line}" title="Jump to line ${p.line}">${richHtml}</h3>`;
          }
          if (p.kind === 'h4') {
            return `<h4 class="doc-h4" data-prose-kind="h4" data-reveal-line="${p.line}" title="Jump to line ${p.line}">${richHtml}</h4>`;
          }
          if (p.kind === 'divider') {
            return `<hr class="doc-divider" data-prose-kind="divider" data-reveal-line="${p.line}" title="Jump to line ${p.line}" />`;
          }
          if (p.kind === 'note') {
            return `<aside class="doc-note" data-prose-kind="note" data-reveal-line="${p.line}" title="Jump to line ${p.line}"><strong>Note:</strong> ${richHtml}</aside>`;
          }
          return `<p class="doc-p" data-prose-kind="p" data-reveal-line="${p.line}" title="Jump to line ${p.line}">${richHtml}</p>`;
        }
        if (item.kind === 'diagram' && item.result) {
          const res = item.result;
          const idx = item.index ?? 1;
          const title = item.title ?? res.meta.title;
          const caption = item.caption ?? res.meta.caption;
          const bg = this.getStageBackground(res.theme);
          const isLightCard = res.theme === 'light' || res.theme === 'paper';
          return `<figure class="diagram-card" id="card-${idx}" data-index="${idx}" data-theme="${escapeHtml(res.theme)}" data-width="${res.width}" data-height="${res.height}">
            <div class="card-header">
              <div class="card-meta">
                <button type="button" class="badge badge-link" data-reveal-line="${item.startLine ?? 1}" title="Jump to Line ${item.startLine ?? 1}">Fig. ${idx}</button>
                ${title ? `<span class="card-title">${renderInlineRichTextHtml(title)}</span>` : ''}
                <span class="badge">${escapeHtml(res.domain)}</span>
                <span class="badge">${escapeHtml(res.theme)}</span>
                <span class="badge">${res.width}×${res.height}</span>
              </div>
              <div class="card-actions">
                <button type="button" class="card-btn inspect-btn" data-index="${idx}" title="Inspect Figure ${idx} in Zoom Canvas">Inspect</button>
                <button type="button" class="card-btn copy-btn" data-index="${idx}" title="Copy Figure ${idx} SVG">Copy</button>
                <button type="button" class="card-btn png-btn" data-index="${idx}" title="Export Figure ${idx} as PNG">PNG ↓</button>
                <button type="button" class="card-btn primary svg-btn" data-index="${idx}" title="Export Figure ${idx} as SVG">SVG ↓</button>
              </div>
            </div>
            <div class="card-stage ${isLightCard ? 'is-light-surface' : ''}" style="background:${bg};">
              <div class="card-svg-wrap">${res.svg}</div>
              <div class="card-anatomy-hud"></div>
            </div>
            ${caption ? `<figcaption class="card-caption">${renderInlineRichTextHtml(caption)}</figcaption>` : ''}
          </figure>`;
        }
        return '';
      })
      .join('\n');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src ${cspSource} data: blob:;" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Aksha Document Preview</title>
  <style>
    :root {
      color-scheme: light dark;
      --bg: var(--vscode-editor-background, #0f172a);
      --fg: var(--vscode-editor-foreground, #e2e8f0);
      --border: var(--vscode-panel-border, rgba(148,163,184,0.28));
      --surface: var(--vscode-editorWidget-background, rgba(30,41,59,0.75));
      --accent: var(--vscode-button-background, #7c3aed);
      --accent-fg: var(--vscode-button-foreground, #ffffff);
      --muted: var(--vscode-descriptionForeground, #94a3b8);
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: var(--bg);
      color: var(--fg);
      font-family: var(--vscode-font-family, system-ui, sans-serif);
      display: flex;
      flex-direction: column;
    }
    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 12px;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      flex-wrap: wrap;
      z-index: 20;
    }
    .toolbar-group {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .badge {
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid var(--border);
      color: var(--muted);
      background: transparent;
    }
    .badge-link {
      cursor: pointer;
      color: var(--fg);
      font-weight: 600;
    }
    button, select {
      background: var(--vscode-dropdown-background, #1e293b);
      color: var(--vscode-dropdown-foreground, var(--fg));
      border: 1px solid var(--vscode-dropdown-border, var(--border));
      border-radius: 5px;
      padding: 4px 9px;
      font-size: 12px;
      cursor: pointer;
    }
    button {
      background: transparent;
      color: var(--fg);
      border-color: var(--border);
    }
    select option {
      background-color: var(--vscode-dropdown-listBackground, var(--vscode-dropdown-background, #1e293b));
      color: var(--vscode-dropdown-foreground, #f1f5f9);
    }
    body.vscode-light select {
      background: var(--vscode-dropdown-background, #ffffff);
      color: var(--vscode-dropdown-foreground, #0f172a);
    }
    body.vscode-light select option {
      background-color: var(--vscode-dropdown-listBackground, var(--vscode-dropdown-background, #ffffff));
      color: var(--vscode-dropdown-foreground, #0f172a);
    }
    button:hover, select:hover { border-color: var(--accent); }
    button.primary {
      background: var(--accent);
      color: var(--accent-fg);
      border-color: transparent;
    }
    .diag-banner {
      background: rgba(239, 68, 68, 0.12);
      border-bottom: 1px solid rgba(239, 68, 68, 0.35);
      padding: 6px 12px;
      font-size: 12px;
      max-height: 110px;
      overflow-y: auto;
    }
    .diag-banner ul { margin: 4px 0 0 16px; padding: 0; }
    .diag-link {
      border: none;
      padding: 0 4px;
      text-decoration: underline;
      color: #60a5fa;
      font-size: 12px;
    }
    .notebook-viewport {
      flex: 1;
      overflow-y: auto;
      padding: 20px 18px 44px;
      background-image: radial-gradient(rgba(148,163,184,0.18) 1px, transparent 1px);
      background-size: 20px 20px;
    }
    .notebook-flow {
      max-width: 1040px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .doc-h1 {
      margin: 8px 0 4px;
      padding-bottom: 8px;
      border-bottom: 2px solid var(--border);
      font-size: 25px;
      font-weight: 800;
      letter-spacing: -0.02em;
      cursor: pointer;
    }
    .doc-h2, .doc-section {
      margin: 10px 0 2px;
      padding-bottom: 6px;
      border-bottom: 1px solid var(--border);
      font-size: 20px;
      font-weight: 700;
      cursor: pointer;
    }
    .doc-h3, .doc-heading {
      margin: 6px 0 0;
      font-size: 16.5px;
      font-weight: 650;
      color: var(--fg);
      cursor: pointer;
    }
    .doc-h4 {
      margin: 4px 0 0;
      font-size: 14.5px;
      font-weight: 600;
      color: var(--muted);
      cursor: pointer;
    }
    .doc-note {
      padding: 10px 14px;
      border-left: 3px solid var(--accent);
      border-radius: 0 8px 8px 0;
      background: var(--surface);
      font-size: 13.5px;
      line-height: 1.55;
      cursor: pointer;
    }
    .doc-p, .doc-prose {
      margin: 2px 0 4px;
      font-size: 14px;
      line-height: 1.65;
      color: var(--fg);
      cursor: pointer;
    }
    .doc-divider {
      width: 100%;
      border: none;
      border-top: 1.5px solid var(--border);
      margin: 12px 0;
      cursor: pointer;
    }
    .diagram-card {
      margin: 0;
      border: 1px solid var(--border);
      border-radius: 10px;
      background: var(--surface);
      box-shadow: 0 8px 26px rgba(0, 0, 0, 0.16);
      overflow: hidden;
    }
    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
      padding: 8px 12px;
      border-bottom: 1px solid var(--border);
      background: color-mix(in srgb, var(--surface) 88%, transparent);
    }
    .card-meta, .card-actions {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .card-title {
      font-size: 13px;
      font-weight: 600;
      margin: 0 4px 0 2px;
    }
    .card-btn {
      padding: 3px 8px;
      font-size: 11.5px;
    }
    .card-stage {
      padding: 16px;
      display: flex;
      flex-direction: column;
      align-items: center;
      overflow-x: auto;
    }
    .card-svg-wrap {
      display: flex;
      justify-content: center;
      max-width: 100%;
    }
    .card-svg-wrap svg:not(.ad-inline-math) {
      display: block;
      max-width: 100%;
      height: auto;
    }
    .ad-inline-math {
      display: inline-block;
      width: auto;
      max-width: none;
      overflow: visible;
      pointer-events: none;
    }
    .ad-display-math {
      display: block;
      margin: 6px auto;
      text-align: center;
    }
    .ad-inline-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.88em;
      padding: 1px 5px;
      border-radius: 4px;
      background: rgba(148, 163, 184, 0.16);
      border: 1px solid var(--border);
    }
    .card-caption {
      padding: 9px 14px;
      border-top: 1px solid var(--border);
      font-size: 12.5px;
      font-style: italic;
      color: var(--muted);
      text-align: center;
      background: color-mix(in srgb, var(--surface) 92%, transparent);
    }
    .card-anatomy-hud {
      margin-top: 8px;
      padding: 5px 10px;
      border-radius: 6px;
      border: 1px solid rgba(148,163,184,0.3);
      font-size: 11.5px;
      display: none;
    }
    .card-stage.is-light-surface .card-anatomy-hud { color: #0f172a; background: rgba(241,245,249,0.9); }
    .card-anatomy-hud.is-visible { display: inline-block; }
    .ad-anatomy-target.is-active-hover .ad-anatomy-hit {
      fill: rgba(245, 158, 11, 0.28);
      stroke: #f59e0b;
      stroke-width: 2;
    }
    .focus-overlay {
      position: fixed;
      inset: 0;
      z-index: 50;
      background: color-mix(in srgb, var(--bg) 96%, transparent);
      display: none;
      flex-direction: column;
    }
    .focus-overlay.open { display: flex; }
    .focus-viewport {
      flex: 1;
      position: relative;
      overflow: hidden;
      cursor: grab;
      background-image: radial-gradient(rgba(148,163,184,0.22) 1px, transparent 1px);
      background-size: 20px 20px;
    }
    .focus-viewport.dragging { cursor: grabbing; }
    .focus-stage {
      position: absolute;
      top: 50%;
      left: 50%;
      transform-origin: center center;
      padding: 14px;
      border-radius: 10px;
      box-shadow: 0 12px 36px rgba(0,0,0,0.3);
    }
    .zoom-readout {
      min-width: 44px;
      text-align: center;
      font-size: 12px;
      color: var(--muted);
    }
  </style>
</head>
<body>
  <header class="toolbar">
    <div class="toolbar-group">
      <span class="badge">${diagramCount} diagram${diagramCount === 1 ? '' : 's'}</span>
      <select id="themeSelect" aria-label="Preview Theme">${themeOptions}</select>
    </div>
    <div class="toolbar-group">
      <button type="button" id="toggleLabelsBtn" style="display:none;">Labels: On</button>
      <button type="button" id="zoomOutBtn" title="Shrink Canvases">-</button>
      <span class="zoom-readout" id="zoomLabel">100%</span>
      <button type="button" id="zoomInBtn" title="Enlarge Canvases">+</button>
      <button type="button" id="resetBtn" title="Reset Canvas Scale">100%</button>
      <button type="button" id="fullscreenBtn" title="Toggle Fullscreen">Fullscreen</button>
      <button type="button" id="refreshBtn" title="Refresh Preview">Refresh</button>
      <button type="button" id="exportPngBtn" title="Export PNG...">Export PNG</button>
      <button type="button" id="exportPdfBtn" title="Export Whole Document as PDF">Export PDF</button>
      <button type="button" class="primary" id="exportBtn" title="Export SVG...">Export SVG</button>
    </div>
  </header>
  ${diagHtml}
  <main class="notebook-viewport" id="notebookViewport">
    <div class="notebook-flow" id="notebookFlow">
      ${blocksHtml}
    </div>
  </main>

  <div class="focus-overlay" id="focusOverlay" aria-hidden="true">
    <div class="toolbar">
      <div class="toolbar-group">
        <span class="badge" id="focusTitle">Inspect Figure</span>
      </div>
      <div class="toolbar-group">
        <button type="button" id="focusZoomOut">-</button>
        <span class="zoom-readout" id="focusZoomLabel">100%</span>
        <button type="button" id="focusZoomIn">+</button>
        <button type="button" id="focusFit">Fit</button>
        <button type="button" id="focusPng">PNG ↓</button>
        <button type="button" class="primary" id="focusSvg">SVG ↓</button>
        <button type="button" id="focusClose">Close (Esc)</button>
      </div>
    </div>
    <div class="focus-viewport" id="focusViewport">
      <div class="focus-stage" id="focusStage"></div>
    </div>
  </div>

  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    let docScale = 1;
    const zoomLabel = document.getElementById('zoomLabel');

    function applyDocScale() {
      zoomLabel.textContent = Math.round(docScale * 100) + '%';
      document.querySelectorAll('.diagram-card').forEach((card) => {
        const w = Number(card.getAttribute('data-width') || 600);
        const svg = card.querySelector('.card-svg-wrap svg');
        if (svg) {
          svg.style.width = Math.round(w * docScale) + 'px';
          svg.style.maxWidth = docScale > 1 ? 'none' : '100%';
          svg.style.height = 'auto';
        }
      });
    }

    document.getElementById('zoomInBtn').addEventListener('click', () => {
      docScale = Math.min(2.5, docScale * 1.15);
      applyDocScale();
    });
    document.getElementById('zoomOutBtn').addEventListener('click', () => {
      docScale = Math.max(0.4, docScale / 1.15);
      applyDocScale();
    });
    document.getElementById('resetBtn').addEventListener('click', () => {
      docScale = 1;
      applyDocScale();
    });
    document.getElementById('fullscreenBtn').addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
    document.getElementById('refreshBtn').addEventListener('click', () => {
      vscode.postMessage({ type: 'refresh' });
    });
    document.getElementById('themeSelect').addEventListener('change', (e) => {
      vscode.postMessage({ type: 'setTheme', theme: e.target.value });
    });
    document.getElementById('exportBtn').addEventListener('click', () => {
      vscode.postMessage({ type: 'exportSvg' });
    });
    document.getElementById('exportPngBtn').addEventListener('click', () => {
      void exportCardPng(1);
    });
    document.getElementById('exportPdfBtn').addEventListener('click', () => {
      void exportWholeDocumentPdfNow();
    });

    document.querySelectorAll('[data-reveal-line], .diag-link').forEach((el) => {
      el.addEventListener('click', () => {
        const line = Number(el.getAttribute('data-reveal-line') || el.getAttribute('data-line'));
        if (line > 0) vscode.postMessage({ type: 'revealLine', line });
      });
    });

    const isDarkBody = document.body.classList.contains('vscode-dark') || document.body.classList.contains('vscode-high-contrast');
    const palettes = {
      light: { fg: '#0f172a', bg: '#ffffff', muted: '#475569', surface: '#f8fafc', border: '#cbd5e1', grid: 'rgba(148,163,184,0.25)', accent: '#2563eb', accent2: '#7c3aed' },
      dark: { fg: '#f1f5f9', bg: '#0f172a', muted: '#94a3b8', surface: '#1e293b', border: '#334155', grid: 'rgba(148,163,184,0.2)', accent: '#60a5fa', accent2: '#a78bfa' },
      blueprint: { fg: '#e0f2fe', bg: '#0c2d57', muted: '#93c5fd', surface: 'rgba(56,189,248,0.12)', border: 'rgba(125,211,252,0.5)', grid: 'rgba(125,211,252,0.18)', accent: '#38bdf8', accent2: '#fde047' },
      paper: { fg: '#1c1917', bg: '#fffbeb', muted: '#57534e', surface: '#fef3c7', border: '#d6d3d1', grid: '#e7e5e4', accent: '#b45309', accent2: '#1d4ed8' }
    };

    function serializeCardSvg(index) {
      const card = document.getElementById('card-' + index);
      if (!card) return null;
      const svgEl = card.querySelector('.card-svg-wrap svg');
      if (!svgEl) return null;
      const vb = svgEl.viewBox && svgEl.viewBox.baseVal;
      const w = Math.max(1, Math.round((vb && vb.width > 0 ? vb.width : Number(card.getAttribute('data-width'))) || 600));
      const h = Math.max(1, Math.round((vb && vb.height > 0 ? vb.height : Number(card.getAttribute('data-height'))) || 380));
      const cardTheme = card.getAttribute('data-theme') || 'light';
      const clone = svgEl.cloneNode(true);
      clone.removeAttribute('style');
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', String(w));
      clone.setAttribute('height', String(h));
      if (!clone.getAttribute('viewBox')) clone.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      return { clone, w, h, cardTheme };
    }

    async function exportCardPng(index) {
      try {
        const info = serializeCardSvg(index);
        if (!info) {
          vscode.postMessage({ type: 'pngError', error: 'No SVG found for Figure ' + index });
          return;
        }
        const pal = palettes[info.cardTheme] || (isDarkBody ? palettes.dark : palettes.light);
        const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
        styleEl.textContent = ':root, svg { --ad-fg:' + pal.fg + '; --ad-bg:' + pal.bg + '; --ad-muted:' + pal.muted + '; --ad-surface:' + pal.surface + '; --ad-border:' + pal.border + '; --ad-grid:' + pal.grid + '; --ad-accent:' + pal.accent + '; --ad-accent-2:' + pal.accent2 + '; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }';
        info.clone.insertBefore(styleEl, info.clone.firstChild);

        const svgStr = new XMLSerializer().serializeToString(info.clone);
        const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const scaleFactor = 2;
        await new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = info.w * scaleFactor;
            canvas.height = info.h * scaleFactor;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              URL.revokeObjectURL(url);
              reject(new Error('Canvas 2D context unavailable'));
              return;
            }
            ctx.fillStyle = pal.bg;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.scale(scaleFactor, scaleFactor);
            ctx.drawImage(img, 0, 0, info.w, info.h);
            URL.revokeObjectURL(url);
            const dataUrl = canvas.toDataURL('image/png');
            const base64 = dataUrl.replace(/^data:image\\/png;base64,/, '');
            vscode.postMessage({ type: 'savePng', dataBase64: base64, index });
            resolve();
          };
          img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error('SVG rasterization failed'));
          };
          img.src = url;
        });
      } catch (err) {
        vscode.postMessage({ type: 'pngError', error: err && err.message ? err.message : String(err) });
      }
    }

    document.querySelectorAll('.svg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const index = Number(btn.getAttribute('data-index'));
        vscode.postMessage({ type: 'exportSvg', index });
      });
    });

    document.querySelectorAll('.png-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const index = Number(btn.getAttribute('data-index'));
        void exportCardPng(index);
      });
    });

    document.querySelectorAll('.copy-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const index = Number(btn.getAttribute('data-index'));
        const info = serializeCardSvg(index);
        if (!info) return;
        const svgStr = new XMLSerializer().serializeToString(info.clone);
        try {
          await navigator.clipboard.writeText(svgStr);
          const orig = btn.textContent;
          btn.textContent = 'Copied!';
          setTimeout(() => { btn.textContent = orig; }, 1200);
          vscode.postMessage({ type: 'copySuccess', index });
        } catch {}
      });
    });

    // Per-card Anatomy HUD & Global Label Toggle
    const toggleLabelsBtn = document.getElementById('toggleLabelsBtn');
    const anatomyRoots = document.querySelectorAll('.ad-anatomy-root');
    if (anatomyRoots.length > 0 && toggleLabelsBtn) {
      let labelsOn = true;
      toggleLabelsBtn.style.display = '';
      toggleLabelsBtn.addEventListener('click', () => {
        labelsOn = !labelsOn;
        toggleLabelsBtn.textContent = labelsOn ? 'Labels: On' : 'Labels: Off';
        document.querySelectorAll('.ad-anatomy-callouts, .ad-anatomy-legend, .ad-bio-callout').forEach((el) => {
          el.style.display = labelsOn ? '' : 'none';
        });
      });

      document.querySelectorAll('.diagram-card').forEach((card) => {
        const svgEl = card.querySelector('.card-svg-wrap svg');
        const hud = card.querySelector('.card-anatomy-hud');
        if (!svgEl || !svgEl.querySelector('.ad-anatomy-root') || !hud) return;
        hud.textContent = 'Hover or click an anatomical structure to inspect';
        hud.classList.add('is-visible');
        let pinnedId = null;

        const updateHud = (id) => {
          svgEl.querySelectorAll('[data-structure-id]').forEach((el) => {
            const match = Boolean(id && el.getAttribute('data-structure-id') === id);
            el.classList.toggle('is-active-hover', match);
            el.style.opacity = id ? (match ? '1' : '0.4') : '';
          });
          if (!id) {
            hud.textContent = 'Hover or click an anatomical structure to inspect';
            return;
          }
          const m = svgEl.querySelector('[data-structure-id="' + CSS.escape(id) + '"]');
          if (!m) return;
          const lbl = m.getAttribute('data-label') || id;
          const desc = m.getAttribute('data-description');
          hud.textContent = lbl + (desc ? ' — ' + desc : '');
        };

        svgEl.addEventListener('mouseover', (e) => {
          if (pinnedId) return;
          const target = e.target && e.target.closest ? e.target.closest('[data-structure-id]') : null;
          if (target) updateHud(target.getAttribute('data-structure-id'));
        });
        svgEl.addEventListener('mouseleave', () => {
          if (!pinnedId) updateHud(null);
        });
        svgEl.addEventListener('click', (e) => {
          const target = e.target && e.target.closest ? e.target.closest('[data-structure-id]') : null;
          if (!target) { pinnedId = null; updateHud(null); return; }
          const id = target.getAttribute('data-structure-id');
          pinnedId = pinnedId === id ? null : id;
          updateHud(pinnedId);
        });
      });
    }

    // Focus/Inspect modal for individual diagram zooming & panning
    const focusOverlay = document.getElementById('focusOverlay');
    const focusViewport = document.getElementById('focusViewport');
    const focusStage = document.getElementById('focusStage');
    const focusZoomLabel = document.getElementById('focusZoomLabel');
    const focusTitle = document.getElementById('focusTitle');
    let focusIndex = 1;
    let fScale = 1, fPanX = 0, fPanY = 0, fDrag = false, fStartX = 0, fStartY = 0;

    function applyFocusTransform() {
      focusStage.style.transform = 'translate(calc(-50% + ' + fPanX + 'px), calc(-50% + ' + fPanY + 'px)) scale(' + fScale + ')';
      focusZoomLabel.textContent = Math.round(fScale * 100) + '%';
    }

    function fitFocus() {
      const card = document.getElementById('card-' + focusIndex);
      const cw = Number(card?.getAttribute('data-width') || 600);
      const ch = Number(card?.getAttribute('data-height') || 380);
      const vw = focusViewport.clientWidth - 48;
      const vh = focusViewport.clientHeight - 48;
      fScale = Math.max(0.2, Math.min(3.5, Math.min(vw / cw, vh / ch)));
      fPanX = 0; fPanY = 0;
      applyFocusTransform();
    }

    function openFocus(index) {
      focusIndex = index;
      const card = document.getElementById('card-' + index);
      const svgEl = card?.querySelector('.card-svg-wrap svg');
      if (!card || !svgEl) return;
      const cardTheme = card.getAttribute('data-theme') || 'light';
      const bgMap = { light: '#ffffff', paper: '#fffbeb', blueprint: '#0c2d57', dark: '#0f172a' };
      focusStage.style.background = bgMap[cardTheme] || '#ffffff';
      focusStage.innerHTML = '';
      const clone = svgEl.cloneNode(true);
      clone.removeAttribute('style');
      focusStage.appendChild(clone);
      const titleEl = card.querySelector('.card-title');
      focusTitle.textContent = 'Figure ' + index + (titleEl ? ': ' + titleEl.textContent : '');
      focusOverlay.classList.add('open');
      fitFocus();
    }

    document.querySelectorAll('.inspect-btn').forEach((btn) => {
      btn.addEventListener('click', () => openFocus(Number(btn.getAttribute('data-index'))));
    });
    document.getElementById('focusClose').addEventListener('click', () => focusOverlay.classList.remove('open'));
    document.getElementById('focusZoomIn').addEventListener('click', () => { fScale = Math.min(5, fScale * 1.18); applyFocusTransform(); });
    document.getElementById('focusZoomOut').addEventListener('click', () => { fScale = Math.max(0.15, fScale / 1.18); applyFocusTransform(); });
    document.getElementById('focusFit').addEventListener('click', fitFocus);
    document.getElementById('focusSvg').addEventListener('click', () => vscode.postMessage({ type: 'exportSvg', index: focusIndex }));
    document.getElementById('focusPng').addEventListener('click', () => void exportCardPng(focusIndex));
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && focusOverlay.classList.contains('open')) {
        focusOverlay.classList.remove('open');
      }
    });
    focusViewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      fScale = Math.max(0.15, Math.min(5, fScale * (e.deltaY < 0 ? 1.1 : 0.9)));
      applyFocusTransform();
    }, { passive: false });
    focusViewport.addEventListener('mousedown', (e) => {
      fDrag = true; fStartX = e.clientX - fPanX; fStartY = e.clientY - fPanY;
      focusViewport.classList.add('dragging');
    });
    window.addEventListener('mousemove', (e) => {
      if (!fDrag) return;
      fPanX = e.clientX - fStartX; fPanY = e.clientY - fStartY;
      applyFocusTransform();
    });
    window.addEventListener('mouseup', () => {
      fDrag = false; focusViewport.classList.remove('dragging');
    });

    function richFontForToken(atom, style) {
      if (atom.code) {
        return (style.weight >= 700 ? '600 ' : '400 ') + Math.round(style.size * 0.9) + 'px ui-monospace, Consolas, monospace';
      }
      const w = atom.bold ? Math.max(700, style.weight) : style.weight;
      const it = atom.italic || style.italic ? 'italic ' : '';
      return it + w + ' ' + style.size + 'px system-ui, Segoe UI, sans-serif';
    }

    async function rasterizeInlineMathSvg(svgEl, color) {
      const clone = svgEl.cloneNode(true);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      const vbAttr = clone.getAttribute('viewBox') || '0 -700 1000 900';
      const vb = vbAttr.trim().split(/\\s+/).map(Number);
      const wEx = parseFloat(clone.getAttribute('width') || '2') || 2;
      const hEx = parseFloat(clone.getAttribute('height') || '1.5') || 1.5;
      const vAlignMatch = (clone.getAttribute('style') || '').match(/vertical-align:\\s*([-\\d.]+)ex/);
      const vAlignEx = vAlignMatch ? parseFloat(vAlignMatch[1]) : -(vb[1] + vb[3]) / 442;
      const pxScale = 64;
      clone.setAttribute('width', String(Math.max(4, Math.ceil(wEx * pxScale))));
      clone.setAttribute('height', String(Math.max(4, Math.ceil(hEx * pxScale))));
      const col = color || '#1e293b';
      clone.style.color = col;
      clone.setAttribute('color', col);
      clone.setAttribute('fill', col);
      clone.setAttribute('stroke', col);
      const svgStr = new XMLSerializer().serializeToString(clone);
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => { URL.revokeObjectURL(url); resolve(im); };
        im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Inline math rasterization failed')); };
        im.src = url;
      });
      return { img, wEx, hEx, vAlignEx };
    }

    async function collectRichPdfTokens(rootEl, baseSize, baseWeight, baseItalic, color, prefixText) {
      const tokens = [];
      const exPx = baseSize * 0.49;

      const pushText = (txt, flags) => {
        const parts = String(txt || '').split(/(\\s+)/);
        for (const part of parts) {
          if (!part) continue;
          if (/^\\s+$/.test(part)) {
            if (tokens.length > 0 && tokens[tokens.length - 1].kind !== 'space' && tokens[tokens.length - 1].kind !== 'br') {
              tokens.push({ kind: 'space' });
            }
          } else {
            tokens.push({ kind: 'word', text: part, bold: flags.bold, italic: flags.italic, code: flags.code });
          }
        }
      };

      if (prefixText) {
        pushText(prefixText, { bold: false, italic: false, code: false });
      }

      const walk = async (node, flags) => {
        if (!node) return;
        if (node.nodeType === 3) {
          pushText(node.nodeValue || '', flags);
          return;
        }
        if (node.nodeType !== 1) return;
        const tag = (node.nodeName || '').toUpperCase();
        if (tag === 'BR') {
          tokens.push({ kind: 'br' });
          return;
        }
        if (tag === 'SVG' || (node.classList && node.classList.contains('ad-inline-math'))) {
          try {
            const m = await rasterizeInlineMathSvg(node, color);
            tokens.push({
              kind: 'math',
              img: m.img,
              w: m.wEx * exPx,
              h: m.hEx * exPx,
              vAlignPx: m.vAlignEx * exPx,
            });
          } catch {
            const alt = node.getAttribute && node.getAttribute('aria-label');
            if (alt) pushText(alt, flags);
          }
          return;
        }
        const nextFlags = {
          bold: flags.bold || tag === 'STRONG' || tag === 'B',
          italic: flags.italic || tag === 'EM' || tag === 'I',
          code: flags.code || tag === 'CODE',
        };
        for (const ch of Array.from(node.childNodes)) {
          await walk(ch, nextFlags);
        }
      };

      await walk(rootEl, { bold: baseWeight >= 700, italic: baseItalic, code: false });
      while (tokens.length > 0 && tokens[tokens.length - 1].kind === 'space') {
        tokens.pop();
      }
      return tokens;
    }

    function wrapRichPdfLines(ctx, tokens, style, maxWidth) {
      // Group consecutive non-space atoms into indivisible clusters (keeps punctuation attached to formulas)
      const seq = [];
      let curCluster = [];
      const flushCluster = () => {
        if (curCluster.length > 0) {
          seq.push({ kind: 'cluster', atoms: curCluster });
          curCluster = [];
        }
      };
      for (const tok of tokens) {
        if (tok.kind === 'space' || tok.kind === 'br') {
          flushCluster();
          seq.push(tok);
        } else {
          curCluster.push(tok);
        }
      }
      flushCluster();

      ctx.font = (style.italic ? 'italic ' : '') + style.weight + ' ' + style.size + 'px system-ui, Segoe UI, sans-serif';
      const spaceW = ctx.measureText(' ').width;
      const lines = [];
      let curAtoms = [];
      let curW = 0;

      const measureCluster = (atoms) => {
        let total = 0;
        for (const a of atoms) {
          if (a.kind === 'math') {
            total += a.w;
          } else {
            ctx.font = richFontForToken(a, style);
            total += ctx.measureText(a.text).width + (a.code ? 6 : 0);
          }
        }
        return total;
      };

      for (const item of seq) {
        if (item.kind === 'br') {
          lines.push({ atoms: curAtoms, width: curW });
          curAtoms = [];
          curW = 0;
          continue;
        }
        if (item.kind === 'space') continue;
        const cw = measureCluster(item.atoms);
        const gap = curAtoms.length > 0 ? spaceW : 0;
        if (curAtoms.length > 0 && curW + gap + cw > maxWidth) {
          lines.push({ atoms: curAtoms, width: curW });
          curAtoms = [...item.atoms];
          curW = cw;
        } else {
          if (curAtoms.length > 0) {
            curAtoms.push({ kind: 'gap', w: spaceW });
            curW += spaceW;
          }
          curAtoms.push(...item.atoms);
          curW += cw;
        }
      }
      if (curAtoms.length > 0 || lines.length === 0) {
        lines.push({ atoms: curAtoms, width: curW });
      }
      return lines;
    }

    function drawRichPdfLine(ctx, line, anchorX, baselineY, style, align) {
      let x = align === 'center' ? anchorX - line.width / 2 : anchorX;
      ctx.textAlign = 'left';
      for (const atom of line.atoms) {
        if (atom.kind === 'gap') {
          x += atom.w;
        } else if (atom.kind === 'math') {
          const topY = baselineY - atom.vAlignPx - atom.h;
          ctx.drawImage(atom.img, x, topY, atom.w, atom.h);
          x += atom.w;
        } else {
          ctx.font = richFontForToken(atom, style);
          const tw = ctx.measureText(atom.text).width;
          if (atom.code) {
            ctx.fillStyle = '#f1f5f9';
            ctx.fillRect(x, baselineY - style.size * 0.85, tw + 6, style.size * 1.08);
            ctx.fillStyle = '#0f172a';
            ctx.fillText(atom.text, x + 3, baselineY);
            x += tw + 6;
          } else {
            ctx.fillStyle = style.color;
            ctx.fillText(atom.text, x, baselineY);
            x += tw;
          }
        }
      }
    }

    async function rasterizeCardToImage(index) {
      const info = serializeCardSvg(index);
      if (!info) return null;
      const pal = palettes[info.cardTheme] || palettes.light;
      const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
      styleEl.textContent = ':root, svg { --ad-fg:' + pal.fg + '; --ad-bg:' + pal.bg + '; --ad-muted:' + pal.muted + '; --ad-surface:' + pal.surface + '; --ad-border:' + pal.border + '; --ad-grid:' + pal.grid + '; --ad-accent:' + pal.accent + '; --ad-accent-2:' + pal.accent2 + '; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }';
      info.clone.insertBefore(styleEl, info.clone.firstChild);
      const svgStr = new XMLSerializer().serializeToString(info.clone);
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => { URL.revokeObjectURL(url); resolve(im); };
        im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('SVG rasterization failed for Figure ' + index)); };
        im.src = url;
      });
      return { img, w: info.w, h: info.h, bg: pal.bg };
    }

    async function exportWholeDocumentPdfNow() {
      try {
        const pw = 1190, ph = 1684, margin = 64, maxW = pw - margin * 2, maxBodyY = ph - 64;
        const pageCanvases = [];
        const newPage = () => {
          const c = document.createElement('canvas');
          c.width = pw; c.height = ph;
          const cx = c.getContext('2d');
          cx.fillStyle = '#ffffff';
          cx.fillRect(0, 0, pw, ph);
          pageCanvases.push({ canvas: c, ctx: cx });
          return { c, cx, y: margin };
        };

        let cur = newPage();
        const measureCtx = cur.cx;
        const ensureSpace = (needed) => {
          if (cur.y + needed > maxBodyY && cur.y > margin + 20) {
            cur = newPage();
          }
        };

        const children = Array.from(document.getElementById('notebookFlow').children);
        const diagramScaleCap = children.filter((c) => c.classList.contains('diagram-card')).length >= 2 ? 1.42 : 1.75;

        for (const el of children) {
          if (el.classList.contains('doc-divider')) {
            ensureSpace(24);
            cur.y += 8;
            cur.cx.strokeStyle = '#cbd5e1';
            cur.cx.lineWidth = 1.5;
            cur.cx.beginPath();
            cur.cx.moveTo(margin, cur.y);
            cur.cx.lineTo(pw - margin, cur.y);
            cur.cx.stroke();
            cur.y += 14;
          } else if (el.matches('.doc-h1, .doc-h2, .doc-h3, .doc-h4, .doc-section, .doc-heading, .doc-note, .doc-p, .doc-prose')) {
            const kind = el.getAttribute('data-prose-kind') || 'p';
            let style = { size: 19, weight: 400, italic: false, color: '#1e293b' };
            let lineHeight = 27;
            let topPad = 4, bottomPad = 10;
            if (kind === 'h1') { style = { size: 32, weight: 800, italic: false, color: '#0f172a' }; lineHeight = 40; topPad = 4; bottomPad = 12; }
            else if (kind === 'h2' || kind === 'section') { style = { size: 24, weight: 700, italic: false, color: '#0f172a' }; lineHeight = 32; topPad = 10; bottomPad = 8; }
            else if (kind === 'h3' || kind === 'heading') { style = { size: 20, weight: 700, italic: false, color: '#1e293b' }; lineHeight = 28; topPad = 8; bottomPad = 6; }
            else if (kind === 'h4') { style = { size: 18, weight: 600, italic: false, color: '#334155' }; lineHeight = 25; topPad = 6; bottomPad = 6; }
            else if (kind === 'note') { style = { size: 18, weight: 400, italic: false, color: '#1e293b' }; lineHeight = 26; topPad = 8; bottomPad = 12; }

            const tokens = await collectRichPdfTokens(el, style.size, style.weight, style.italic, style.color);
            const lines = wrapRichPdfLines(measureCtx, tokens, style, kind === 'note' ? maxW - 36 : maxW);
            const blockH = topPad + lines.length * lineHeight + bottomPad;
            ensureSpace(blockH);
            cur.y += topPad;
            if (kind === 'note') {
              cur.cx.fillStyle = '#f8fafc';
              cur.cx.fillRect(margin, cur.y - 8, maxW, lines.length * lineHeight + 14);
              cur.cx.fillStyle = '#7c3aed';
              cur.cx.fillRect(margin, cur.y - 8, 4, lines.length * lineHeight + 14);
            }
            for (const line of lines) {
              drawRichPdfLine(cur.cx, line, kind === 'note' ? margin + 18 : margin, cur.y + lineHeight * 0.72, style, 'left');
              cur.y += lineHeight;
            }
            if (kind === 'h1' || kind === 'h2' || kind === 'section') {
              cur.cx.strokeStyle = kind === 'h1' ? '#94a3b8' : '#e2e8f0';
              cur.cx.lineWidth = kind === 'h1' ? 1.8 : 1;
              cur.cx.beginPath();
              cur.cx.moveTo(margin, cur.y + 3);
              cur.cx.lineTo(pw - margin, cur.y + 3);
              cur.cx.stroke();
            }
            cur.y += bottomPad;
          } else if (el.classList.contains('diagram-card')) {
            const idx = Number(el.getAttribute('data-index') || 1);
            const rast = await rasterizeCardToImage(idx);
            if (!rast) continue;
            const titleEl = el.querySelector('.card-title');
            const capEl = el.querySelector('.card-caption');
            const titleStyle = { size: 20, weight: 600, italic: false, color: '#0f172a' };
            const capStyle = { size: 17, weight: 400, italic: true, color: '#475569' };
            const titleLines = titleEl
              ? wrapRichPdfLines(measureCtx, await collectRichPdfTokens(titleEl, titleStyle.size, titleStyle.weight, false, titleStyle.color, 'Figure ' + idx + ': '), titleStyle, maxW)
              : [];
            const capLines = capEl
              ? wrapRichPdfLines(measureCtx, await collectRichPdfTokens(capEl, capStyle.size, capStyle.weight, true, capStyle.color), capStyle, maxW)
              : [];

            const fit = Math.min(maxW / rast.w, 640 / rast.h, diagramScaleCap);
            const dw = Math.round(rast.w * fit);
            const dh = Math.round(rast.h * fit);
            const headerH = titleLines.length > 0 ? titleLines.length * 26 + 6 : 0;
            const capH = capLines.length > 0 ? capLines.length * 23 + 10 : 0;
            const totalH = headerH + dh + 18 + capH + 14;
            ensureSpace(totalH);
            if (titleLines.length > 0) {
              for (const tl of titleLines) {
                drawRichPdfLine(cur.cx, tl, pw / 2, cur.y + 20, titleStyle, 'center');
                cur.y += 26;
              }
              cur.y += 6;
            }
            const dx = Math.round((pw - dw) / 2);
            cur.cx.fillStyle = rast.bg;
            cur.cx.fillRect(dx - 6, cur.y, dw + 12, dh + 12);
            cur.cx.drawImage(rast.img, dx, cur.y + 6, dw, dh);
            cur.cx.strokeStyle = '#cbd5e1';
            cur.cx.lineWidth = 1.25;
            cur.cx.strokeRect(dx - 6, cur.y, dw + 12, dh + 12);
            cur.y += dh + 18;
            if (capLines.length > 0) {
              for (const cl of capLines) {
                drawRichPdfLine(cur.cx, cl, pw / 2, cur.y + 16, capStyle, 'center');
                cur.y += 23;
              }
              cur.y += 6;
            }
            cur.y += 12;
          }
        }

        const totalPages = pageCanvases.length;
        const pdfPages = pageCanvases.map((p, idx) => {
          p.ctx.fillStyle = '#94a3b8';
          p.ctx.font = '16px system-ui, Segoe UI, sans-serif';
          p.ctx.textAlign = 'center';
          p.ctx.fillText('Page ' + (idx + 1) + ' of ' + totalPages + ' · Aksha Diagrams Studio', pw / 2, ph - 28);
          return {
            dataBase64: p.canvas.toDataURL('image/jpeg', 0.94).replace(/^data:image\\/jpeg;base64,/, ''),
            pixelWidth: pw,
            pixelHeight: ph
          };
        });
        vscode.postMessage({ type: 'savePdf', pages: pdfPages });
      } catch (err) {
        vscode.postMessage({ type: 'pdfError', error: err && err.message ? err.message : String(err) });
      }
    }

    window.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'requestPngExport') {
        void exportCardPng(Number(event.data.index || 1));
      } else if (event.data && event.data.type === 'requestPdfExport') {
        void exportWholeDocumentPdfNow();
      }
    });

    if (${autoExportPng ? 'true' : 'false'}) {
      setTimeout(() => { void exportCardPng(1); }, 80);
    }
    if (${autoExportPdf ? 'true' : 'false'}) {
      setTimeout(() => { void exportWholeDocumentPdfNow(); }, 90);
    }
  </script>
</body>
</html>`;
  }

  private buildHtmlPreviewDocument(
    renderedBody: string,
    diagramCount: number,
    errors: string[],
    nonce: string,
    cspSource: string
  ): string {
    const notice =
      errors.length > 0
        ? `<div class="aksha-html-err">${errors.map(escapeHtml).join('<br/>')}</div>`
        : '';

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}'; img-src ${cspSource} data: blob:;" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Aksha HTML Preview</title>
  <style>
    body {
      margin: 0;
      padding: 20px 28px;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      line-height: 1.6;
    }
    .aksha-html-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 10px;
      margin-bottom: 18px;
      border-bottom: 1px solid rgba(148,163,184,0.3);
      font-size: 12px;
      opacity: 0.85;
    }
    .aksha-html-err {
      padding: 10px 14px;
      margin-bottom: 16px;
      border: 1px solid #ef4444;
      border-radius: 6px;
      color: #ef4444;
    }
    .ad-figure { display: block; max-width: 100%; margin: 1rem 0; }
    .ad-figure svg { display: block; max-width: 100%; height: auto; }
    .ad-align-left { float: left; margin: 0.25rem 1.5rem 1rem 0; }
    .ad-align-right { float: right; margin: 0.25rem 0 1rem 1.5rem; }
    .ad-align-center { float: none; clear: both; margin: 1.25rem auto; text-align: center; }
    .ad-caption { margin-top: 0.5rem; font-size: 0.875rem; color: #64748b; text-align: center; font-style: italic; }
  </style>
</head>
<body>
  <div class="aksha-html-bar">
    <span>Aksha HTML Preview · ${diagramCount} diagram${diagramCount === 1 ? '' : 's'} rendered</span>
    <button type="button" id="refreshHtmlBtn">Refresh</button>
  </div>
  ${notice}
  <div class="aksha-html-content">${renderedBody}</div>
  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    document.getElementById('refreshHtmlBtn').addEventListener('click', () => {
      vscode.postMessage({ type: 'refresh' });
    });
  </script>
</body>
</html>`;
  }

  private buildErrorWebview(message: string, nonce: string, cspSource: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';" />
  <title>Aksha Preview Error</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; }
    .err { border: 1px solid #ef4444; border-radius: 8px; padding: 16px; color: #ef4444; background: rgba(239,68,68,0.08); }
  </style>
</head>
<body>
  <div class="err">
    <h3>Unable to render Aksha Diagram</h3>
    <pre>${escapeHtml(message)}</pre>
  </div>
</body>
</html>`;
  }

  dispose(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.panel?.dispose();
    for (const d of this.disposables) {
      d.dispose();
    }
  }
}
