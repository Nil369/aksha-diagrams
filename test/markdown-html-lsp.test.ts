import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import MarkdownIt from 'markdown-it';
import { describe, expect, it, vi } from 'vitest';
import { markdownItAkshaDiagrams } from '../src/integrations/markdown-it.js';
import { createLspDispatcher } from '../packages/language-server/src/server.js';
import { transformHtmlWithAkshaDiagrams } from '../packages/vscode/src/utils/renderer.js';

describe('Markdown Integration Comprehensive Scenarios (Phase 4)', () => {
  const md = new MarkdownIt().use(markdownItAkshaDiagrams);

  it('renders single, multiple, large, math-heavy, table-surrounded, and invalid diagrams gracefully', () => {
    const markdownDoc = `
# Scientific Notebook

| Parameter | Value |
| --- | --- |
| Stiffness $k$ | $120\\,\\text{N/m}$ |
| Mass $m$ | $2.5\\,\\text{kg}$ |

\`\`\`ad right width="45%" caption="Fig 1: Oscillator"
domain physics
wall(40, 50, 160)
spring([40, 130], [210, 130], coils=9, label="$k$")
mass(210, 96, 86, 68, label="$m$")
math(253, 215, "\\\\omega_0 = \\\\sqrt{\\\\frac{k}{m}}", size=18)
\`\`\`

Inline math $\\alpha + \\beta = \\gamma$ and surrounding prose stay intact.

\`\`\`ad center width="90%" caption="Fig 2: Large Multi-Primitive Diagram"
domain data
size 640 340
series("Series A", [12, 18, 22, 29, 31, 40])
series("Series B", [10, 14, 19, 24, 28, 35])
series("Series C", [8, 12, 16, 20, 22, 30])
barChart(categories=["M1", "M2", "M3", "M4", "M5", "M6"], title="Large Chart")
\`\`\`

\`\`\`ad center caption="Fig 3: Unknown/Broken Command Tolerance"
domain physics
unknownCommand(foo=123)
spring([20, 40], [180, 40])
\`\`\`
`;

    const html = md.render(markdownDoc);
    expect(html).toContain('<table>');
    expect(html).toContain('Fig 1: Oscillator');
    expect(html).toContain('Fig 2: Large Multi-Primitive Diagram');
    expect(html).toContain('Fig 3: Unknown/Broken Command Tolerance');

    const svgMatches = html.match(/<svg\b/g) ?? [];
    expect(svgMatches).toHaveLength(3);
    expect(html).toContain('Inline math $\\alpha + \\beta = \\gamma$');
  });
});

describe('HTML Integration (Phase 5)', () => {
  it('renders multiple <pre class="language-ad"> and <code class="language-ad"> blocks while preserving HTML', async () => {
    const inputHtml = `
<!DOCTYPE html>
<html>
  <head><title>Lab Report</title></head>
  <body>
    <h1>Experiment</h1>
    <p>Before diagram.</p>
    <pre class="language-ad" data-align="right" data-width="45%" data-caption="Fig 1: Spring">
domain physics
spring([40, 100], [200, 100], coils=8, label="$k$")
    </pre>
    <p>Middle paragraph.</p>
    <pre><code class="language-ad" data-theme="blueprint">
domain math
axes(x=[-3, 3], y=[-2, 2])
plot("sin(x)")
    </code></pre>
    <pre class="language-ad">
domain physics
notARealPrimitive(123)
    </pre>
    <footer>End of document</footer>
  </body>
</html>`;

    const res = await transformHtmlWithAkshaDiagrams(inputHtml);
    expect(res.count).toBe(3);
    expect(res.errors).toEqual([]);
    expect(res.html).toContain('<h1>Experiment</h1>');
    expect(res.html).toContain('<p>Middle paragraph.</p>');
    expect(res.html).toContain('<footer>End of document</footer>');
    expect(res.html).toContain('ad-align-right');
    expect(res.html).toContain('ad-theme-blueprint');
    expect((res.html.match(/<svg\b/g) ?? []).length).toBe(3);
  });
});

describe('Language Server Protocol Foundation (Phase 8)', () => {
  it('handles initialize, didOpen, diagnostics, completion, hover, signatureHelp, codeAction, and shutdown', () => {
    const notifications: Array<{ method: string; params: unknown }> = [];
    const dispatcher = createLspDispatcher((method, params) => {
      notifications.push({ method, params });
    });

    const init = dispatcher.handleMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
    expect((init?.result as { capabilities: { hoverProvider: boolean } }).capabilities.hoverProvider).toBe(true);

    const uri = 'file:///workspace/demo.ad';
    dispatcher.handleMessage({
      jsonrpc: '2.0',
      method: 'textDocument/didOpen',
      params: {
        textDocument: {
          uri,
          text: 'domain physics\nsprng([0,0], [100,0])',
        },
      },
    });

    expect(notifications).toHaveLength(1);
    expect(notifications[0].method).toBe('textDocument/publishDiagnostics');
    const diags = (notifications[0].params as { diagnostics: Array<{ code: string }> }).diagnostics;
    expect(diags.some((d) => d.code === 'UNKNOWN_COMMAND')).toBe(true);

    const hover = dispatcher.handleMessage({
      jsonrpc: '2.0',
      id: 2,
      method: 'textDocument/hover',
      params: { textDocument: { uri }, position: { line: 0, character: 2 } },
    });
    expect((hover?.result as { contents: { value: string } }).contents.value).toContain('domain');

    const comp = dispatcher.handleMessage({
      jsonrpc: '2.0',
      id: 3,
      method: 'textDocument/completion',
      params: { textDocument: { uri }, position: { line: 0, character: 7 } },
    });
    expect((comp?.result as Array<{ label: string }>).some((c) => c.label === 'physics')).toBe(true);

    const actions = dispatcher.handleMessage({
      jsonrpc: '2.0',
      id: 4,
      method: 'textDocument/codeAction',
      params: { textDocument: { uri } },
    });
    expect((actions?.result as Array<{ title: string }>).some((a) => a.title.includes('spring'))).toBe(true);

    const shutdown = dispatcher.handleMessage({ jsonrpc: '2.0', id: 5, method: 'shutdown' });
    expect(shutdown?.result).toBeNull();
  });
});

describe('VS Code Extension Packaging & Bundle Verification (Phase 3 & 12)', () => {
  it('ships valid PNG icon, SVG file icon, grammars, snippets, VSIX, and runnable CJS bundle', () => {
    const pkg = JSON.parse(readFileSync(resolve('packages/vscode/package.json'), 'utf8'));
    expect(pkg.name).toBe('aksha-diagrams-studio');
    expect(pkg.icon).toBe('media/icon.png');
    expect(pkg.contributes.languages[0].extensions).toContain('.ad');
    expect(pkg.contributes['markdown.markdownItPlugins']).toBe(true);

    const pngBuf = readFileSync(resolve('packages/vscode/media/icon.png'));
    expect(pngBuf.subarray(0, 4).toString('hex')).toBe('89504e47');

    expect(existsSync(resolve('packages/vscode/icons/aksha-ad.svg'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/icons/folder.svg'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/icons/markdown.svg'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/icons/python.svg'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/icons/rust.svg'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/icons/go.svg'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/icons/cpp.svg'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/icons/github.svg'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/icons/aksha-icon-theme.json'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/syntaxes/aksha-diagrams.tmLanguage.json'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/snippets/aksha-diagrams.json'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/dist/extension.js'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/aksha-diagrams-studio-1.0.1.vsix'))).toBe(true);
    expect(pkg.version).toBe('1.0.1');

    // Smoke-test loading the compiled CJS extension bundle with a mock `vscode` module
    const req = createRequire(import.meta.url);
    const Module = req('node:module');
    const origLoad = Module._load;
    const registeredCommands: string[] = [];

    Module._load = function (request: string, parent: unknown, isMain: boolean) {
      if (request === 'vscode') {
        return {
          ViewColumn: { Active: 1, Beside: 2 },
          DiagnosticSeverity: { Error: 0, Warning: 1, Information: 2, Hint: 3 },
          CompletionItemKind: { Keyword: 13, Function: 2, Property: 9, EnumMember: 19, Value: 11, Snippet: 14, TypeParameter: 24, Text: 0 },
          CodeActionKind: { QuickFix: 'quickfix' },
          CompletionItem: class { constructor(public label: string, public kind?: number) {} },
          SnippetString: class { constructor(public value: string) {} },
          MarkdownString: class { constructor(public value: string) {} },
          Range: class { constructor(public a: number, public b: number, public c: number, public d: number) {} },
          Diagnostic: class { constructor(public range: unknown, public message: string, public severity: number) {} },
          languages: {
            createDiagnosticCollection: () => ({ set: vi.fn(), delete: vi.fn(), dispose: vi.fn() }),
            registerCompletionItemProvider: () => ({ dispose: vi.fn() }),
            registerSignatureHelpProvider: () => ({ dispose: vi.fn() }),
            registerHoverProvider: () => ({ dispose: vi.fn() }),
            registerCodeActionsProvider: () => ({ dispose: vi.fn() }),
          },
          commands: {
            registerCommand: (id: string) => {
              registeredCommands.push(id);
              return { dispose: vi.fn() };
            },
          },
          workspace: {
            textDocuments: [],
            onDidOpenTextDocument: () => ({ dispose: vi.fn() }),
            onDidChangeTextDocument: () => ({ dispose: vi.fn() }),
            onDidSaveTextDocument: () => ({ dispose: vi.fn() }),
            onDidCloseTextDocument: () => ({ dispose: vi.fn() }),
            onDidChangeConfiguration: () => ({ dispose: vi.fn() }),
            getConfiguration: () => ({ get: (_k: string, def: unknown) => def }),
          },
          window: {
            onDidChangeActiveTextEditor: () => ({ dispose: vi.fn() }),
          },
        };
      }
      return origLoad.call(this, request, parent, isMain);
    };

    try {
      const extMod = req(resolve('packages/vscode/dist/extension.js'));
      const ctx = {
        extensionPath: resolve('packages/vscode'),
        extensionUri: { fsPath: resolve('packages/vscode') },
        subscriptions: [],
      };
      const api = extMod.activate(ctx);
      const contributedCommandIds = (pkg.contributes.commands as Array<{ command: string }>).map(
        (c) => c.command
      );
      expect(registeredCommands.sort()).toEqual(contributedCommandIds.sort());
      expect(registeredCommands).toEqual(
        expect.arrayContaining([
          'aksha-diagrams.openPreview',
          'aksha-diagrams.openPreviewToSide',
          'aksha-diagrams.refreshPreview',
          'aksha-diagrams.exportSvg',
          'aksha-diagrams.exportPng',
          'aksha-diagrams.exportPdf',
          'aksha-diagrams.validate',
          'aksha-diagrams.insertTemplate',
          'aksha-diagrams.previewHtml',
        ])
      );
      const md = new MarkdownIt();
      api.extendMarkdownIt(md);
      const rendered = md.render('```ad\ndomain physics\nspring([20,40], [160,40])\n```');
      expect(rendered).toContain('<svg');
    } finally {
      Module._load = origLoad;
    }
  });

  it('parses and renders multi-diagram .ad notebooks with h1-h4, p(), notes, and figure captions cleanly', async () => {
    const { parseAdDocument, renderAdDocument, renderAdDocumentHtml, validateDiagram } = await import('../src/index.js');
    const script = `
h1("Classical Systems")
h2("1.1 Circuits")
h3("Series Loop")
h4("Component Values")
p("Two independent physics figures inside one .ad document.")
note("All units are SI.")

domain physics
size 600 210
theme light
title "Series RC Circuit"
caption "Figure 1: DC voltage source with resistor and capacitor"
voltageSource([80, 150], [80, 50], type="dc", label="$V_{in}$")
resistor([80, 50], [320, 50], label="$R$")

divider()

domain physics
size 520 260
theme blueprint
title "Harmonic Oscillator"
caption "Figure 2: Simple spring-mass oscillator"
wall(40, 50, 160, orientation="vertical")
spring(from=[40, 130], to=[210, 130], coils=9, label="$k$")
mass(210, 96, 86, 68, label="$m$")
`;
    const diags = validateDiagram(script);
    expect(diags.filter((d) => d.severity === 'error')).toHaveLength(0);

    const parsed = parseAdDocument(script);
    expect(parsed.filter((p) => p.kind === 'prose')).toHaveLength(7);
    expect(parsed.filter((p) => p.kind === 'diagram')).toHaveLength(2);

    const rendered = await renderAdDocument(script);
    const diagrams = rendered.filter((r) => r.kind === 'diagram');
    expect(diagrams).toHaveLength(2);
    expect(diagrams[0].title).toBe('Series RC Circuit');
    expect(diagrams[0].caption).toBe('Figure 1: DC voltage source with resistor and capacitor');
    expect(diagrams[0].result?.html).toContain('<figcaption class="ad-caption">');
    expect(diagrams[1].title).toBe('Harmonic Oscillator');
    expect(diagrams[1].result?.theme).toBe('blueprint');

    const docHtml = await renderAdDocumentHtml(script);
    expect(docHtml.html).toContain('<h1 class="ad-doc-h1">Classical Systems</h1>');
    expect(docHtml.html).toContain('<h2 class="ad-doc-h2">1.1 Circuits</h2>');
    expect(docHtml.html).toContain('<h3 class="ad-doc-h3">Series Loop</h3>');
    expect(docHtml.html).toContain('<h4 class="ad-doc-h4">Component Values</h4>');
    expect(docHtml.html).toContain('<p class="ad-doc-p">Two independent physics figures inside one .ad document.</p>');
    expect(docHtml.html).toContain('<hr class="ad-doc-divider" />');

    const { buildPdfFromJpegPages } = await import('../packages/vscode/src/utils/pdf.js');
    const dummyJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0xff, 0xd9]).toString('base64');
    const pdfBytes = buildPdfFromJpegPages([{ dataBase64: dummyJpeg, pixelWidth: 1190, pixelHeight: 1684 }]);
    const pdfStr = Buffer.from(pdfBytes).toString('latin1');
    expect(pdfStr.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfStr).toContain('%%EOF');

    const { getCompletions } = await import('../src/language/index.js');
    const bioComps = getCompletions('domain biology\n', 1, 0);
    const heartItem = bioComps.find((c) => c.label === 'heart');
    expect(heartItem?.snippetText).toContain('heart(');
    expect(heartItem?.triggerSignatureHelp).toBe(true);
  });

  it('renders inline LaTeX formulas & bold/code in .ad prose, captions, and the 1-page Energy Storage article', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { renderAdDocumentHtml, validateDiagram } = await import('../src/index.js');

    const articlePath = path.resolve(process.cwd(), 'examples', 'energy-storage-capacitors-springs.ad');
    const articleSrc = fs.readFileSync(articlePath, 'utf8');

    const diags = validateDiagram(articleSrc);
    expect(diags.filter((d) => d.severity === 'error')).toHaveLength(0);

    const { html, items } = await renderAdDocumentHtml(articleSrc);
    expect(items.filter((i) => i.kind === 'diagram')).toHaveLength(2);
    expect(items.filter((i) => i.kind === 'prose')).toHaveLength(11);
    expect(html).toContain('<h1 class="ad-doc-h1">Energy Storage: Capacitors &amp; Springs</h1>');
    expect(html).toContain('<strong>RC circuit</strong>');
    expect(html).toContain('<strong>Note:</strong>');
    expect(html).toContain('class="ad-inline-math"');
    expect(html).not.toContain('data-mjx-error');
    // Ensure no raw unrendered `$...$` equations remain outside SVGs
    const strippedSvg = html.replace(/<svg[\s\S]*?<\/svg>/g, '');
    expect(strippedSvg.match(/\$[^<]{1,50}\$/g)).toBeNull();

    // Ensure LaTeX `\neq` / `\nu` inside `"$...$"` is not corrupted into newline
    const neqDoc = await renderAdDocumentHtml('p("Check $a \\neq b$ and $\\nu = 5\\,\\text{Hz}$.")');
    expect(neqDoc.html).toContain('class="ad-inline-math"');
    expect(neqDoc.html).not.toContain('data-mjx-error');

    // Verify VS Code extension preview provider emits valid inline-math PDF export script
    const previewTs = fs.readFileSync(
      path.resolve(process.cwd(), 'packages/vscode/src/providers/preview-provider.ts'),
      'utf8'
    );
    expect(previewTs).toContain('rasterizeInlineMathSvg');
    expect(previewTs).toContain('renderInlineRichTextHtml');
    expect(previewTs).toContain('collectRichPdfTokens');
  });
});
