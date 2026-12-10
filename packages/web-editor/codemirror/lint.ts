import {
  getCodeActions,
  getHoverInfo,
  validateDiagram,
  type DiagnosticSeverity,
} from 'aksha-diagrams/language';

export interface CodeMirrorEditorViewLike {
  state: {
    doc: {
      toString(): string;
      lines: number;
      line(n: number): { from: number; to: number; text: string };
      lineAt(pos: number): { number: number; from: number; text: string };
    };
  };
}

export interface CodeMirrorDiagnostic {
  from: number;
  to: number;
  severity: DiagnosticSeverity;
  message: string;
  source: string;
  actions?: Array<{
    name: string;
    apply(view: { dispatch: (tr: { changes: { from: number; to: number; insert: string } }) => void }): void;
  }>;
}

/**
 * CodeMirror 6 `@codemirror/lint` linter source for `.ad` scripts.
 */
export function akshaLinterSource(view: CodeMirrorEditorViewLike): CodeMirrorDiagnostic[] {
  const doc = view.state.doc;
  const source = doc.toString();
  const diagnostics = validateDiagram(source);
  const actions = getCodeActions(source, diagnostics);

  return diagnostics.map((d) => {
    const lineNum = Math.min(Math.max(1, d.line), doc.lines);
    const lineObj = doc.line(lineNum);
    const from = Math.min(lineObj.to, lineObj.from + d.startCol);
    const to = Math.min(lineObj.to, Math.max(from + 1, lineObj.from + d.endCol));

    const matchingActions = actions
      .filter((a) => a.line === d.line && a.diagnosticCode === d.code)
      .map((a) => {
        const aLine = doc.line(Math.min(Math.max(1, a.line), doc.lines));
        const aFrom = Math.min(aLine.to, aLine.from + a.startCol);
        const aTo = Math.min(aLine.to, aLine.from + a.endCol);
        return {
          name: a.title,
          apply(targetView: { dispatch: (tr: { changes: { from: number; to: number; insert: string } }) => void }) {
            targetView.dispatch({
              changes: { from: aFrom, to: aTo, insert: a.replacement },
            });
          },
        };
      });

    return {
      from,
      to,
      severity: d.severity,
      message: d.message,
      source: 'aksha-diagrams',
      actions: matchingActions.length > 0 ? matchingActions : undefined,
    };
  });
}

/**
 * CodeMirror 6 hover tooltip helper for `.ad` primitives, directives, and parameters.
 */
export function akshaHoverTooltipSource(view: CodeMirrorEditorViewLike, pos: number) {
  const doc = view.state.doc;
  const lineObj = doc.lineAt(pos);
  const hover = getHoverInfo(doc.toString(), lineObj.number - 1, pos - lineObj.from);
  if (!hover) return null;

  const from = hover.range ? lineObj.from + hover.range.startCol : pos;
  const to = hover.range ? lineObj.from + hover.range.endCol : pos;

  return {
    pos: from,
    end: to,
    above: true,
    create() {
      const dom = document.createElement('div');
      dom.className = 'cm-aksha-tooltip';
      dom.style.cssText = 'max-width: 420px; padding: 6px 10px; font-size: 12px; white-space: pre-wrap;';
      dom.textContent = hover.contents;
      return { dom };
    },
  };
}
