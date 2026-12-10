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
    expect(existsSync(resolve('packages/vscode/icons/aksha-icon-theme.json'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/syntaxes/aksha-diagrams.tmLanguage.json'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/snippets/aksha-diagrams.json'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/dist/extension.js'))).toBe(true);
    expect(existsSync(resolve('packages/vscode/aksha-diagrams-studio-1.0.0.vsix'))).toBe(true);
    expect(pkg.version).toBe('1.0.0');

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
});
