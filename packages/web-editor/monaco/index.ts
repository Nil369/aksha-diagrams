import {
  getCompletions,
  getHoverInfo,
  getSignatureHelp,
  validateDiagram,
  type CompletionKind,
  type Diagnostic,
} from 'aksha-diagrams/language';
import { akshaLanguageConfiguration } from './configuration.js';
import { AKSHA_LANGUAGE_ID, akshaMonarchLanguage } from './language.js';
import {
  AKSHA_MONACO_DARK_THEME,
  AKSHA_MONACO_LIGHT_THEME,
  akshaDarkTheme,
  akshaLightTheme,
} from './theme.js';

export {
  AKSHA_LANGUAGE_ID,
  AKSHA_MONACO_DARK_THEME,
  AKSHA_MONACO_LIGHT_THEME,
  akshaDarkTheme,
  akshaLanguageConfiguration,
  akshaLightTheme,
  akshaMonarchLanguage,
};

export interface MonacoDisposable {
  dispose(): void;
}

export interface MonacoTextModelLike {
  getValue(): string;
  getWordUntilPosition(position: { lineNumber: number; column: number }): {
    startColumn: number;
    endColumn: number;
  };
  onDidChangeContent?(cb: () => void): MonacoDisposable;
}

export interface MonacoMarkerDataLike {
  startLineNumber: number;
  startColumn: number;
  endLineNumber: number;
  endColumn: number;
  message: string;
  severity: number;
  code?: string;
}

export interface MonacoLike {
  languages: {
    register(language: { id: string; extensions?: string[]; aliases?: string[]; mimetypes?: string[] }): void;
    setMonarchTokensProvider(languageId: string, languageDef: unknown): MonacoDisposable;
    setLanguageConfiguration(languageId: string, configuration: unknown): MonacoDisposable;
    registerCompletionItemProvider(languageId: string, provider: unknown): MonacoDisposable;
    registerHoverProvider(languageId: string, provider: unknown): MonacoDisposable;
    registerSignatureHelpProvider?(languageId: string, provider: unknown): MonacoDisposable;
    CompletionItemKind: Record<string, number>;
  };
  editor: {
    defineTheme(themeName: string, themeData: unknown): void;
    setModelMarkers(model: MonacoTextModelLike, owner: string, markers: MonacoMarkerDataLike[]): void;
  };
  MarkerSeverity: {
    Hint: number;
    Info: number;
    Warning: number;
    Error: number;
  };
}

function mapCompletionKind(kind: CompletionKind, monaco: MonacoLike): number {
  const k = monaco.languages.CompletionItemKind;
  switch (kind) {
    case 'keyword':
      return k.Keyword ?? 17;
    case 'function':
      return k.Function ?? 1;
    case 'property':
      return k.Property ?? 9;
    case 'enum':
      return k.Enum ?? 15;
    case 'value':
      return k.Value ?? 13;
    case 'snippet':
      return k.Snippet ?? 27;
    case 'type':
      return k.TypeParameter ?? 24;
    default:
      return k.Text ?? 18;
  }
}

export function diagnosticsToMonacoMarkers(
  diagnostics: Diagnostic[],
  monaco: Pick<MonacoLike, 'MarkerSeverity'>
): MonacoMarkerDataLike[] {
  return diagnostics.map((d) => ({
    startLineNumber: d.line,
    startColumn: d.startCol + 1,
    endLineNumber: d.line,
    endColumn: Math.max(d.startCol + 2, d.endCol + 1),
    message: d.message,
    code: d.code,
    severity:
      d.severity === 'error'
        ? monaco.MarkerSeverity.Error
        : d.severity === 'warning'
          ? monaco.MarkerSeverity.Warning
          : monaco.MarkerSeverity.Info,
  }));
}

export function validateMonacoModel(
  monaco: Pick<MonacoLike, 'editor' | 'MarkerSeverity'>,
  model: MonacoTextModelLike,
  owner = 'aksha-diagrams'
): Diagnostic[] {
  const diagnostics = validateDiagram(model.getValue());
  const markers = diagnosticsToMonacoMarkers(diagnostics, monaco);
  monaco.editor.setModelMarkers(model, owner, markers);
  return diagnostics;
}

export interface RegisterAkshaMonacoOptions {
  registerThemes?: boolean;
  enableCompletions?: boolean;
  enableHover?: boolean;
  enableSignatureHelp?: boolean;
}

/**
 * Registers the `.ad` language, Monarch syntax highlighting, configuration, light/dark themes,
 * completions, hover docs, and signature help inside a Monaco Editor instance.
 */
export function registerAkshaMonaco(
  monaco: MonacoLike,
  options: RegisterAkshaMonacoOptions = {}
): MonacoDisposable[] {
  const disposables: MonacoDisposable[] = [];

  monaco.languages.register({
    id: AKSHA_LANGUAGE_ID,
    extensions: ['.ad'],
    aliases: ['Aksha Diagrams', 'aksha', 'ad'],
    mimetypes: ['text/x-aksha-diagram'],
  });

  disposables.push(
    monaco.languages.setMonarchTokensProvider(AKSHA_LANGUAGE_ID, akshaMonarchLanguage),
    monaco.languages.setLanguageConfiguration(AKSHA_LANGUAGE_ID, akshaLanguageConfiguration)
  );

  if (options.registerThemes !== false) {
    monaco.editor.defineTheme(AKSHA_MONACO_LIGHT_THEME, akshaLightTheme);
    monaco.editor.defineTheme(AKSHA_MONACO_DARK_THEME, akshaDarkTheme);
  }

  if (options.enableCompletions !== false) {
    disposables.push(
      monaco.languages.registerCompletionItemProvider(AKSHA_LANGUAGE_ID, {
        triggerCharacters: ['(', ',', '=', ' ', '"'],
        provideCompletionItems(
          model: MonacoTextModelLike,
          position: { lineNumber: number; column: number }
        ) {
          const word = model.getWordUntilPosition(position);
          const range = {
            startLineNumber: position.lineNumber,
            endLineNumber: position.lineNumber,
            startColumn: word.startColumn,
            endColumn: word.endColumn,
          };
          const items = getCompletions(
            model.getValue(),
            position.lineNumber - 1,
            position.column - 1
          );
          return {
            suggestions: items.map((item) => ({
              label: item.label,
              kind: mapCompletionKind(item.kind, monaco),
              detail: item.detail,
              documentation: item.documentation ? { value: item.documentation } : undefined,
              insertText: item.insertText ?? item.label,
              sortText: item.sortPriority ?? item.label,
              range,
            })),
          };
        },
      })
    );
  }

  if (options.enableHover !== false) {
    disposables.push(
      monaco.languages.registerHoverProvider(AKSHA_LANGUAGE_ID, {
        provideHover(
          model: MonacoTextModelLike,
          position: { lineNumber: number; column: number }
        ) {
          const hover = getHoverInfo(
            model.getValue(),
            position.lineNumber - 1,
            position.column - 1
          );
          if (!hover) return null;
          return {
            contents: [{ value: hover.contents }],
            range: hover.range
              ? {
                  startLineNumber: hover.range.line + 1,
                  endLineNumber: hover.range.line + 1,
                  startColumn: hover.range.startCol + 1,
                  endColumn: hover.range.endCol + 1,
                }
              : undefined,
          };
        },
      })
    );
  }

  if (options.enableSignatureHelp !== false && monaco.languages.registerSignatureHelpProvider) {
    disposables.push(
      monaco.languages.registerSignatureHelpProvider(AKSHA_LANGUAGE_ID, {
        signatureHelpTriggerCharacters: ['(', ','],
        provideSignatureHelp(
          model: MonacoTextModelLike,
          position: { lineNumber: number; column: number }
        ) {
          const sig = getSignatureHelp(
            model.getValue(),
            position.lineNumber - 1,
            position.column - 1
          );
          if (!sig) return null;
          return {
            value: {
              signatures: [
                {
                  label: sig.label,
                  documentation: sig.documentation ? { value: sig.documentation } : undefined,
                  parameters: sig.parameters.map((p) => ({
                    label: p.label,
                    documentation: p.documentation ? { value: p.documentation } : undefined,
                  })),
                },
              ],
              activeSignature: 0,
              activeParameter: sig.activeParameter,
            },
            dispose() {},
          };
        },
      })
    );
  }

  return disposables;
}

/**
 * Attaches live `.ad` validation markers to a Monaco text model.
 */
export function attachAkshaDiagnostics(
  monaco: Pick<MonacoLike, 'editor' | 'MarkerSeverity'>,
  model: MonacoTextModelLike,
  debounceMs = 200
): MonacoDisposable {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    validateMonacoModel(monaco, model);
  };
  run();

  const sub = model.onDidChangeContent?.(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(run, debounceMs);
  });

  return {
    dispose() {
      if (timer) clearTimeout(timer);
      sub?.dispose();
    },
  };
}
