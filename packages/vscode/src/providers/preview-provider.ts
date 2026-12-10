import * as crypto from 'node:crypto';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { escapeHtml } from 'aksha-diagrams';
import type { Diagnostic } from 'aksha-diagrams/language';
import {
  getDebounceMs,
  getDefaultPngUri,
  getDefaultPreviewTheme,
  getDefaultSvgUri,
  isAkshaDocument,
  isAutoRefreshEnabled,
  isHtmlDocument,
} from '../utils/document.js';
import {
  renderAkshaDocument,
  transformHtmlWithAkshaDiagrams,
} from '../utils/renderer.js';

type PreviewMode = 'ad' | 'html';

export class AkshaPreviewManager implements vscode.Disposable {
  private panel: vscode.WebviewPanel | undefined;
  private targetUri: vscode.Uri | undefined;
  private mode: PreviewMode = 'ad';
  private themeOverride: string | undefined;
  private lastSvg = '';
  private pendingPngExport = false;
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
        async (msg: { type: string; theme?: string; line?: number; dataBase64?: string; error?: string }) => {
          if (msg.type === 'refresh') {
            await this.refresh();
          } else if (msg.type === 'setTheme') {
            this.themeOverride = msg.theme === 'auto' ? undefined : msg.theme;
            await this.refresh();
          } else if (msg.type === 'exportSvg') {
            await this.exportLastSvg();
          } else if (msg.type === 'savePng' && msg.dataBase64) {
            await this.savePngBase64(msg.dataBase64);
          } else if (msg.type === 'pngError') {
            void vscode.window.showErrorMessage(`PNG export failed: ${msg.error ?? 'Unknown error'}`);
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

  public async exportLastSvg(): Promise<void> {
    if (!this.lastSvg && this.targetUri) {
      const doc = await vscode.workspace.openTextDocument(this.targetUri);
      const { result } = await renderAkshaDocument(doc.getText(), {
        theme: this.themeOverride ?? getDefaultPreviewTheme(),
      });
      this.lastSvg = result.svg;
    }
    if (!this.lastSvg) {
      void vscode.window.showWarningMessage('No Aksha diagram SVG available to export.');
      return;
    }

    const defaultUri = this.targetUri ? getDefaultSvgUri(this.targetUri) : undefined;
    const target = await vscode.window.showSaveDialog({
      defaultUri,
      filters: { 'SVG Image': ['svg'] },
      title: 'Export Aksha Diagram as SVG',
    });
    if (!target) return;

    await vscode.workspace.fs.writeFile(target, Buffer.from(this.lastSvg, 'utf8'));
    void vscode.window.showInformationMessage(`Exported SVG to ${path.basename(target.fsPath)}`);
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
    await this.panel.webview.postMessage({ type: 'requestPngExport' });
  }

  private async savePngBase64(dataBase64: string): Promise<void> {
    const defaultUri = this.targetUri ? getDefaultPngUri(this.targetUri) : undefined;
    const target = await vscode.window.showSaveDialog({
      defaultUri,
      filters: { 'PNG Image': ['png'] },
      title: 'Export Aksha Diagram as PNG',
    });
    if (!target) return;

    const buf = Buffer.from(dataBase64, 'base64');
    await vscode.workspace.fs.writeFile(target, buf);
    void vscode.window.showInformationMessage(`Exported PNG to ${path.basename(target.fsPath)}`);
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
      const { result, diagnostics } = await renderAkshaDocument(document.getText(), {
        theme: activeTheme === 'default' ? undefined : activeTheme,
      });
      this.lastSvg = result.svg;
      const shouldAutoExportPng = this.pendingPngExport;
      this.pendingPngExport = false;
      this.panel.webview.html = this.buildDiagramWebview(
        result.svg,
        result.domain,
        result.theme,
        result.width,
        result.height,
        diagnostics,
        this.themeOverride ?? 'auto',
        shouldAutoExportPng,
        nonce,
        cspSource
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.panel.webview.html = this.buildErrorWebview(msg, nonce, cspSource);
    }
  }

  private buildDiagramWebview(
    svg: string,
    domain: string,
    theme: string,
    width: number,
    height: number,
    diagnostics: Diagnostic[],
    selectedTheme: string,
    autoExportPng: boolean,
    nonce: string,
    cspSource: string
  ): string {
    const errorDiags = diagnostics.filter((d) => d.severity === 'error' || d.severity === 'warning');
    const diagHtml =
      errorDiags.length > 0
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

    const themeOptions = ['auto', 'default', 'light', 'dark', 'blueprint', 'paper']
      .map(
        (t) =>
          `<option value="${t}"${selectedTheme === t ? ' selected' : ''}>Theme: ${t}</option>`
      )
      .join('');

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
      background: ${theme === 'light' ? '#ffffff' : theme === 'paper' ? '#fffbeb' : 'transparent'};
      border-radius: 8px;
      box-shadow: 0 8px 30px rgba(0,0,0,0.18);
      padding: 12px;
    }
    .stage svg {
      display: block;
      width: ${width}px;
      height: ${height}px;
      max-width: none;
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
      <button type="button" id="exportPngBtn" title="Export PNG">Export PNG</button>
      <button type="button" class="primary" id="exportBtn" title="Export SVG">Export SVG</button>
    </div>
  </header>
  ${diagHtml}
  <main class="viewport" id="viewport">
    <div class="stage" id="stage">${svg}</div>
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
      vscode.postMessage({ type: 'exportSvg' });
    });
    document.getElementById('exportPngBtn').addEventListener('click', () => {
      void exportPngNow();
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

    window.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'requestPngExport') {
        void exportPngNow();
      }
    });

    if (${autoExportPng ? 'true' : 'false'}) {
      setTimeout(() => {
        void exportPngNow();
      }, 60);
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
