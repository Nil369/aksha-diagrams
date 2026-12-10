import { describe, expect, it, vi } from 'vitest';
import {
  AKSHA_LANGUAGE_ID,
  AKSHA_MONACO_DARK_THEME,
  AKSHA_MONACO_LIGHT_THEME,
  akshaCodeMirrorExtension,
  akshaCompletionSource,
  akshaLanguageConfiguration,
  akshaLinterSource,
  akshaMonarchLanguage,
  akshaPrismGrammar,
  akshaStreamParser,
  hljsDefineAksha,
  registerAkshaHighlightJs,
  registerAkshaMonaco,
  registerAkshaPrism,
  validateMonacoModel,
} from '../packages/web-editor/index.js';

describe('Web Editor Integrations (Monaco, CodeMirror, Highlight.js, Prism)', () => {
  it('registers Monaco language, Monarch tokenizer, themes, completions, hover, and diagnostics', () => {
    const registered: Record<string, unknown> = {};
    const themes: Record<string, unknown> = {};
    const markersSet: unknown[] = [];

    const mockMonaco = {
      languages: {
        CompletionItemKind: {
          Keyword: 17,
          Function: 1,
          Property: 9,
          Enum: 15,
          Value: 13,
          Snippet: 27,
          TypeParameter: 24,
          Text: 18,
        },
        register: (lang: { id: string }) => {
          registered.language = lang;
        },
        setMonarchTokensProvider: (_id: string, def: unknown) => {
          registered.monarch = def;
          return { dispose: vi.fn() };
        },
        setLanguageConfiguration: (_id: string, cfg: unknown) => {
          registered.config = cfg;
          return { dispose: vi.fn() };
        },
        registerCompletionItemProvider: (_id: string, provider: unknown) => {
          registered.completion = provider;
          return { dispose: vi.fn() };
        },
        registerHoverProvider: (_id: string, provider: unknown) => {
          registered.hover = provider;
          return { dispose: vi.fn() };
        },
        registerSignatureHelpProvider: (_id: string, provider: unknown) => {
          registered.sig = provider;
          return { dispose: vi.fn() };
        },
      },
      editor: {
        defineTheme: (name: string, def: unknown) => {
          themes[name] = def;
        },
        setModelMarkers: (_model: unknown, _owner: string, markers: unknown[]) => {
          markersSet.push(...markers);
        },
      },
      MarkerSeverity: { Hint: 1, Info: 2, Warning: 4, Error: 8 },
    };

    const disposables = registerAkshaMonaco(mockMonaco);
    expect(disposables.length).toBe(5);
    expect((registered.language as { id: string }).id).toBe(AKSHA_LANGUAGE_ID);
    expect(akshaMonarchLanguage.keywords).toContain('domain');
    expect(akshaMonarchLanguage.primitives).toContain('spring');
    expect(akshaLanguageConfiguration.comments.lineComment).toBe('#');
    expect(themes[AKSHA_MONACO_LIGHT_THEME]).toBeDefined();
    expect(themes[AKSHA_MONACO_DARK_THEME]).toBeDefined();

    const completionProvider = registered.completion as {
      provideCompletionItems: (model: unknown, pos: { lineNumber: number; column: number }) => {
        suggestions: Array<{ label: string }>;
      };
    };
    const model = {
      getValue: () => 'domain physics\nspring(',
      getWordUntilPosition: () => ({ startColumn: 8, endColumn: 8 }),
    };
    const res = completionProvider.provideCompletionItems(model, { lineNumber: 2, column: 8 });
    expect(res.suggestions.some((s) => s.label === 'coils')).toBe(true);

    const diags = validateMonacoModel(mockMonaco, {
      getValue: () => 'domain invalidDomain',
      getWordUntilPosition: () => ({ startColumn: 1, endColumn: 1 }),
    });
    expect(diags.length).toBeGreaterThan(0);
    expect(markersSet.length).toBeGreaterThan(0);
  });

  it('supports CodeMirror 6 StreamParser, completion source, linter, and extension builder', () => {
    const ext = akshaCodeMirrorExtension({
      StreamLanguage: { define: (p) => ({ streamParser: p }) },
      autocompletion: (cfg) => ({ autocompletion: cfg }),
      linter: (src) => ({ linter: src }),
      hoverTooltip: (src) => ({ hoverTooltip: src }),
      bracketMatching: () => ({ bracketMatching: true }),
      closeBrackets: () => ({ closeBrackets: true }),
    });
    expect(ext).toHaveLength(6);
    expect(akshaStreamParser.name).toBe('aksha');

    // Tokenize a line via StreamParser
    const state = akshaStreamParser.startState();
    const line = 'spring(from=[40, 120], coils=9)';
    let pos = 0;
    const makeStream = () => ({
      sol: () => pos === 0,
      eol: () => pos >= line.length,
      peek: () => line[pos],
      next: () => line[pos++],
      eatSpace: () => {
        const start = pos;
        while (pos < line.length && /\s/.test(line[pos])) pos++;
        return pos > start;
      },
      match: (pat: string | RegExp, consume = true) => {
        if (typeof pat === 'string') {
          if (line.startsWith(pat, pos)) {
            if (consume) pos += pat.length;
            return true;
          }
          return false;
        }
        const m = line.slice(pos).match(pat);
        if (m && m.index === 0) {
          if (consume) pos += m[0].length;
          return m;
        }
        return null;
      },
      skipToEnd: () => {
        pos = line.length;
      },
      current: () => line.slice(0, pos),
    });

    const tokens: Array<string | null> = [];
    const stream = makeStream();
    while (!stream.eol()) {
      tokens.push(akshaStreamParser.token(stream, state));
    }
    expect(tokens).toContain('function(variableName)');
    expect(tokens).toContain('propertyName');
    expect(tokens).toContain('number');

    const cmComp = akshaCompletionSource({
      state: {
        doc: {
          toString: () => 'domain ',
          lineAt: () => ({ number: 1, from: 0, text: 'domain ' }),
        },
      },
      pos: 7,
      explicit: true,
      matchBefore: () => null,
    });
    expect(cmComp?.options.some((o) => o.label === 'physics')).toBe(true);

    const cmDiags = akshaLinterSource({
      state: {
        doc: {
          toString: () => 'domain unknown_domain',
          lines: 1,
          line: () => ({ from: 0, to: 21, text: 'domain unknown_domain' }),
          lineAt: () => ({ number: 1, from: 0, text: 'domain unknown_domain' }),
        },
      },
    });
    expect(cmDiags.length).toBeGreaterThan(0);
    expect(cmDiags[0].source).toBe('aksha-diagrams');
  });

  it('registers Highlight.js and Prism.js language definitions', () => {
    const registeredHljs: Record<string, unknown> = {};
    registerAkshaHighlightJs({
      registerLanguage(name, def) {
        registeredHljs[name] = def();
      },
    });
    expect(registeredHljs.aksha).toBeDefined();
    expect(registeredHljs.ad).toBeDefined();
    const hljsDef = hljsDefineAksha();
    expect(hljsDef.keywords.keyword).toContain('domain');
    expect(hljsDef.keywords.built_in).toContain('spring');

    const prismMock = { languages: {} as Record<string, unknown> };
    registerAkshaPrism(prismMock);
    expect(prismMock.languages.ad).toBe(akshaPrismGrammar);
    expect(prismMock.languages.aksha).toBe(akshaPrismGrammar);
    expect(akshaPrismGrammar.keyword.test('domain')).toBe(true);
    expect(akshaPrismGrammar.function.test('molecule')).toBe(true);
  });
});
