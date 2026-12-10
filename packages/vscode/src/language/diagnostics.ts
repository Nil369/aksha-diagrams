import {
  getCodeActions,
  validateDiagram,
  type CodeActionItem,
  type Diagnostic,
} from 'aksha-diagrams/language';

export function computeAkshaDiagnostics(source: string): Diagnostic[] {
  return validateDiagram(source);
}

export function computeAkshaCodeActions(
  source: string,
  diagnostics: Diagnostic[]
): CodeActionItem[] {
  return getCodeActions(source, diagnostics);
}
