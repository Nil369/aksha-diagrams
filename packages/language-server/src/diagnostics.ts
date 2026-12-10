import {
  getCodeActions,
  validateDiagram,
  type DiagnosticSeverity,
} from 'aksha-diagrams/language';

export interface LspRange {
  start: { line: number; character: number };
  end: { line: number; character: number };
}

export interface LspDiagnostic {
  range: LspRange;
  severity: number; // 1=Error, 2=Warning, 3=Info
  code: string;
  source: string;
  message: string;
}

export interface LspCodeAction {
  title: string;
  kind: string;
  edit: {
    changes: Record<string, Array<{ range: LspRange; newText: string }>>;
  };
}

function toLspSeverity(sev: DiagnosticSeverity): number {
  switch (sev) {
    case 'error':
      return 1;
    case 'warning':
      return 2;
    default:
      return 3;
  }
}

export function getLspDiagnostics(source: string): LspDiagnostic[] {
  return validateDiagram(source).map((d) => ({
    range: {
      start: { line: Math.max(0, d.line - 1), character: Math.max(0, d.startCol) },
      end: { line: Math.max(0, d.line - 1), character: Math.max(d.startCol + 1, d.endCol) },
    },
    severity: toLspSeverity(d.severity),
    code: d.code,
    source: 'aksha-diagrams',
    message: d.message,
  }));
}

export function getLspCodeActions(uri: string, source: string): LspCodeAction[] {
  const diags = validateDiagram(source);
  return getCodeActions(source, diags).map((action) => ({
    title: action.title,
    kind: 'quickfix',
    edit: {
      changes: {
        [uri]: [
          {
            range: {
              start: { line: Math.max(0, action.line - 1), character: action.startCol },
              end: { line: Math.max(0, action.line - 1), character: action.endCol },
            },
            newText: action.replacement,
          },
        ],
      },
    },
  }));
}
