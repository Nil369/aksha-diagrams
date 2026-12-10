import {
  getCompletions,
  getSignatureHelp,
  type CompletionKind,
} from 'aksha-diagrams/language';

export interface LspCompletionItem {
  label: string;
  kind: number;
  detail?: string;
  documentation?: { kind: 'markdown'; value: string };
  insertText?: string;
  sortText?: string;
}

export interface LspSignatureHelp {
  signatures: Array<{
    label: string;
    documentation?: { kind: 'markdown'; value: string };
    parameters: Array<{
      label: string;
      documentation?: { kind: 'markdown'; value: string };
    }>;
  }>;
  activeSignature: number;
  activeParameter: number;
}

function toLspCompletionKind(kind: CompletionKind): number {
  switch (kind) {
    case 'keyword':
      return 14;
    case 'function':
      return 3;
    case 'property':
      return 10;
    case 'enum':
      return 20;
    case 'value':
      return 12;
    case 'snippet':
      return 15;
    case 'type':
      return 25;
    default:
      return 1;
  }
}

export function getLspCompletions(
  source: string,
  line: number,
  character: number
): LspCompletionItem[] {
  return getCompletions(source, line, character).map((item) => ({
    label: item.label,
    kind: toLspCompletionKind(item.kind),
    detail: item.detail,
    documentation: item.documentation
      ? { kind: 'markdown', value: item.documentation }
      : undefined,
    insertText: item.insertText ?? item.label,
    sortText: item.sortPriority ?? item.label,
  }));
}

export function getLspSignatureHelp(
  source: string,
  line: number,
  character: number
): LspSignatureHelp | null {
  const sig = getSignatureHelp(source, line, character);
  if (!sig) return null;
  return {
    signatures: [
      {
        label: sig.label,
        documentation: sig.documentation
          ? { kind: 'markdown', value: sig.documentation }
          : undefined,
        parameters: sig.parameters.map((p) => ({
          label: p.label,
          documentation: p.documentation
            ? { kind: 'markdown', value: p.documentation }
            : undefined,
        })),
      },
    ],
    activeSignature: 0,
    activeParameter: sig.activeParameter,
  };
}
