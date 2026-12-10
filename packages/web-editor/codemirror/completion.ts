import { getCompletions, type CompletionKind } from 'aksha-diagrams/language';

export interface CodeMirrorCompletionContextLike {
  state: {
    doc: {
      toString(): string;
      lineAt(pos: number): { number: number; from: number; text: string };
    };
  };
  pos: number;
  explicit: boolean;
  matchBefore(expr: RegExp): { from: number; to: number; text: string } | null;
}

export interface CodeMirrorCompletionOption {
  label: string;
  type: string;
  detail?: string;
  info?: string;
  apply?: string;
}

export interface CodeMirrorCompletionResult {
  from: number;
  options: CodeMirrorCompletionOption[];
  validFor?: RegExp;
}

function mapCmType(kind: CompletionKind): string {
  switch (kind) {
    case 'keyword':
      return 'keyword';
    case 'function':
      return 'function';
    case 'property':
      return 'property';
    case 'enum':
      return 'enum';
    case 'value':
      return 'constant';
    case 'type':
      return 'type';
    default:
      return 'text';
  }
}

/**
 * CodeMirror 6 `CompletionSource` for `.ad` documents.
 */
export function akshaCompletionSource(
  context: CodeMirrorCompletionContextLike
): CodeMirrorCompletionResult | null {
  const word = context.matchBefore(/[a-zA-Z_][\w-]*/);
  if (!word && !context.explicit) {
    // Also trigger after `(`, `=`, `,`, or space after a directive
    const trigger = context.matchBefore(/(?:\(|=\s*|,\s*|^(?:domain|theme|direction)\s+)$/i);
    if (!trigger) return null;
  }

  const docText = context.state.doc.toString();
  const lineInfo = context.state.doc.lineAt(context.pos);
  const items = getCompletions(docText, lineInfo.number - 1, context.pos - lineInfo.from);

  if (items.length === 0) return null;

  return {
    from: word ? word.from : context.pos,
    options: items.map((item) => ({
      label: item.label,
      type: mapCmType(item.kind),
      detail: item.detail,
      info: item.documentation,
      apply: item.insertText ?? item.label,
    })),
    validFor: /^[a-zA-Z_][\w-]*$/,
  };
}
